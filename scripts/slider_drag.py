import asyncio, sys
from playwright.async_api import async_playwright
async def m():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w, h in [(1440, 900), (1920, 800), (390, 844)]:
            ctx = await b.new_context(viewport={"width": w, "height": h}, has_touch=(w < 500), is_mobile=(w < 500))
            pg = await ctx.new_page()
            await pg.add_init_script("localStorage.setItem('eigengrau-about-seen','1')")
            await pg.goto(sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3000/", wait_until="networkidle"); await pg.wait_for_timeout(1200)
            await pg.click("[data-testid=sleep-length]"); await pg.wait_for_timeout(400)
            th = pg.locator("[data-testid=sleep-length-panel] [role=slider]")
            bx = await th.bounding_box(); tr = await pg.locator("[data-testid=sleep-length-popover-slider]").bounding_box()
            before = await pg.inner_text("[data-testid=sleep-length]")
            x, y = bx["x"] + bx["width"] / 2, bx["y"] + bx["height"] / 2
            top = await pg.evaluate(f"(()=>{{const e=document.elementFromPoint({x},{y});return e.tagName+'.'+e.className.toString().slice(0,60)+' '+(e.dataset.testid||'')}})()")
            await pg.mouse.move(x, y); await pg.mouse.down()
            for i in range(1, 11): await pg.mouse.move(x + (tr["x"] + tr["width"] - x) * i / 10, y); await pg.wait_for_timeout(30)
            await pg.mouse.up(); await pg.wait_for_timeout(300)
            open_ = await pg.locator("[data-testid=sleep-length-panel]").count()
            print(w, h, "before", before, "| after drag", await pg.inner_text("[data-testid=sleep-length]"), "| panel open", open_, "| element at thumb:", top)
            await ctx.close()
        await b.close()
asyncio.run(m())
