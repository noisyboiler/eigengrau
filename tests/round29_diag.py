# Round 29 diagnostics: what covers the clouds item on laptop/mobile; mobile clicks with in-viewport wake
import asyncio, json
from playwright.async_api import async_playwright
from round26_sleep import URL

DIAG = """() => [...document.querySelectorAll('[data-testid^=mode-list-item-]')].slice(-3).map(e => {
  const r = e.getBoundingClientRect(); const pts = [[r.left+8, r.top+r.height/2],[r.left + r.width/2, r.top + r.height/2],[r.right-6, r.top+r.height/2]];
  return [e.dataset.testid, Math.round(r.top), Math.round(r.bottom), pts.map(([x,y]) => { const t = document.elementFromPoint(x,y);
    return e.contains(t) ? 'self' : (t ? (t.dataset.testid || t.tagName + '.' + t.className) : null); })]; })"""

async def wake(page):
    await page.mouse.move(200, 700); await page.mouse.move(210, 710); await page.wait_for_timeout(150)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for (w, h, tag) in [(390, 844, "mobile"), (1920, 800, "desk")]:
            page = await b.new_page(viewport={"width": w, "height": h})
            await page.goto(URL, wait_until="domcontentloaded", timeout=60000); await page.wait_for_timeout(3500)
            try: await page.locator("[data-testid=hum-start-button]").click(timeout=4000)
            except Exception: pass
            await wake(page)
            print(tag, "locked", await page.evaluate(DIAG))
            await page.keyboard.type("acid", delay=80); await page.wait_for_timeout(500); await wake(page)
            print(tag, "unlocked", await page.evaluate(DIAG))
            ok = []
            for mid in ["clouds", "afx", "worm", "eigengrau"]:
                await wake(page)
                try:
                    await page.locator(f"[data-testid=mode-list-item-{mid}]").click(timeout=3000)
                except Exception as e:
                    ok.append((mid, "CLICK FAIL")); continue
                await page.wait_for_timeout(150)
                ok.append((mid, await page.locator("[data-testid=effect-flash]").get_attribute("data-effect")))
            print(tag, "clicks", ok)
            await wake(page)
            await page.screenshot(path=f"/app/tests/r29_{tag}_diag.jpg", quality=40, type="jpeg")
            await page.close()
        await b.close()

asyncio.run(main())
