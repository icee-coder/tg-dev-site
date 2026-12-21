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
            if "exceptionDetails" in result:
                raise RuntimeError(result["exceptionDetails"])
            return result["result"].get("value")

        await command("Page.enable")
        for width, height in [(1366, 900), (850, 900), (390, 844), (320, 720)]:
            await command("Emulation.setDeviceMetricsOverride", {
                "width": width, "height": height, "deviceScaleFactor": 1, "mobile": width < 700
            })
            await command("Page.navigate", {"url": f"http://127.0.0.1:{port}/index.html"})
            await asyncio.sleep(1)
            if width == 1366:
                inquiry = await evaluate("""(async () => {
                  const form=document.querySelector('#inquiry-form');
                  const status=document.querySelector('#inquiry-status');
                  const submit=async () => {
                    form.elements.name.value='Тест';
                    form.elements.message.value='Тест';
                    form.elements.contact.value='@test_user';
                    form.requestSubmit();
                    await new Promise(r=>setTimeout(r,20));
                  };
                  window.INQUIRY_ENDPOINT='';
                  await submit();
                  const unconfigured=status.textContent.length>0 && !!form.elements.message.value;
                  window.INQUIRY_ENDPOINT='https://example.invalid/inquiry';
                  let payload;
                  window.fetch=async (_url,options)=>{
                    payload=JSON.parse(options.body);
                    return Response.json({ok:false},{status:502});
                  };
                  await submit();
                  const retained=!!form.elements.message.value && !form.querySelector('[type=submit]').disabled;
                  const sent=payload?.contact==='@test_user';
                  form.elements.contact.value='@семен';
                  form.requestSubmit();
                  const invalid=!!document.querySelector('#error-contact').textContent &&
                    form.elements.contact.getAttribute('aria-invalid')==='true';
                  window.fetch=async (_url,options)=>{
                    payload=JSON.parse(options.body);
                    return Response.json({ok:true});
                  };
                  form.elements.contact.value='+7 999 123-45-67';
                  form.requestSubmit();
                  await new Promise(r=>setTimeout(r,20));
                  return {unconfigured,retained,sent,
                    phone:payload?.contact==='+7 999 123-45-67',invalid,
                    reset:!form.elements.message.value && !form.elements.contact.value};
                })()""")
                assert all(inquiry.values()), f"Inquiry flow failed: {inquiry}"
            if width >= 651:
                alignment = await evaluate("""(() => {
                  const cards=[...document.querySelectorAll('.service-list > .service')];
                  const columns=innerWidth>1000 ? 3 : 2;
                  const rows=[];
                  for (let i=0;i<cards.length;i+=columns) {
                    const group=cards.slice(i,i+columns);
                    rows.push(Array.from({length:6},(_,child)=>{
                      const tops=group.map(c=>c.children[child].getBoundingClientRect().top);
                      return Math.max(...tops)-Math.min(...tops);
                    }));
                  }
                  return rows;
                })()""")
                print("Service alignment", width, alignment)
                assert all(delta <= 1 for row in alignment for delta in row), "Service rows are misaligned"
                fits = await evaluate("""[...document.querySelectorAll('.service-list > .service')].every(c=>{
                  const box=c.getBoundingClientRect();
                  return [...c.children].every(e=>{
                    const r=e.getBoundingClientRect();
                    return r.left >= box.left && r.right <= box.right + 1;
                  });
                })""")
                assert fits, "Service content exceeds card bounds"
                expanded = await evaluate("""(() => {
                  const cards=[...document.querySelectorAll('.service-list > .service')];
                  const detail=cards[0].querySelector('details');
                  detail.open=true;
                  const links=cards.slice(0,innerWidth>1000 ? 3 : 2).map(c=>c.querySelector('.text-link').getBoundingClientRect().top);
                  detail.open=false;
                  return Math.max(...links)-Math.min(...links);
                })()""")
                assert expanded <= 1, "Action links misalign when a scenario opens"
                if width == 1366:
                    await evaluate("document.querySelector('#services').scrollIntoView({block:'start',behavior:'instant'})")
                    shot = await command("Page.captureScreenshot", {"format": "png"})
                    (Path(tempfile.gettempdir()) / "services-review.png").write_bytes(base64.b64decode(shot["data"]))
            await evaluate("document.querySelector('#tvoya-skidka').scrollIntoView({block:'start',behavior:'instant'})")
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
            if width in (1366, 390):
                shot = await command("Page.captureScreenshot", {"format": "png"})
                (Path(tempfile.gettempdir()) / f"sonic-review-{width}.png").write_bytes(base64.b64decode(shot["data"]))
                await evaluate("document.querySelector('#moderation').scrollIntoView({block:'center',behavior:'instant'})")
                await asyncio.sleep(.2)
                shot = await command("Page.captureScreenshot", {"format": "png"})
                (Path(tempfile.gettempdir()) / f"moderation-review-{width}.png").write_bytes(base64.b64decode(shot["data"]))
            assert await evaluate("""(() => {
              const card=document.querySelector('#moderation');
              return !card.querySelector('details') && !!card.querySelector('.case-contact') &&
                card.querySelectorAll('.moderation-preview-grid span').length === 4;
            })()""")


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
