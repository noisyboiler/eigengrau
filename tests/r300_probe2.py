import asyncio, sys
sys.path.insert(0, "/app/tests")
from playwright.async_api import async_playwright
from r298_common import open_at
from r300_probe import JS
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await open_at(b, 12, 10)
        await pg.click("[data-testid=mode-list-item-morning]"); await pg.wait_for_timeout(1500)
        await pg.click("[data-testid=morning-list-item-eigengrau]"); await pg.wait_for_timeout(1500)
        print("about?", await pg.locator("[data-testid=about-text]").count())
        if await pg.locator("[data-testid=about-text]").count():
            await pg.click("[data-testid=about-text]", force=True); await pg.wait_for_timeout(800)
        await pg.click("[data-testid=sleepless-switch-button]")
        for t in (300, 1500, 4000, 6000):
            await pg.wait_for_timeout(t)
            print(t, await pg.evaluate(JS))
        await pg.screenshot(path="/app/tests/out_r300_probe2.png", quality=40, type="jpeg")
        await b.close()
asyncio.run(main())
