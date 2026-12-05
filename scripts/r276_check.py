import asyncio
from playwright.async_api import async_playwright
FX = "document.querySelector('[data-testid=effect-flash]').dataset.effect"
async def m():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w, h in [(320, 568), (360, 640), (390, 844), (1920, 800)]:
            pg = await b.new_page(viewport={"width": w, "height": h}, has_touch=w < 500)
            await pg.goto("http://localhost:3000/", wait_until="networkidle"); await pg.wait_for_timeout(1500)
            res = []
            for mid in ["dream", "rbd", "phosphenes"]:
                if not await pg.locator("[data-testid=about-copy]").count():
                    await pg.click("[data-testid=eigengrau-mark]"); await pg.wait_for_timeout(500)
                box = await pg.locator(f"[data-testid=mode-list-item-{mid}]").bounding_box()
                x, y = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
                top = await pg.evaluate(f"(()=>{{const e=document.elementFromPoint({x},{y}); return e.closest('[data-testid=about-copy]') ? 'under about' : 'free'}})()")
                await pg.mouse.click(x, y); await pg.wait_for_timeout(700)
                res.append((mid, top, await pg.evaluate(FX), await pg.locator("[data-testid=about-copy]").count()))
            print(w, h, res)
            await pg.close()
        pg = await b.new_page(viewport={"width": 1440, "height": 860})
        await pg.add_init_script("window.__journeyMs = 600; window.__journeyFadeSecs = 6;")
        await pg.goto("http://localhost:3000/", wait_until="networkidle"); await pg.wait_for_timeout(800)
        await pg.click("[data-testid=about-text]"); await pg.click("[data-testid=rotate-button]")
        while await pg.get_attribute("[data-testid=journey-end]", "data-on") != "true": await pg.wait_for_timeout(200)
        ops = []
        for i in range(12):
            ops.append(round(float(await pg.evaluate("getComputedStyle(document.querySelector('[data-testid=journey-end]')).opacity")) * float(await pg.evaluate("getComputedStyle(document.querySelector('[data-testid=journey-goodnight]')).opacity")), 2)); await pg.wait_for_timeout(1000)
        print("goodnight line visibility each second:", ops, "| text:", await pg.inner_text("[data-testid=journey-goodnight]"))
        await pg.screenshot(path="/app/scripts/out/r276_end.png")
        await b.close()
asyncio.run(m())
