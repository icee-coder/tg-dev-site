"""Local smoke test. Requires Chrome and the Python websockets package."""
import asyncio
import base64
import json
import os
from pathlib import Path
import subprocess
import tempfile
import time
from urllib.request import urlopen
import websockets

ROOT = Path(__file__).resolve().parents[1]
CHROME = Path(os.environ.get("CHROME_PATH", r"C:\Program Files\Google\Chrome\Application\chrome.exe"))


async def check(endpoint):
    async with websockets.connect(endpoint, max_size=8_000_000) as ws:
        sequence = 0

        async def command(method, params=None):
            nonlocal sequence
            sequence += 1
            ident = sequence
            await ws.send(json.dumps({"id": ident, "method": method, "params": params or {}}))
            while True:
                response = json.loads(await ws.recv())
                if response.get("id") == ident:
                    if "error" in response:
                        raise RuntimeError(response["error"])
                    return response.get("result", {})

        await command("Page.enable")
        for width, height, mobile in [(1363, 936, False), (390, 844, True), (320, 720, True)]:
            await command("Emulation.setDeviceMetricsOverride", {
                "width": width, "height": height, "deviceScaleFactor": 1, "mobile": mobile
            })
            await command("Page.navigate", {"url": (ROOT / "index.html").as_uri()})
            await asyncio.sleep(0.5)
            result = await command("Runtime.evaluate", {
                "expression": """(() => {
                  const d = document.querySelector('#portfolio details');
                  const service = document.querySelector('.service-detail');
                  d.open = true;
                  service.open = true;
                  document.getElementById('open-inquiry').click();
                  const dialog = document.getElementById('inquiry');
                  const dialogOpened = dialog.open;
                  const validEmpty = document.getElementById('inquiry-form').checkValidity();
                  dialog.close();
                  return {width: innerWidth, scrollWidth: document.documentElement.scrollWidth,
                    dialogOpened, validEmpty,
                    cases: document.querySelectorAll('.card').length, details: d.open,
                    service: service.open, mesh: document.querySelector('#artwork').classList.contains('mesh-ready'),
                    contact: document.querySelector('[data-case]').href,
                    year: document.getElementById('year').textContent};
                })()""", "returnByValue": True
            })
            data = result["result"]["value"]
            print(width, {k: v for k, v in data.items() if k != "contact"})
            assert data["scrollWidth"] <= width, "Horizontal overflow"
            assert data["cases"] == 4 and data["details"] and "?text=" in data["contact"]
            assert data["service"] and data["mesh"]
            assert data["dialogOpened"] and not data["validEmpty"]
            if os.environ.get("SCREENSHOT_DIR"):
                shot = await command("Page.captureScreenshot", {"format": "png"})
                (Path(os.environ["SCREENSHOT_DIR"]) / f"viewport-{width}.png").write_bytes(base64.b64decode(shot["data"]))


def main():
    with tempfile.TemporaryDirectory(prefix="tgdev-check-") as profile:
        process = subprocess.Popen([
            str(CHROME), "--headless=new", "--disable-gpu", "--no-first-run",
            "--remote-debugging-port=0", "--user-data-dir=" + profile, "about:blank"
        ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        try:
            port_file = Path(profile) / "DevToolsActivePort"
            for _ in range(100):
                if port_file.exists():
                    break
                time.sleep(0.1)
            port = port_file.read_text().splitlines()[0]
            with urlopen(f"http://127.0.0.1:{port}/json/list") as response:
                pages = json.load(response)
            endpoint = next(page["webSocketDebuggerUrl"] for page in pages if page["type"] == "page")
            asyncio.run(check(endpoint))
        finally:
            process.terminate()
            process.wait(timeout=10)


if __name__ == "__main__":
    main()
