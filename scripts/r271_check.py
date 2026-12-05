import asyncio
from playwright.async_api import async_playwright
FX = "document.querySelector('[data-testid=effect-flash]').dataset.effect"
SL = "[data-testid=mode-list-item-milkyway].now-sleep-link"
async def m():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width": 1440, "height": 860})
        await pg.add_init_script("localStorage.setItem('eigengrau-about-seen','1'); window.__journeyMs = 1500; window.__journeyFadeSecs = 3;")
        await pg.goto("http://localhost:3000/", wait_until="networkidle"); await pg.wait_for_timeout(1000)
        await pg.mouse.click(700, 300)
        await pg.click("[data-testid=rotate-button]"); await pg.wait_for_timeout(500)
        print("after rotate tap: mode", await pg.evaluate(FX), "| sleep countdown active:", await pg.get_attribute(SL, "data-active"), "| sleep panel:", await pg.locator("[data-testid=sleep-panel]").count())
        seen, sleep_on = [], False
        for _ in range(200):
            fx = await pg.evaluate(FX)
            if not seen or seen[-1] != fx: seen.append(fx)
            sleep_on = sleep_on or await pg.get_attribute(SL, "data-active") == "true"
            if await pg.get_attribute("[data-testid=journey-end]", "data-on") == "true": break
            await pg.wait_for_timeout(300)
        print("journey:", seen, "| milkyway/sleep countdown ever on:", sleep_on or "milkyway" in seen)
        await pg.wait_for_timeout(3500)
        print("end: overlay opacity", await pg.evaluate("getComputedStyle(document.querySelector('[data-testid=journey-end]')).opacity"),
              "| rotate on:", await pg.get_attribute("[data-testid=rotate-button]", "aria-pressed"))
        await pg.screenshot(path="/app/scripts/out/r271_end.png")
        print("before tap:", await pg.evaluate(FX), await pg.evaluate("window.__sun && window.__sun.day"))
        await pg.mouse.click(700, 400); await pg.wait_for_timeout(2500)
        print("after tap: overlay", await pg.get_attribute("[data-testid=journey-end]", "data-on"), await pg.evaluate("getComputedStyle(document.querySelector('[data-testid=journey-end]')).opacity"), "| mode", await pg.evaluate(FX))
        await b.close()
asyncio.run(m())
