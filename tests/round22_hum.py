import asyncio
from playwright.async_api import async_playwright

URL = "https://closed-eyes-visuals--92gtlq38.preview.emergentagent.com"
INIT = """
window.__osc = 0;
const _s = OscillatorNode.prototype.start;
OscillatorNode.prototype.start = function(...a){ window.__osc++; return _s.apply(this, a); };
const _AC = window.AudioContext;
window.AudioContext = class extends _AC { constructor(...a){ super(...a); window.__ctx = this; } };
"""

async def st(page):
    return await page.evaluate("""() => ({osc: window.__osc, ctx: window.__ctx && window.__ctx.state,
      big: !!document.querySelector('[data-testid=hum-start-button]'),
      hum: document.querySelector('[data-testid=hum-button-state]')?.textContent})""")

async def wake(page):
    await page.mouse.move(300, 300); await page.mouse.move(320, 310); await page.wait_for_timeout(200)

async def blocked(p):
    b = await p.chromium.launch(args=["--autoplay-policy=document-user-activation-required"])
    page = await b.new_page(viewport={"width": 1920, "height": 1080})
    errs = []
    page.on("console", lambda m: m.type == "error" and errs.append(m.text))
    page.on("pageerror", lambda e: errs.append("PAGEERR " + str(e)))
    await page.add_init_script(INIT)
    await page.goto(URL); await page.wait_for_timeout(300)
    print("BLOCKED t=0.3s", await st(page))
    await page.wait_for_timeout(1200)
    print("BLOCKED t=1.5s", await st(page))
    bb = await page.locator("[data-testid=hum-start-button]").bounding_box()
    print("big bbox desktop", bb)
    await page.screenshot(path="/app/tests/r22_blocked.jpg", quality=40, type="jpeg")
    # idle visibility
    await page.wait_for_timeout(4000)
    print("idle class", await page.evaluate("document.querySelector('.stage')?.className"),
          "big visible", await page.locator("[data-testid=hum-start-button]").is_visible())
    # top element at center of big button
    if bb:
        top = await page.evaluate(f"document.elementFromPoint({bb['x']+bb['width']/2},{bb['y']+bb['height']/2})?.closest('[data-testid]')?.dataset.testid")
        print("top elem at centre", top)
    await page.locator("[data-testid=hum-start-button]").click()
    await page.wait_for_timeout(1000)
    print("AFTER big click", await st(page))
    # turn off stays off
    await wake(page)
    await page.locator("[data-testid=hum-button]").click()
    await page.wait_for_timeout(2500)
    print("AFTER HUM off", await st(page))
    # interact with other things
    await wake(page); await page.keyboard.press("Space"); await page.wait_for_timeout(500)
    await wake(page)
    try:
        await page.locator("[data-testid=music-button]").click(timeout=3000); await page.wait_for_timeout(800)
        print("music state", await page.locator("[data-testid=music-button]").get_attribute("data-playing"))
        await wake(page); await page.locator("[data-testid=music-button]").click(); await page.wait_for_timeout(500)
    except Exception as e:
        print("music err", e)
    await page.wait_for_timeout(1500)
    print("AFTER other interactions (hum should still OFF, no big)", await st(page))
    print("ERRORS", errs)
    await b.close()

async def toggle_path(p):
    b = await p.chromium.launch(args=["--autoplay-policy=document-user-activation-required"])
    page = await b.new_page(viewport={"width": 390, "height": 844})
    await page.add_init_script(INIT)
    await page.goto(URL); await page.wait_for_timeout(1500)
    print("MOBILE blocked", await st(page))
    boxes = await page.evaluate("""() => Object.fromEntries([...document.querySelectorAll('[data-testid]')].filter(e=>e.offsetParent!==null).map(e=>{const r=e.getBoundingClientRect();return [e.dataset.testid,[Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)]]}))""")
    for k in ["hum-start-button", "main-title", "hum-button", "mode-button", "music-button", "acid-303-button"]:
        print(" ", k, boxes.get(k))
    await page.screenshot(path="/app/tests/r22_mobile.jpg", quality=40, type="jpeg")
    await wake(page)
    await page.locator("[data-testid=hum-button]").click(force=True)
    await page.wait_for_timeout(1000)
    print("MOBILE after small HUM toggle", await st(page))
    await b.close()

async def allowed(p):
    b = await p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
    page = await b.new_page(viewport={"width": 1920, "height": 1080})
    await page.add_init_script(INIT)
    seen = []
    await page.goto(URL)
    for i in range(10):
        s = await st(page); seen.append(s["big"]); await page.wait_for_timeout(200)
    print("ALLOWED", await st(page), "big ever seen:", any(seen))
    await b.close()

async def main():
    async with async_playwright() as p:
        await blocked(p)
        await toggle_path(p)
        await allowed(p)

asyncio.run(main())
