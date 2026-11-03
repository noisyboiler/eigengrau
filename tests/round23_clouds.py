import asyncio, json
from playwright.async_api import async_playwright

URL = "https://closed-eyes-visuals--92gtlq38.preview.emergentagent.com"
INIT = """
window.__osc = 0; window.__ramps = []; window.__rp = [];
const _s = OscillatorNode.prototype.start;
OscillatorNode.prototype.start = function(...a){ window.__osc++; return _s.apply(this, a); };
const _AC = window.AudioContext;
window.AudioContext = class extends _AC { constructor(...a){ super(...a); window.__ctx = this; } };
const _lr = AudioParam.prototype.linearRampToValueAtTime;
AudioParam.prototype.linearRampToValueAtTime = function(v, t){ const now = window.__ctx ? window.__ctx.currentTime : 0;
  window.__ramps.push({v, dur: +(t - now).toFixed(3), startVal: this.value, state: window.__ctx && window.__ctx.state}); window.__rp.push(this); return _lr.call(this, v, t); };
"""

async def st(page):
    return await page.evaluate("""() => ({osc: window.__osc, ctx: window.__ctx && window.__ctx.state,
      big: !!document.querySelector('[data-testid=hum-start-button]'),
      hum: document.querySelector('[data-testid=hum-button-state]')?.textContent})""")

async def wake(page):
    await page.mouse.move(300, 300); await page.mouse.move(320, 310); await page.wait_for_timeout(200)

async def sample_ramp(page, idx, n=14, step=500):
    out = []
    for _ in range(n):
        out.append(await page.evaluate(f"() => {{ const p = window.__rp[{idx}]; return p ? [+window.__ctx.currentTime.toFixed(2), +p.value.toFixed(4)] : null; }}"))
        await page.wait_for_timeout(step)
    return out

async def pixel_stats(page):
    return await page.evaluate("""() => { const c = document.querySelector('[data-testid=canvas-experience]');
      const g = c.getContext('2d'); const d = g.getImageData(0,0,c.width,c.height).data; let r=0,gg=0,b=0,n=0,yellow=0,bright=0;
      for (let i=0;i<d.length;i+=4*97){ r+=d[i]; gg+=d[i+1]; b+=d[i+2]; n++; if (d[i]>170&&d[i+1]>140&&d[i+2]<110) yellow++; if (d[i]+d[i+1]+d[i+2]>420) bright++; }
      return {avg:[Math.round(r/n), Math.round(gg/n), Math.round(b/n)], yellowPct:+(100*yellow/n).toFixed(2), brightPct:+(100*bright/n).toFixed(2)}; }""")

async def fps(page, ms=2000):
    return await page.evaluate(f"""() => new Promise(res => {{ let n=0; const s=performance.now(); const f=()=>{{ n++; if (performance.now()-s<{ms}) requestAnimationFrame(f); else res(Math.round(n*1000/(performance.now()-s))); }}; requestAnimationFrame(f); }})""")

async def hum_and_title(p):
    b = await p.chromium.launch(args=["--autoplay-policy=document-user-activation-required"])
    page = await b.new_page(viewport={"width": 1920, "height": 1080})
    errs = []
    page.on("console", lambda m: m.type == "error" and errs.append(m.text))
    page.on("pageerror", lambda e: errs.append("PAGEERR " + str(e)))
    await page.add_init_script(INIT)
    await page.goto(URL); await page.wait_for_timeout(1500)
    t = page.locator("[data-testid=main-title]")
    style = await t.evaluate("e => { const s = getComputedStyle(e); return [s.fontStyle, s.fontFamily]; }")
    print("TITLE doc=", repr(await page.title()), "| h1=", repr(await t.text_content()), style)
    print("before", await st(page))
    await page.locator("[data-testid=hum-start-button]").click()
    await page.wait_for_timeout(100)
    print("after big click", await st(page), "ramps", await page.evaluate("window.__ramps"))
    print("BIG-BUTTON RAMP samples [ctxTime, gain]", await sample_ramp(page, 0))
    # HUM off then on via toggle
    await wake(page); await page.locator("[data-testid=hum-button]").click(); await page.wait_for_timeout(2000)
    print("after HUM off", await st(page))
    await wake(page); await page.locator("[data-testid=hum-button]").click(); await page.wait_for_timeout(100)
    print("after HUM on", await st(page), "ramps", await page.evaluate("window.__ramps"))
    print("TOGGLE RAMP samples", await sample_ramp(page, len(await page.evaluate("window.__ramps")) - 1, n=8, step=800))
    # hidden triggers: 5 taps -> rave
    await wake(page)
    for _ in range(5):
        await t.click(); await page.wait_for_timeout(120)
    await page.wait_for_timeout(400)
    print("RAVE overlay after 5 taps:", await page.locator("[data-testid=rave-overlay]").count(),
          "stage class", await page.evaluate("document.querySelector('[data-testid=visualiser-stage]').className"))
    await page.wait_for_timeout(2500)
    # hold 2s -> gate
    await wake(page)
    bb = await t.bounding_box()
    await page.mouse.move(bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2)
    await page.mouse.down(); await page.wait_for_timeout(2300); await page.mouse.up()
    await page.wait_for_timeout(600)
    gate = page.locator("[data-testid=secret-gate-dialog]")
    print("GATE open after 2s hold:", await gate.count(), "step", await gate.get_attribute("data-step") if await gate.count() else None,
          "login btn", await page.locator("[data-testid=gate-login-button]").count())
    print("ERRORS", errs)
    await b.close()

async def clouds_mode(p):
    b = await p.chromium.launch()
    page = await b.new_page(viewport={"width": 1920, "height": 1080})
    errs = []
    page.on("console", lambda m: m.type == "error" and errs.append(m.text))
    page.on("pageerror", lambda e: errs.append("PAGEERR " + str(e)))
    await page.goto(URL); await page.wait_for_timeout(800)
    # mode cycle from eigengrau
    await page.evaluate("localStorage.setItem('closed-eyes-settings', JSON.stringify({effectId:'eigengrau'}))")
    await page.reload(); await page.wait_for_timeout(1200)
    modes = []
    await wake(page)
    for _ in range(11):
        await page.keyboard.press("Space"); await page.wait_for_timeout(250)
        modes.append(await page.evaluate("JSON.parse(localStorage.getItem('closed-eyes-settings')||'{}').effectId"))
    print("SPACE cycle", modes)
    await wake(page)
    mb = []
    for _ in range(2):
        await page.locator("[data-testid=mode-button]").click(); await page.wait_for_timeout(250)
        mb.append(await page.evaluate("JSON.parse(localStorage.getItem('closed-eyes-settings')||'{}').effectId"))
    print("MODE button", mb)
    # clouds directly
    await page.evaluate("localStorage.setItem('closed-eyes-settings', JSON.stringify({effectId:'clouds'}))")
    await page.reload(); await page.wait_for_timeout(2500)
    print("flash data-effect", await page.locator("[data-testid=effect-flash]").get_attribute("data-effect"))
    print("stats t=2.5s", await pixel_stats(page))
    await page.screenshot(path="/app/tests/r23_clouds_a.jpg", quality=40, type="jpeg")
    print("fps", await fps(page))
    for i in range(4):
        await page.wait_for_timeout(5000)
        print(f"stats t~{2.5 + 2 + 5 * (i + 1)}s", await pixel_stats(page))
    print("fps after 20s", await fps(page))
    await page.screenshot(path="/app/tests/r23_clouds_b.jpg", quality=40, type="jpeg")
    print("ERRORS", errs)
    await b.close()

async def mobile(p):
    b = await p.chromium.launch(args=["--autoplay-policy=document-user-activation-required"])
    page = await b.new_page(viewport={"width": 390, "height": 844})
    await page.goto(URL); await page.wait_for_timeout(1500)
    await page.locator("[data-testid=hum-start-button]").click(); await page.wait_for_timeout(500)
    await wake(page)
    boxes = await page.evaluate("""() => Object.fromEntries([...document.querySelectorAll('[data-testid]')].filter(e=>e.offsetParent!==null).map(e=>{const r=e.getBoundingClientRect();return [e.dataset.testid,[Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)]]}))""")
    for k in ["main-title", "hum-button", "acid-sounds-button", "mode-button", "music-play-stop-button", "acid-raid-link", "insomnia-help-link", "acid-strip-link"]:
        print(" ", k, boxes.get(k))
    print("title scrollWidth vs width", await page.evaluate("(() => { const e = document.querySelector('[data-testid=main-title]'); return [e.scrollWidth, e.clientWidth, getComputedStyle(e).whiteSpace]; })()"))
    print("doc overflow-x", await page.evaluate("[document.documentElement.scrollWidth, innerWidth]"))
    await page.screenshot(path="/app/tests/r23_mobile.jpg", quality=40, type="jpeg")
    await b.close()

async def main():
    async with async_playwright() as p:
        await hum_and_title(p)
        await clouds_mode(p)
        await mobile(p)

if __name__ == "__main__":
    asyncio.run(main())
