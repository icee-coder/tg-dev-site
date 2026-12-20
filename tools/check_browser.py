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
            await command("Page.navigate", {"url": os.environ.get("SITE_URL", (ROOT / "index.html").as_uri())})
            await asyncio.sleep(0.5)
            await command("Runtime.evaluate", {
                "expression": """Promise.all([document.fonts.ready, new Promise(resolve => {
                  let tries=0;
                  const timer=setInterval(() => {
                    if (document.querySelector('.pet-hero')?.classList.contains('is-animated') || ++tries>100) {
                      clearInterval(timer); resolve();
                    }
                  }, 50);
                })]).then(() => true)""", "awaitPromise": True
            })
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
                    mascotReady: document.querySelector('.pet-hero').classList.contains('is-animated')
                      && !document.querySelector('.pet-hero canvas').hidden
                      && document.querySelector('.pet-hero img').naturalWidth > 0,
                    fontReady: [...document.fonts].some(f => f.status === 'loaded'
                      && getComputedStyle(document.body).fontFamily.includes(f.family.replace(/['"]/g,''))),
                    contact: document.querySelector('[data-case]').href,
                    footerClean: !document.querySelector('.footer #year')};
                })()""", "returnByValue": True
            })
            data = result["result"]["value"]
            print(width, {k: v for k, v in data.items() if k != "contact"})
            if data["scrollWidth"] > width:
                overflow = await command("Runtime.evaluate", {
                    "expression": ("""[...document.querySelectorAll('body *')].map(e=>({tag:e.tagName,cls:e.className,
                      right:Math.round(e.getBoundingClientRect().right),left:Math.round(e.getBoundingClientRect().left)}))
                      .filter(r=>r.right>WIDTH+1||r.left < -1).slice(0,20)""").replace("WIDTH", str(width)),
                    "returnByValue": True
                })
                print("Overflow:", overflow["result"]["value"])
            assert data["scrollWidth"] <= width, "Horizontal overflow"
            assert data["cases"] == 4 and data["details"] and "?text=" in data["contact"]
            assert data["service"] and data["mesh"]
            assert data["mascotReady"], "Mascot animation did not start"
            assert data["fontReady"], "Site font did not load"
            assert data["footerClean"], "Footer signature remains"
            assert data["dialogOpened"] and not data["validEmpty"]
            if not mobile:
                async def fingerprint():
                    result = await command("Runtime.evaluate", {
                        "expression": """(() => {
                          const ctx = document.querySelector('.pet-hero canvas').getContext('2d');
                          const hash = (x,y,w,h) => {
                            const p = ctx.getImageData(x,y,w,h).data;
                            let n = 0;
                            for (let i=0; i<p.length; i+=13) n = (n + p[i]*(i+1)) >>> 0;
                            return n;
                          };
                          return [hash(228,489,380,154),hash(293,320,292,150)];
                        })()""", "returnByValue": True
                    })
                    return result["result"]["value"]
                samples = []
                for _ in range(12):
                    samples.append(await fingerprint())
                    await asyncio.sleep(0.12)
                assert len({s[0] for s in samples}) > 1, "Typing hand is static"
                assert len({s[1] for s in samples}) > 1, "Eyes are static"
                await command("Runtime.evaluate", {
                    "expression": "window.scrollTo({top:900,behavior:'instant'})"
                })
                await asyncio.sleep(0.25)
                position = await command("Runtime.evaluate", {
                    "expression": "scrollY", "returnByValue": True
                })
                assert position["result"]["value"] > 0, "Page did not scroll"
                await command("Runtime.evaluate", {
                    "expression": "window.scrollTo({top:0,behavior:'instant'})"
                })
                async def scene_state():
                    state = await command("Runtime.evaluate", {
                        "expression": """(() => {
                          const s=document.querySelector('.contact-scene');
                          return {visible:s.classList.contains('is-visible'),pulling:s.classList.contains('is-pulling'),
                            time:s.querySelector('canvas').getAnimations()[0]?.currentTime || 0};
                        })()""", "returnByValue": True
                    })
                    return state["result"]["value"]
                await command("Runtime.evaluate", {
                    "expression": "document.querySelector('.contact-panel').scrollIntoView({block:'center',behavior:'instant'})"
                })
                await asyncio.sleep(.4)
                assert (await scene_state())["visible"], "Contact scene did not start"
                await asyncio.sleep(2.1)
                assert (await scene_state())["pulling"], "Contact actions were not reached"
                if os.environ.get("SCREENSHOT_DIR"):
                    shot = await command("Page.captureScreenshot", {"format": "png"})
                    (Path(os.environ["SCREENSHOT_DIR"]) / "contact-scene.png").write_bytes(base64.b64decode(shot["data"]))
                await command("Runtime.evaluate", {"expression": "window.scrollTo({top:0,behavior:'instant'})"})
                await asyncio.sleep(.35)
                assert not (await scene_state())["visible"], "Contact scene did not reset"
                await command("Runtime.evaluate", {
                    "expression": "document.querySelector('.contact-panel').scrollIntoView({block:'center',behavior:'instant'})"
                })
                await asyncio.sleep(.4)
                replay = await scene_state()
                assert replay["visible"] and replay["time"] < 1500, "Contact scene did not replay"
                await command("Runtime.evaluate", {"expression": "window.scrollTo({top:0,behavior:'instant'})"})
            if os.environ.get("SCREENSHOT_DIR"):
                shot = await command("Page.captureScreenshot", {"format": "png"})
                (Path(os.environ["SCREENSHOT_DIR"]) / f"viewport-{width}.png").write_bytes(base64.b64decode(shot["data"]))
        await command("Emulation.setEmulatedMedia", {
            "features": [{"name": "prefers-reduced-motion", "value": "reduce"}]
        })
        await asyncio.sleep(1)
        reduced = await command("Runtime.evaluate", {
            "expression": "({matches:matchMedia('(prefers-reduced-motion: reduce)').matches, still:document.querySelector('.pet-hero').dataset.motion === 'still', noFrames:document.querySelector('.pet-hero canvas').getAnimations().length === 0})",
            "returnByValue": True
        })
        print("Reduced motion:", reduced["result"]["value"])
        assert all(reduced["result"]["value"].values()), "Reduced motion must show the static mascot"


def main():
    with tempfile.TemporaryDirectory(prefix="tgdev-check-") as profile:
        process = subprocess.Popen([
            str(CHROME), "--headless=new", "--disable-gpu", "--no-first-run",
            "--allow-file-access-from-files",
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
