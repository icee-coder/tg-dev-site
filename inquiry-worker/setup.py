"""Interactive setup. Secrets stay in memory and are sent to Wrangler via stdin."""
import getpass
import argparse
import json
import os
from pathlib import Path
import re
import secrets
import shutil
import subprocess
import sys
import time
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent


def telegram(token, method):
    try:
        with urlopen(f"https://api.telegram.org/bot{token}/{method}", timeout=15) as response:
            result = json.load(response)
        if not result.get("ok"):
            raise ValueError()
        return result["result"]
    except Exception:
        raise RuntimeError("Не удалось обратиться к Telegram. Проверьте токен и соединение.") from None


def wrangler(args, secret=None):
    executable = shutil.which("npx.cmd" if os.name == "nt" else "npx")
    if not executable:
        raise RuntimeError("Установите Node.js с npm, чтобы использовать npx.")
    process = subprocess.run(
        [executable, "--yes", "wrangler@4", *args], cwd=HERE,
        input=secret + "\n" if secret is not None else None,
        capture_output=True, text=True, encoding="utf-8", errors="replace",
    )
    if process.returncode:
        # Do not print subprocess output from secret operations.
        if secret is None:
            output = (process.stdout + process.stderr).lower()
            if "workers.dev subdomain" in output and ("register" in output or "configure" in output):
                raise RuntimeError(
                    "Сначала зарегистрируйте поддомен workers.dev в Cloudflare: "
                    "Workers & Pages → Your subdomain. Затем повторите python setup.py."
                )
            print(process.stderr[-2000:], file=sys.stderr)
        raise RuntimeError("Wrangler завершился с ошибкой. Проверьте настройки Cloudflare.")
    return process.stdout


def verify_endpoint(endpoint):
    if not re.fullmatch(r"https://[a-z0-9.-]+\.workers\.dev/inquiry", endpoint, re.I):
        raise RuntimeError("Укажите HTTPS-адрес Worker с окончанием /inquiry.")
    payload = json.dumps({"name": "Тест", "message": "Тест подключения формы", "contact": "@test_user"}).encode()
    request = Request(endpoint, data=payload, headers={
        "Content-Type": "application/json",
        "Origin": "https://icee-coder.github.io",
        "User-Agent": "PortfolioInquirySetup/1.0"
    }, method="POST")
    try:
        with urlopen(request, timeout=20) as response:
            delivered = json.load(response).get("ok") is True
    except HTTPError as exc:
        raise RuntimeError(f"Доставка не подтверждена. Worker вернул HTTP {exc.code}.") from None
    except (URLError, ValueError, TimeoutError):
        raise RuntimeError("Не удалось подтвердить доставку. Проверьте Telegram перед повтором.") from None
    if not delivered:
        raise RuntimeError("Worker не подтвердил доставку.")
    (ROOT / "inquiry-config.js").write_text(
        "// Public Worker endpoint.\nwindow.INQUIRY_ENDPOINT = " + json.dumps(endpoint) + ";\n",
        encoding="utf-8",
    )
    print("Тест доставлен. Адрес записан в inquiry-config.js. Теперь можно опубликовать сайт.")


def main():
    token = getpass.getpass("Токен нового бота от BotFather (ввод скрыт): ").strip()
    if not re.fullmatch(r"\d+:[A-Za-z0-9_-]+", token):
        raise RuntimeError("Неверный формат токена.")
    bot = telegram(token, "getMe")
    print("Бот:", "@" + bot["username"])
    nonce = secrets.token_urlsafe(12)
    print("Откройте ссылку в своём Telegram и нажмите Start:")
    print(f"https://t.me/{bot['username']}?start={nonce}")
    input("После этого нажмите Enter здесь: ")
    chats = []
    for attempt in range(6):
        updates = telegram(token, "getUpdates")
        chats = [
            u["message"]["chat"]["id"] for u in updates
            if u.get("message", {}).get("chat", {}).get("type") == "private"
            and u["message"].get("text", "") == f"/start {nonce}"
        ]
        if chats:
            break
        if attempt < 5:
            time.sleep(2)
    if not chats:
        raise RuntimeError("Не найден /start в личном чате. Используйте нового бота без webhook и повторите.")
    chat_id = str(chats[-1])
    print("Получен ID личного чата:", chat_id)
    if input("Развернуть Worker в вашем аккаунте Cloudflare? [y/N] ").strip().lower() != "y":
        return
    output = wrangler(["deploy"])
    match = re.search(r"https://[a-z0-9.-]+\.workers\.dev", re.sub(r"\x1b\[[0-9;]*m", "", output), re.I)
    if not match:
        raise RuntimeError("Адрес Worker не найден в выводе Wrangler. Проверьте развёртывание в Cloudflare.")
    endpoint = match.group(0).rstrip("/") + "/inquiry"
    wrangler(["secret", "put", "BOT_TOKEN"], token)
    wrangler(["secret", "put", "OWNER_CHAT_ID"], chat_id)
    print("Worker настроен:", endpoint)
    if input("Отправить тестовую заявку в ваш Telegram? [y/N] ").strip().lower() != "y":
        print("Адрес сайта не изменён. Проверьте доставку перед публикацией.")
        return
    verify_endpoint(endpoint)


if __name__ == "__main__":
    try:
        parser = argparse.ArgumentParser()
        parser.add_argument("--verify-endpoint", help="Отправить тест и записать адрес уже развёрнутого Worker")
        args = parser.parse_args()
        if args.verify_endpoint:
            verify_endpoint(args.verify_endpoint)
        else:
            main()
    except (RuntimeError, KeyboardInterrupt) as exc:
        print(str(exc) or "Остановлено.", file=sys.stderr)
        sys.exit(1)
