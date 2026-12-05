import asyncio
from playwright.async_api import async_playwright
FX = "document.querySelector('[data-testid=effect-flash]').dataset.effect"
async def m():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w, h in [(1440, 900), (390, 844)]:
            pg = await b.new_page(viewport={"width": w, "height": h})
            await pg.add_init_script("localStorage.setItem('eigengrau-about-seen','1')")
            await pg.goto("http://localhost:3000/", wait_until="networkidle"); await pg.wait_for_timeout(1000)
            sl = "[data-testid=mode-list-item-milkyway].now-sleep-link"
            size = lambda: pg.evaluate(f"(()=>{{const r=document.querySelector('{sl}').getBoundingClientRect();return [Math.round(r.width),Math.round(r.height),getComputedStyle(document.querySelector('{sl}')).fontSize]}})()")
            s0 = await size(); print(w, "label:", await pg.inner_text(sl))
            await pg.click(sl); await pg.wait_for_timeout(1500)
            s1 = await size(); on = await pg.evaluate(FX), await pg.evaluate("window.__sleepModeLeft")
            await pg.click(sl); await pg.wait_for_timeout(1500)
            s2 = await size(); off = await pg.evaluate(FX), await pg.evaluate("window.__sleepModeLeft")
            await pg.click(sl); await pg.wait_for_timeout(1500); s3 = await size()
            print(w, "sizes idle/on/off/on:", s0, s1, s2, s3, "| 1st tap:", on, "| 2nd tap:", off)
            await pg.close()
        ctx = await b.new_context(geolocation={"latitude": -33.87, "longitude": 151.21}, permissions=["geolocation"])
        pg = await ctx.new_page(); await pg.goto("http://localhost:3000/", wait_until="networkidle"); await pg.wait_for_timeout(1500)
        print("granted ->", await pg.evaluate("localStorage.getItem('eigengrau-sun-here')"))
        await ctx.close()
        ctx = await b.new_context(); pg = await ctx.new_page(); await pg.goto("http://localhost:3000/", wait_until="networkidle"); await pg.wait_for_timeout(1500)
        print("declined ->", await pg.evaluate("localStorage.getItem('eigengrau-sun-here')"), "| sky still shows:", await pg.get_attribute("[data-testid=sky-arc]", "data-body"))
        await b.close()
asyncio.run(m())
