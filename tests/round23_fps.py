import asyncio
from playwright.async_api import async_playwright
from round23_clouds import URL, fps

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        page = await b.new_page(viewport={"width": 1920, "height": 1080})
        await page.goto(URL); await page.wait_for_timeout(800)
        for m in ["fat-fish", "afx", "clouds"]:
            await page.evaluate(f"localStorage.setItem('closed-eyes-settings', JSON.stringify({{effectId:'{m}'}}))")
            await page.reload(); await page.wait_for_timeout(2000)
            print(m, "fps", await fps(page, 3000))
        await page.screenshot(path="/app/tests/r23_clouds_c.jpg", quality=40, type="jpeg")
        await b.close()

asyncio.run(main())
