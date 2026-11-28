# Round 141 offline thud render runner
import asyncio, json
from playwright.async_api import async_playwright
URL = "https://closed-eyes-visuals--92gtlq38.preview.emergentagent.com"

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
        page = await b.new_page()
        await page.goto(URL, wait_until="domcontentloaded", timeout=60000)
        await page.add_script_tag(path="/app/tests/r141_offline.js")
        for trial in range(3):
            r = await page.evaluate("() => window.__thudOffline()")
            for x in r: print("trial", trial, x)
        await b.close()
asyncio.run(main())
