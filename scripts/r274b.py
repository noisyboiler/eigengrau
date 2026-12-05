import asyncio, sys
from playwright.async_api import async_playwright
URL = sys.argv[1]
async def m():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={"width": 1920, "height": 800}); pg = await ctx.new_page()
        if len(sys.argv) > 2: await pg.add_init_script("Object.defineProperty(Document.prototype, 'visibilityState', { get() { return 'hidden'; } })")
        await pg.goto(URL, wait_until="domcontentloaded")
        for t in [1, 3, 8, 15]:
            await pg.wait_for_timeout(1000 if t == 1 else (t - prev) * 1000); prev = t
            txt = await pg.evaluate("document.body.innerText")
            print(t, "s | 'cannot sleep' in page text:", "cannot sleep" in txt, "| about-copy:", await pg.locator("[data-testid=about-copy]").count(),
                  "| sound note shown:", await pg.get_attribute("[data-testid=sound-hint]", "data-show"), "| still-silent line:", "still silent" in txt,
                  "| seen:", await pg.evaluate("localStorage.getItem('eigengrau-about-seen')"), "| vis:", await pg.evaluate("document.visibilityState+' '+document.prerendering"))
        await pg.screenshot(path="/app/scripts/out/r274b.png")
        await b.close()
asyncio.run(m())
