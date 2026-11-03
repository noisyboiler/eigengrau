# Round 26: control (surprise + story noise when NOT sleeping) + mobile layout + regressions
import asyncio
from playwright.async_api import async_playwright
from round26_sleep import URL, wake

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--autoplay-policy=document-user-activation-required"])
        page = await b.new_page(viewport={"width": 390, "height": 844})
        errs = []
        page.on("pageerror", lambda e: errs.append("PAGEERR " + str(e)))
        await page.goto(URL); await page.wait_for_timeout(2000)
        await page.locator("[data-testid=hum-start-button]").click(timeout=4000)
        await page.wait_for_timeout(500)
        # story close noise when not sleeping
        await wake(page); await page.locator("[data-testid=sleep-story-button]").click(); await page.wait_for_timeout(800)
        await page.keyboard.press("Escape"); await page.wait_for_timeout(800)
        print("control lastNoise", await page.evaluate("() => window.__lastNoise || null"), flush=True)
        # mobile layout locked
        async def layout(tag):
            r = await page.evaluate("""() => {
              const ids=['sleep-button','hum-button','acid-sounds-button','mode-button','music-button'];
              const o={sw: document.documentElement.scrollWidth, cw: innerWidth};
              ids.forEach(i=>{const e=document.querySelector(`[data-testid=${i}]`); if(e){const b=e.getBoundingClientRect(); o[i]=[Math.round(b.left),Math.round(b.right),Math.round(b.top),Math.round(b.bottom)];}});
              return o;}""")
            print(tag, r, flush=True)
        await wake(page); await layout("mobile locked")
        await page.screenshot(path="/app/tests/r26_mobile_locked.jpg", quality=40)
        # unlock via 5 taps on title
        for _ in range(5):
            await page.locator("[data-testid=main-title]").click(); await page.wait_for_timeout(120)
        await page.wait_for_timeout(400)
        print("title taps unlock 303", await page.locator("[data-testid=acid-sounds-button]").count(), flush=True)
        await wake(page); await layout("mobile unlocked")
        await page.screenshot(path="/app/tests/r26_mobile_unlocked.jpg", quality=40)
        await wake(page); await page.locator("[data-testid=sleep-button]").click(); await page.wait_for_timeout(400)
        pk = await page.evaluate("() => {const b=document.querySelector('[data-testid=sleep-picker]').getBoundingClientRect(); return [b.left,b.right,b.top,b.bottom, document.documentElement.scrollWidth]}")
        print("picker rect", pk, flush=True)
        await page.screenshot(path="/app/tests/r26_mobile_picker.jpg", quality=40)
        await page.locator("[data-testid=sleep-pick-20]").click(); await page.wait_for_timeout(400)
        print("mobile sleep on", await page.locator("[data-testid=sleep-button]").inner_text(), "303", await page.locator("[data-testid=acid-sounds-button]").count(), flush=True)
        await wake(page); await layout("mobile sleeping")
        await wake(page); await page.locator("[data-testid=sleep-button]").click(); await page.wait_for_timeout(300)
        # regressions
        await wake(page)
        print("music btn", await page.locator("[data-testid=music-button]").count(), "nhs", await page.locator("[data-testid=insomnia-help-link]").get_attribute("href"), flush=True)
        await wake(page); await page.keyboard.type("memory"); await page.wait_for_timeout(1200)
        print("memory gate dialog", await page.locator('[role=dialog]').count(), flush=True)
        await page.keyboard.press("Escape")
        # control hum surprise (no sleep)
        await page.wait_for_timeout(42000)
        print("control humSurprises", await page.evaluate("() => window.__humSurprises || 0"), flush=True)
        print("ERRORS", errs, flush=True)
        await b.close()

asyncio.run(main())
