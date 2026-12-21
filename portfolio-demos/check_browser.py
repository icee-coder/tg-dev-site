"""Local Chrome smoke tests for the three portfolio concepts."""
import asyncio
import base64
import functools
import http.server
import json
import os
from pathlib import Path
import subprocess
import tempfile
import threading
import time
import urllib.request
import websockets

ROOT = Path(__file__).resolve().parent
CHROME = os.environ.get("CHROME_PATH", r"C:\Program Files\Google\Chrome\Application\chrome.exe")
class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_): pass

async def check(endpoint, port):
    async with websockets.connect(endpoint, max_size=12_000_000) as ws:
        seq = 0
        async def cmd(method, params=None):
            nonlocal seq
            seq += 1
            ident = seq
            await ws.send(json.dumps({"id": ident, "method": method, "params": params or {}}))
            while True:
                reply = json.loads(await ws.recv())
                if reply.get("id") == ident:
                    if "error" in reply: raise RuntimeError(reply["error"])
                    return reply.get("result", {})
        async def evaluate(expression):
            result = await cmd("Runtime.evaluate", {"expression": expression, "returnByValue": True, "awaitPromise": True})
            if "exceptionDetails" in result: raise RuntimeError(result["exceptionDetails"])
            return result["result"].get("value")
        for width, height in [(1366, 900), (390, 844), (320, 720)]:
            await cmd("Emulation.setDeviceMetricsOverride", {"width":width,"height":height,"deviceScaleFactor":1,"mobile":width<700})
            for site in ["coffee", "museum", "hotel"]:
                await cmd("Page.navigate", {"url":f"http://127.0.0.1:{port}/{site}/"})
                await asyncio.sleep(.8)
                state = await evaluate("""(() => ({width:innerWidth, scroll:document.documentElement.scrollWidth,
                  broken:[...document.images].filter(i=>!i.complete||!i.naturalWidth).map(i=>i.src),
                  title:document.title}))()""")
                assert state["scroll"] <= width, (site, width, state)
                assert not state["broken"], (site, state)
                layout = await evaluate("""(() => {
                  const rect = e => e.getBoundingClientRect();
                  const overlaps = (a,b) => a.left < b.right-1 && a.right > b.left+1
                    && a.top < b.bottom-1 && a.bottom > b.top+1;
                  const fields = [...document.querySelectorAll('.shopFilters label,.museumFilters label,.roomFilter label')];
                  const actions = [...document.querySelectorAll('.cardActions')];
                  return {
                    filterOverlap: fields.some((a,i)=>fields.slice(i+1).some(b=>overlaps(rect(a),rect(b)))),
                    actionOverlap: actions.some(group=>{
                      const children=[...group.children];
                      return children.some((a,i)=>children.slice(i+1).some(b=>overlaps(rect(a),rect(b))));
                    }),
                    overflow: [...document.querySelectorAll('main *')].filter(e=>{
                      if(e.closest('.shopVisual,.travelHero')) return false;
                      const r=rect(e); return r.width && (r.right>innerWidth+1 || r.left < -1);
                    }).map(e=>e.className).slice(0,8)
                  };
                })()""")
                assert not layout["filterOverlap"] and not layout["actionOverlap"], (site,width,layout)
                assert not layout["overflow"], (site,width,layout)
                dialog = await evaluate("""(() => {
                  const opener=document.querySelector('[data-detail],[data-work],[data-room]');
                  opener.click();
                  const d=document.querySelector('dialog[open]'), r=d.getBoundingClientRect();
                  const result={open:!!d, left:r.left, right:r.right, height:r.height,
                    scrollWidth:d.scrollWidth, clientWidth:d.clientWidth};
                  d.querySelector('[data-close]').click();
                  return result;
                })()""")
                assert dialog["open"] and dialog["left"] >= -1 and dialog["right"] <= width+1, (site,width,dialog)
                assert dialog["scrollWidth"] <= dialog["clientWidth"]+1, (site,width,dialog)
                if width == 390 and os.environ.get("SCREENSHOT_DIR"):
                    focus = {
                        "coffee":"document.querySelector('.shopFilters').scrollIntoView({block:'center',behavior:'instant'})",
                        "museum":"document.querySelector('[data-work=bedroom]').click()",
                        "hotel":"document.querySelector('.roomCard').scrollIntoView({block:'center',behavior:'instant'})"
                    }
                    await evaluate(focus[site])
                    shot = await cmd("Page.captureScreenshot", {"format":"png"})
                    Path(os.environ["SCREENSHOT_DIR"], "mobile-"+site+".png").write_bytes(base64.b64decode(shot["data"]))
                    await evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
                tests = {
                    "coffee": """(() => {document.querySelector('[data-detail]').click();let a=document.querySelector('#productDialog').open;
                      document.querySelector('#productDialog [data-close]').click();document.querySelector('[data-add]').click();
                      document.querySelector('#openCart').click();return a&&document.querySelector('#cartDialog').open&&document.querySelector('#cartCount').textContent!=='0'})()""",
                    "museum": """(() => {document.querySelector('#featureNext').click();document.querySelector('#featureOpen').click();
                      let a=document.querySelector('#artDialog').open, before=document.querySelector('#savedCount').textContent;
                      document.querySelector('#artDialog [data-save]').click();
                      return a&&document.querySelector('#savedCount').textContent!==before})()""",
                    "hotel": """(() => {document.querySelector('[data-room]').click();let a=document.querySelector('#roomDialog').open;
                      document.querySelector('#roomDialog [data-plan]').click();document.querySelector('[data-season=winter]').click();
                      return a&&document.querySelector('#activityGrid').textContent.includes('Северное')})()"""
                }
                assert await evaluate(tests[site]), (site, "interaction failed")
                print("PASS", site, width, flush=True)
                if width == 1366 and os.environ.get("SCREENSHOT_DIR"):
                    await cmd("Page.navigate", {"url":f"http://127.0.0.1:{port}/{site}/"})
                    await asyncio.sleep(.5)
                    shot = await cmd("Page.captureScreenshot", {"format":"png"})
                    Path(os.environ["SCREENSHOT_DIR"], site+".png").write_bytes(base64.b64decode(shot["data"]))

if __name__ == "__main__":
    handler = functools.partial(QuietHandler, directory=str(ROOT))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    with tempfile.TemporaryDirectory() as profile:
        flags = subprocess.CREATE_NO_WINDOW if os.name == "nt" else 0
        process = subprocess.Popen([CHROME,"--headless=new","--disable-gpu","--no-first-run",
            "--remote-debugging-port=9229",f"--user-data-dir={profile}","about:blank"],
            stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,creationflags=flags)
        try:
            for _ in range(60):
                try:
                    with urllib.request.urlopen("http://127.0.0.1:9229/json/list") as response:
                        tabs = json.load(response)
                    break
                except OSError: time.sleep(.2)
            else: raise RuntimeError("Chrome debugging endpoint unavailable")
            asyncio.run(check(tabs[0]["webSocketDebuggerUrl"], server.server_port))
        finally:
            process.terminate()
            process.wait(timeout=10)
            server.shutdown()
