import asyncio
from playwright.async_api import async_playwright
from PIL import Image
OUT = "/app/docs/eigengrau.png"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={"width": 1920, "height": 1080})
        await pg.goto("http://localhost:3000/", wait_until="networkidle")
        await pg.wait_for_timeout(3500)
        await pg.mouse.click(960, 300)
        await pg.wait_for_timeout(600)
        await pg.click("[data-testid=sleepless-switch-button]")
        await pg.wait_for_timeout(600)
        await pg.click("[data-testid=eigengrau-mark]")
        await pg.mouse.move(1919, 1079)
        await pg.wait_for_timeout(4500)
        print(await pg.evaluate("[document.querySelector('[data-testid=effect-flash]').dataset.effect, !!document.querySelector('[data-testid=about-copy]'), document.querySelector('.stage').className]"))
        await pg.screenshot(path=OUT)
        Image.open(OUT).convert("RGB").save(OUT, "PNG")
        print(Image.open(OUT).size)
        await b.close()
asyncio.run(main())
