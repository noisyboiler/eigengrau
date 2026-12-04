import asyncio, os, sys, shutil
from playwright.async_api import async_playwright

URL = "http://localhost:3000/"
DEVICES = {"iphone": (443, 960), "ipad": (600, 800), "square": (540, 540)}
SECS = {"square": (7, 10)}
FPS = 30
A_SECS, B_SECS = 10, 12.5
HIDE = """
.stage > *:not(.stage-canvas):not(.vignette):not(.grain):not(.fish-canvas):not(.eigengrau-mark):not(.effect-flash), .stage > *:not(.eigengrau-mark) * { visibility: hidden !important; }
.stage > .eigengrau-mark, .stage > .eigengrau-mark * { visibility: visible !important; opacity: 1 !important; }
body > *:not(#root), [data-sonner-toaster] { display: none !important; }
* { cursor: none !important; }
"""
VOICES = "s => (s * 8000 < 6000 ? 0 : Math.min(10, Math.floor((s * 8000 - 6000) / 9000) + 1))"
CLOCK = """() => {
  const real = performance.now.bind(performance), D0 = Date.now();
  let T = real(); const T0 = T; let rafs = [], timers = [], id = 1e7;
  const rc = window.cancelAnimationFrame.bind(window), rct = window.clearTimeout.bind(window), rci = window.clearInterval.bind(window);
  performance.now = () => T; Date.now = () => D0 + (T - T0);
  window.requestAnimationFrame = (cb) => { rafs.push([id, cb]); return id++; };
  window.cancelAnimationFrame = (i) => { rc(i); rafs = rafs.filter((r) => r[0] !== i); };
  const add = (cb, ms, rep) => { timers.push({ id, cb, at: T + (ms || 0), ms, rep }); return id++; };
  window.setTimeout = (cb, ms, ...a) => add(() => cb(...a), ms, false);
  window.setInterval = (cb, ms, ...a) => add(() => cb(...a), Math.max(ms || 0, 1), true);
  window.clearTimeout = window.clearInterval = (i) => { rct(i); rci(i); timers = timers.filter((t) => t.id !== i); };
  window.__since = T;
  window.__step = (dt) => {
    T += dt;
    for (;;) {
      timers.sort((a, b) => a.at - b.at);
      const t = timers[0];
      if (!t || t.at > T) break;
      if (t.rep) t.at += t.ms; else timers.shift();
      try { t.cb(); } catch (e) {}
    }
    if (window.__voices) window.__chorusVoices = window.__voices((T - window.__since) / 1000);
    const cbs = rafs; rafs = [];
    cbs.forEach(([, cb]) => { try { cb(T); } catch (e) {} });
    document.getAnimations().forEach((a) => { if (!a.__v) { a.__v = 1; a.pause(); } a.currentTime = (a.currentTime || 0) + dt; });
  };
}"""


async def page_for(b, w, h, audio=False):
    ctx = await b.new_context(viewport={"width": w, "height": h}, device_scale_factor=2)
    pg = await ctx.new_page()
    await pg.add_init_script("localStorage.setItem('eigengrau-about-seen','1')")
    if audio:
        await pg.add_init_script("""const o = AudioContext.prototype.createMediaStreamDestination;
          AudioContext.prototype.createMediaStreamDestination = function () { const n = o.call(this); window.__rec = window.__rec || n; return n; };""")
    await pg.goto(URL, wait_until="networkidle")
    await pg.wait_for_timeout(2500)
    await pg.mouse.click(w // 2, h - 300)
    return ctx, pg


async def frames(pg, folder, secs):
    os.makedirs(folder, exist_ok=True)
    for i in range(int(secs * FPS)):
        await pg.evaluate(f"window.__step({1000 / FPS})")
        await pg.screenshot(path=f"{folder}/{i:04d}.jpg", type="jpeg", quality=95)


async def video(b, dev, w, h):
    a_secs, b_secs = SECS.get(dev, (A_SECS, B_SECS))
    root = f"/tmp/preview/{dev}"
    shutil.rmtree(root, ignore_errors=True)
    ctx, pg = await page_for(b, w, h)
    await pg.click("[data-testid=mode-list-item-dream]", force=True)
    await pg.add_style_tag(content=HIDE)
    await pg.wait_for_timeout(4000)
    await pg.evaluate(CLOCK)
    await frames(pg, f"{root}/A", a_secs)
    await ctx.close()
    ctx, pg = await page_for(b, w, h)
    await pg.click("[data-testid=morning-switch-button]", force=True)
    await pg.wait_for_selector("[data-testid=mode-list-item-chorus]")
    await pg.wait_for_timeout(2500)
    await pg.add_style_tag(content=HIDE)
    await pg.evaluate(CLOCK)
    await pg.evaluate(f"window.__voices = {VOICES}; window.__since = performance.now(); document.querySelector('[data-testid=mode-list-item-chorus]').click()")
    await frames(pg, f"{root}/B", b_secs)
    await ctx.close()
    print(dev, "frames done")


async def sound(b):
    os.makedirs("/tmp/preview", exist_ok=True)
    rec = """(secs) => new Promise((res) => {
      const r = new MediaRecorder(window.__rec.stream, { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 192000 }); const parts = [];
      r.ondataavailable = (e) => parts.push(e.data);
      r.onstop = async () => { const buf = await new Blob(parts).arrayBuffer(); let s = ''; new Uint8Array(buf).forEach((c) => { s += String.fromCharCode(c); }); res(btoa(s)); };
      r.start(); setTimeout(() => r.stop(), secs * 1000);
    })"""
    import base64
    ctx, pg = await page_for(b, 443, 960, audio=True)
    await pg.click("[data-testid=mode-list-item-dream]", force=True)
    await pg.wait_for_timeout(4000)
    open("/tmp/preview/a.webm", "wb").write(base64.b64decode(await pg.evaluate(rec, A_SECS + 0.5)))
    await ctx.close()
    ctx, pg = await page_for(b, 443, 960, audio=True)
    await pg.click("[data-testid=morning-switch-button]", force=True)
    await pg.wait_for_selector("[data-testid=mode-list-item-chorus]")
    await pg.wait_for_timeout(2500)
    await pg.evaluate("""() => { const real = performance.now.bind(performance), s = real(); performance.now = () => s + (real() - s) * 8;
      document.querySelector('[data-testid=mode-list-item-chorus]').click(); }""")
    open("/tmp/preview/b.webm", "wb").write(base64.b64decode(await pg.evaluate(rec, B_SECS + 0.5)))
    await ctx.close()
    print("sound done")


async def main():
    what = sys.argv[1:] or ["sound", "iphone", "ipad"]
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
        for x in what:
            if x == "sound":
                await sound(b)
            else:
                await video(b, x, *DEVICES[x])
        await b.close()

asyncio.run(main())
