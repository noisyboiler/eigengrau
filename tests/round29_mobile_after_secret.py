# Round 29 retest: mobile afx/clouds clickability while secret popup open vs after it auto-closes (10s)
import asyncio
from playwright.async_api import async_playwright
from round26_sleep import URL
from round29_retest import HIT, wake
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); w = 390
        page = await b.new_page(viewport={"width": 390, "height": 844})
        await page.goto(URL, wait_until="domcontentloaded", timeout=60000); await page.wait_for_timeout(3500)
        await page.locator("[data-testid=hum-start-button]").click(timeout=4000)
        await wake(page, w); await page.keyboard.type("acid", delay=80); await page.wait_for_timeout(500)
        sl = await page.evaluate("(()=>{const e=document.querySelector('[data-testid=secret-link]'); if(!e) return null; const r=e.getBoundingClientRect(); return [Math.round(r.left),Math.round(r.top),Math.round(r.right),Math.round(r.bottom)]})()")
        print("secret-link box", sl)
        await page.screenshot(path="/app/tests/r29b_mobile_secret.jpg", quality=40, type="jpeg")
        await page.wait_for_timeout(10500); await wake(page, w)
        print("secret present after 11s:", await page.locator("[data-testid=secret-link]").count())
        hit = await page.evaluate(HIT)
        print("bad hits", [x for x in hit if any(q != 'self' for q in x[5])])
        res = []
        for mid in ["clouds", "afx", "worm"]:
            await wake(page, w)
            try: await page.locator(f"[data-testid=mode-list-item-{mid}]").click(timeout=3000)
            except Exception: res.append((mid, "FAIL")); continue
            await page.wait_for_timeout(150); res.append((mid, await page.locator("[data-testid=effect-flash]").get_attribute("data-effect")))
        print("clicks", res)
        # sleep hides afx on mobile
        await wake(page, w); await page.locator("[data-testid=sleep-button]").click(); await page.wait_for_timeout(300)
        await page.locator("[data-testid=sleep-pick-20]").click(); await page.wait_for_timeout(600)
        print("after sleep afx items", await page.locator("[data-testid=mode-list-item-afx]").count(), "effect", await page.locator("[data-testid=effect-flash]").get_attribute("data-effect"))
        await b.close()
asyncio.run(main())
