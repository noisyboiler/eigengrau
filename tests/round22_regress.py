import asyncio, json
from playwright.async_api import async_playwright
from round22_hum import URL, INIT, st, wake

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--autoplay-policy=document-user-activation-required"])
        ctx = await b.new_context(viewport={"width": 1920, "height": 1080})
        page = await ctx.new_page()
        errs = []
        page.on("console", lambda m: m.type == "error" and errs.append(m.text))
        page.on("pageerror", lambda e: errs.append("PAGEERR " + str(e)))
        await page.add_init_script(INIT)
        await page.goto(URL); await page.wait_for_timeout(1200)
        print("start", await st(page))
        # Space first while blocked
        await wake(page); await page.keyboard.press("Space"); await page.wait_for_timeout(800)
        print("after Space while blocked", await st(page))
        modes = []
        for i in range(10):
            await page.keyboard.press("Space"); await page.wait_for_timeout(250)
            modes.append(await page.evaluate("JSON.parse(localStorage.getItem('closed-eyes-settings')||'{}').effectId"))
        print("modes", modes)
        await wake(page)
        lbl = page.locator("[data-testid=music-play-stop-label]")
        print("music label", await lbl.text_content())
        await page.locator("[data-testid=music-play-stop-button]").click(); await page.wait_for_timeout(800)
        print("music after click", await lbl.text_content())
        await wake(page); await page.locator("[data-testid=music-play-stop-button]").click(); await page.wait_for_timeout(500)
        print("music after 2nd click", await lbl.text_content())
        await wake(page)
        async with ctx.expect_page(timeout=5000) as np:
            await page.locator("[data-testid=acid-sounds-button]").click()
        newp = await np.value
        await page.wait_for_timeout(800)
        print("303 opened", newp.url, "state", await page.locator("[data-testid=acid-sounds-button]").text_content())
        await newp.close()
        await wake(page); await page.locator("[data-testid=acid-sounds-button]").click(); await page.wait_for_timeout(500)
        print("303 off", await page.locator("[data-testid=acid-sounds-button]").text_content())
        strip = page.locator("[data-testid=acid-strip-link]")
        print("strip", await strip.get_attribute("href"), await strip.bounding_box())
        print("final", await st(page))
        print("ERRORS", errs)
        await b.close()

asyncio.run(main())
