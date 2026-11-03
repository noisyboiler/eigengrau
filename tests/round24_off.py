import asyncio
from playwright.async_api import async_playwright
from round24_sink import URL, INIT, SAMPLE, wake

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--autoplay-policy=document-user-activation-required"])
        page = await b.new_page(viewport={"width": 1920, "height": 1080})
        errs = []
        page.on("console", lambda m: m.type == "error" and errs.append(m.text))
        page.on("pageerror", lambda e: errs.append("PAGEERR " + str(e)))
        await page.add_init_script(INIT)
        await page.goto(URL); await page.wait_for_timeout(1500)
        await page.locator("[data-testid=hum-start-button]").click()
        await page.wait_for_timeout(10000)
        print("10s on", await page.evaluate(SAMPLE), flush=True)
        await wake(page); await page.locator("[data-testid=hum-button]").click()
        s0 = await page.evaluate("() => window.__humSurprises||0")
        await page.wait_for_timeout(2500)
        print("off alive hum", await page.evaluate("() => window.__oscs.filter(x=>!x.stopped && x.f0<200).length"), flush=True)
        await page.wait_for_timeout(33000)
        r = await page.evaluate(SAMPLE)
        print("~45s after start, hum off since 10s: surprises", s0, "->", r["s"], "chimes", r["chimes"], "ctx t", r["t"], flush=True)
        # fade-in check with re-enable
        await wake(page); await page.locator("[data-testid=hum-button]").click()
        await page.wait_for_timeout(500)
        print("re-on", await page.evaluate(SAMPLE), flush=True)
        for tid in ["music-button", "acid-303-button"]:
            try:
                await wake(page); await page.locator(f"[data-testid={tid}]").click(timeout=3000); await page.wait_for_timeout(800)
                print(tid, "data-playing", await page.locator(f"[data-testid={tid}]").get_attribute("data-playing"), flush=True)
                await wake(page); await page.locator(f"[data-testid={tid}]").click(timeout=3000); await page.wait_for_timeout(500)
            except Exception as e:
                print(tid, "err", str(e)[:200], flush=True)
        print("ERRORS", errs, flush=True)
        await b.close()

asyncio.run(main())
