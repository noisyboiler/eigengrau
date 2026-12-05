import asyncio, sys
from playwright.async_api import async_playwright
from PIL import Image, ImageStat
URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3000/"
async def visible(pg, w, h):
    await pg.screenshot(path="/tmp/a.png", clip={"x": w * 0.2, "y": h * 0.12, "width": w * 0.6, "height": h * 0.4})
    return ImageStat.Stat(Image.open("/tmp/a.png").convert("L")).extrema[0][1] > 150
async def m():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w, h in [(1440, 900), (1920, 800), (390, 844)]:
            ctx = await b.new_context(viewport={"width": w, "height": h})  # fresh profile, like a new private window
            pg = await ctx.new_page()
            await pg.goto(URL, wait_until="domcontentloaded")
            res = []
            for t in [400, 3000, 30000]:
                await pg.wait_for_timeout(t - (res[-1][0] if res else 0))
                res.append((t, await pg.locator("[data-testid=about-copy]").count() == 1 and await visible(pg, w, h)))
            await pg.click("[data-testid=about-text]"); await pg.wait_for_timeout(500)
            gone = await pg.locator("[data-testid=about-copy]").count() == 0
            await pg.reload(wait_until="networkidle"); await pg.wait_for_timeout(1500)
            again = await pg.locator("[data-testid=about-copy]").count()
            await pg.click("[data-testid=eigengrau-mark]"); await pg.wait_for_timeout(800)
            mark = await pg.locator("[data-testid=about-copy]").count()
            await pg.click("[data-testid=about-text]"); await pg.wait_for_timeout(500)
            print(w, h, "| first visit, about on screen at 0.4s/3s/30s:", [r[1] for r in res], "| click removes it:", gone, "| 2nd visit auto:", again, "| mark shows:", mark, "| click removes:", await pg.locator("[data-testid=about-copy]").count() == 0)
            await ctx.close()
        # a page Chrome prepared in the background (prerender) and shows later
        ctx = await b.new_context(viewport={"width": 1440, "height": 900}); pg = await ctx.new_page()
        await pg.add_init_script("window.__pr = true; Object.defineProperty(Document.prototype, 'prerendering', { get() { return window.__pr; } });")
        await pg.goto(URL, wait_until="networkidle"); await pg.wait_for_timeout(30000)
        before = await pg.locator("[data-testid=about-copy]").count(), await pg.evaluate("localStorage.getItem('eigengrau-about-seen')")
        await pg.evaluate("window.__pr = false; document.dispatchEvent(new Event('prerenderingchange'))"); await pg.wait_for_timeout(500)
        print("prerendered 30s then shown: about while hidden", before, "| about once shown:", await pg.locator("[data-testid=about-copy]").count(), await visible(pg, 1440, 900))
        await b.close()
asyncio.run(m())
