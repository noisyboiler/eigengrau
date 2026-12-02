import asyncio, base64, json, sys, subprocess, os
from playwright.async_api import async_playwright

INIT = r"""
(() => {
  const orig = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (dest, ...rest) {
    if (dest instanceof AudioDestinationNode) {
      const ctx = this.context;
      if (!ctx.__tap) { ctx.__tap = ctx.createMediaStreamDestination(); window.__tapCtx = ctx; }
      orig.call(this, ctx.__tap);
    }
    return orig.call(this, dest, ...rest);
  };
  window.__startRec = () => {
    const r = new MediaRecorder(window.__tapCtx.__tap.stream, { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 160000 });
    window.__chunks = []; r.ondataavailable = (e) => window.__chunks.push(e.data); r.start(1000); window.__rec = r;
    window.__recStart = performance.now(); window.__events = [];
  };
  window.__stopRec = () => new Promise((res) => {
    window.__rec.onstop = async () => {
      const u = new Uint8Array(await new Blob(window.__chunks).arrayBuffer()); let s = '';
      for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
      res(btoa(s));
    };
    window.__rec.stop();
  });
})();
"""

OUT = "/tmp/rec/raw"
os.makedirs(OUT, exist_ok=True)

async def record(browser, layer, warm, secs, sem):
    async with sem:
        ctx = await browser.new_context(viewport={"width": 390, "height": 844})
        await ctx.add_init_script(INIT)
        page = await ctx.new_page()
        page.on("pageerror", lambda e: print(layer, "ERR", e))
        await page.goto(f"http://localhost:8765/index.html?layer={layer}")
        await page.wait_for_timeout(300)
        await page.mouse.click(10, 10)
        await page.wait_for_function("!!window.__tapCtx", timeout=20000)
        await page.wait_for_timeout(int(warm * 1000))
        await page.evaluate("window.__startRec()")
        await page.wait_for_timeout(int(secs * 1000))
        b64 = await page.evaluate("window.__stopRec()")
        ev = await page.evaluate("window.__events")
        open(f"{OUT}/{layer}.webm", "wb").write(base64.b64decode(b64))
        json.dump(ev, open(f"{OUT}/{layer}.json", "w"))
        await ctx.close()
        print("done", layer, len(b64), len(ev), flush=True)

async def main():
    jobs = json.loads(sys.argv[1])  # [[layer, warm, secs], ...]
    par = int(sys.argv[2]) if len(sys.argv) > 2 else 6
    async with async_playwright() as p:
        browser = await p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
        sem = asyncio.Semaphore(par)
        await asyncio.gather(*[record(browser, l, w, s, sem) for l, w, s in jobs])
        await browser.close()

asyncio.run(main())
