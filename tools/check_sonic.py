"""Check portfolio layout and bot actions in headless Chrome."""
import asyncio
import base64
import json
import subprocess
import tempfile
import threading
import time
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.request import urlopen

import websockets

ROOT = Path(__file__).resolve().parents[1]
CHROME = Path(r"C:\Program Files\Google\Chrome\Application\chrome.exe")


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


async def check(endpoint, port):
    async with websockets.connect(endpoint, max_size=12_000_000) as ws:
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

        async def evaluate(expression):
            result = await command("Runtime.evaluate", {
                "expression": expression, "returnByValue": True, "awaitPromise": True
            })
            return result["result"].get("value")

        await command("Page.enable")
        for width, height in [(1366, 900), (390, 844), (320, 720)]:
            await command("Emulation.setDeviceMetricsOverride", {
                "width": width, "height": height, "deviceScaleFactor": 1, "mobile": width < 700
            })
            await command("Page.navigate", {"url": f"http://127.0.0.1:{port}/index.html"})
            await asyncio.sleep(1)
            await evaluate("document.querySelector('#sonic-converter').scrollIntoView({block:'center',behavior:'instant'})")
            await asyncio.sleep(.4)
            result = await evaluate("""(async()=>{
              const card=document.querySelector('#sonic-converter'), img=card.querySelector('img');
              await img.decode();
              Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>window.copied=t},configurable:true});
              card.querySelector('[data-copy]').click();
              await new Promise(r=>setTimeout(r,30));
              return {width:innerWidth, scrollWidth:document.documentElement.scrollWidth,
                heights:[...document.querySelectorAll('.card')].map(e=>Math.round(e.getBoundingClientRect().height)),
                image:img.naturalWidth, link:card.querySelector('a').href, copied:window.copied,
                status:card.querySelector('[role=status]').textContent};
            })()""")
            print(width, result)
            assert result["scrollWidth"] <= width and result["image"] > 0
            assert result["copied"] == "@FastConvertrobot"
            assert result["link"] == "https://t.me/FastConvertrobot"
            assert len(set(result["heights"])) == 1
            if width == 390:
                shot = await command("Page.captureScreenshot", {"format": "png"})
                (Path(tempfile.gettempdir()) / "sonic-mobile-review.png").write_bytes(base64.b64decode(shot["data"]))


def main():
    import os
    os.chdir(ROOT)
    server = ThreadingHTTPServer(("127.0.0.1", 0), QuietHandler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        with tempfile.TemporaryDirectory(prefix="sonic-check-") as profile:
            process = subprocess.Popen([
                str(CHROME), "--headless=new", "--disable-gpu", "--no-first-run",
                "--remote-debugging-port=0", "--user-data-dir=" + profile, "about:blank"
            ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            try:
                port_file = Path(profile) / "DevToolsActivePort"
                for _ in range(150):
                    if port_file.exists():
                        break
                    time.sleep(.1)
                port = port_file.read_text().splitlines()[0]
                with urlopen(f"http://127.0.0.1:{port}/json/list") as response:
                    pages = json.load(response)
                endpoint = next(p["webSocketDebuggerUrl"] for p in pages if p["type"] == "page")
                asyncio.run(check(endpoint, server.server_port))
            finally:
                process.terminate()
                process.wait(timeout=10)
    finally:
        server.shutdown()


if __name__ == "__main__":
    main()
