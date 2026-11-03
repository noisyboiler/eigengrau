import asyncio
from playwright.async_api import async_playwright

URL = "https://closed-eyes-visuals--92gtlq38.preview.emergentagent.com"
INIT = """
window.__oscs = [];
const _s = OscillatorNode.prototype.start;
OscillatorNode.prototype.start = function(...a){ window.__oscs.push({o:this, f0:this.frequency.value, at:a[0]||0, t:this.context.currentTime, stopped:false}); return _s.apply(this, a); };
const _st = OscillatorNode.prototype.stop;
OscillatorNode.prototype.stop = function(...a){ const r = window.__oscs.find(x=>x.o===this); if(r) r.stopped=true; return _st.apply(this, a); };
const _AC = window.AudioContext;
window.AudioContext = class extends _AC { constructor(...a){ super(...a); window.__ctx = this; } };
"""

SAMPLE = """() => { const c = window.__ctx; const hum = window.__oscs.filter(x=>[110,55.4,82.6].includes(Math.round(x.f0*10)/10) && !x.stopped);
  return {t: c && +c.currentTime.toFixed(2), s: window.__humSurprises||0, n: window.__oscs.length,
   hum: hum.slice(-3).map(x=>+x.o.frequency.value.toFixed(2)),
   chimes: window.__oscs.filter(x=>x.f0>=690).map(x=>[x.f0, +x.at.toFixed(2)]),
   state: document.querySelector('[data-testid=hum-button-state]')?.textContent}; }"""

async def wake(page):
    await page.mouse.move(300, 300); await page.mouse.move(320, 310); await page.wait_for_timeout(200)

async def blocked(p):
    b = await p.chromium.launch(args=["--autoplay-policy=document-user-activation-required"])
    page = await b.new_page(viewport={"width": 1920, "height": 1080})
    errs = []
    page.on("console", lambda m: m.type == "error" and errs.append(m.text))
    page.on("pageerror", lambda e: errs.append("PAGEERR " + str(e)))
    await page.add_init_script(INIT)
    await page.goto(URL); await page.wait_for_timeout(1500)
    await page.locator("[data-testid=hum-start-button]").click()
    fade = []
    for i in range(6):
        await page.wait_for_timeout(1000)
        fade.append(await page.evaluate("() => window.__oscs.length"))
    print("started; osc count", fade)
    secs = [0, 10, 20, 30, 38, 39.5, 40.3, 40.8, 41.5, 43, 44.9, 46, 55, 84.5, 85.6, 86.5]
    base = await page.evaluate("() => window.__ctx.currentTime")
    for s in secs:
        now = await page.evaluate("() => window.__ctx.currentTime")
        wait = (base + s - 6 - now)
        if wait > 0: await page.wait_for_timeout(int(wait * 1000))
        r = await page.evaluate(SAMPLE)
        print(f"~{s}s", r["t"], "surprises", r["s"], "hum", r["hum"], "chimes", len(r["chimes"]))
    r = await page.evaluate(SAMPLE)
    print("chimes", r["chimes"])
    # turn off mid-cycle (~87s, before 3rd surprise at ~130s) -> check off then on
    await wake(page)
    await page.locator("[data-testid=hum-button]").click()
    await page.wait_for_timeout(2500)
    r = await page.evaluate("() => ({s: window.__humSurprises, alive: window.__oscs.filter(x=>!x.stopped && x.f0<200).length, st: document.querySelector('[data-testid=hum-button-state]')?.textContent})")
    print("AFTER OFF", r)
    await wake(page)
    await page.locator("[data-testid=hum-button]").click()
    await page.wait_for_timeout(600)
    r = await page.evaluate(SAMPLE)
    print("AFTER ON again", r["t"], r["s"], r["hum"], r["state"])
    await page.wait_for_timeout(5000)
    print("5s later", (await page.evaluate(SAMPLE))["hum"])
    # Off again quickly and wait past what would be the surprise (40s) -> counter should not increase
    await wake(page)
    await page.locator("[data-testid=hum-button]").click()
    s0 = await page.evaluate("() => window.__humSurprises")
    n0 = await page.evaluate("() => window.__oscs.length")
    await page.wait_for_timeout(40000)
    r = await page.evaluate(SAMPLE)
    print("40s after OFF: surprises", s0, "->", r["s"], "osc count", n0, "->", r["n"], "chimes total", len(r["chimes"]), "latest chime", r["chimes"][-4:])
    # 303 / music
    for tid in ["music-button", "acid-303-button"]:
        try:
            await wake(page); await page.locator(f"[data-testid={tid}]").click(timeout=3000); await page.wait_for_timeout(800)
            print(tid, "data-playing", await page.locator(f"[data-testid={tid}]").get_attribute("data-playing"))
            await wake(page); await page.locator(f"[data-testid={tid}]").click(); await page.wait_for_timeout(500)
        except Exception as e:
            print(tid, "err", e)
    print("ERRORS", errs)
    await b.close()

async def allowed(p):
    b = await p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
    page = await b.new_page(viewport={"width": 1920, "height": 1080})
    await page.add_init_script(INIT)
    await page.goto(URL); await page.wait_for_timeout(3000)
    print("ALLOWED", await page.evaluate(SAMPLE))
    await b.close()

async def main():
    async with async_playwright() as p:
        await allowed(p)
        await blocked(p)

if __name__ == "__main__":
    asyncio.run(main())
