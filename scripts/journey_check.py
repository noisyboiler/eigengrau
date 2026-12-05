import asyncio
from playwright.async_api import async_playwright
FX = "document.querySelector('[data-testid=effect-flash]').dataset.effect"
async def m():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width": 1440, "height": 860})
        await pg.add_init_script("localStorage.setItem('eigengrau-about-seen','1'); window.__journeyMs = 1500;")
        await pg.goto("http://localhost:3000/", wait_until="networkidle"); await pg.wait_for_timeout(1500)
        print("title:", await pg.get_attribute("[data-testid=rotate-button]", "title"))
        await pg.click("[data-testid=rotate-button]")
        seen = []
        for _ in range(60):
            fx = await pg.evaluate(FX)
            if not seen or seen[-1] != fx: seen.append(fx)
            if await pg.get_attribute("[data-testid=rotate-button]", "aria-pressed") == "false": break
            await pg.wait_for_timeout(500)
        print("journey:", seen, "| rotate on at end:", await pg.get_attribute("[data-testid=rotate-button]", "aria-pressed"), "| final:", await pg.evaluate(FX))
        await pg.click("[data-testid=rotate-button]"); await pg.wait_for_timeout(500)
        print("started:", await pg.evaluate(FX), await pg.get_attribute("[data-testid=rotate-button]", "aria-pressed"))
        await pg.click("[data-testid=rotate-button]"); await pg.wait_for_timeout(2500)
        print("tap again stops:", await pg.get_attribute("[data-testid=rotate-button]", "aria-pressed"), await pg.evaluate(FX))
        await pg.click("[data-testid=rotate-button]"); await pg.wait_for_timeout(2200)
        await pg.click("[data-testid=sleepless-switch-button]"); await pg.wait_for_timeout(400)
        if not await pg.locator("[data-testid=mode-list-item-rbd]").is_visible(): await pg.click("[data-testid=sleepless-switch-button]")
        await pg.click("[data-testid=mode-list-item-rbd]"); await pg.wait_for_timeout(2500)
        print("pick mode stops:", await pg.get_attribute("[data-testid=rotate-button]", "aria-pressed"), await pg.evaluate(FX))
        await pg.click("[data-testid=rotate-button]"); await pg.wait_for_timeout(300)
        await pg.click("[data-testid=awake-button]"); await pg.wait_for_timeout(2500)
        print("awake stops:", await pg.get_attribute("[data-testid=rotate-button]", "aria-pressed"), await pg.evaluate(FX))
        await b.close()
asyncio.run(m())
