# Round 306 regression: alarm / countdown / cycle exclusivity
import asyncio, sys, time
sys.path.insert(0, "/app/tests")
from playwright.async_api import async_playwright
from r298_common import open_at, state
def now_ms(): return int(time.time() * 1000)
def mid(base):
    n = now_ms() + base; return (n // 3600000) * 3600000 + 20 * 60000 - now_ms()
R=[]
def check(n, ok, i=""): R.append(ok); print(("PASS " if ok else "FAIL ")+n, "" if ok else i, flush=True)
async def opts(pg):
    if not await pg.locator("[data-testid=rotate-button]").is_visible():
        await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(600)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await open_at(b, 12, 10); sun = await pg.evaluate("window.__sun"); await pg.close()
        pg = await open_at(b, 0, 0, shift=mid(sun["rise"] - 3*3600000 - now_ms()), w=1440, h=900)
        await opts(pg)
        await pg.click("[data-testid=rotate-button]"); await pg.wait_for_timeout(600)
        check("cycle on", await pg.get_attribute("[data-testid=rotate-button]", "aria-pressed") == "true")
        await pg.locator("[data-testid=awake-button]").last.click(force=True); await pg.wait_for_timeout(400)
        await pg.fill("[data-testid=awake-alarm-input]", "03:33"); await pg.wait_for_timeout(800)
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(800)
        await opts(pg)
        check("alarm stops cycle", await pg.get_attribute("[data-testid=rotate-button]", "aria-pressed") == "false")
        await pg.click("[data-testid=rotate-button]"); await pg.wait_for_timeout(800)
        al = await pg.evaluate("localStorage.getItem('eigengrau-alarm') || ''")
        txt = await pg.locator("[data-testid=awake-button]").last.text_content()
        print("after cycle on, alarm storage:", al, "awake text:", txt)
        check("cycle clears alarm", await pg.get_attribute("[data-testid=rotate-button]", "aria-pressed") == "true" and "03:33" not in (txt or ""), (al, txt))
        btn = pg.locator("[data-testid=now-sleep-link], [data-testid=now-sleep-button]")
        print("countdown btns", await btn.count())
        if await btn.count():
            await btn.first.click(); await pg.wait_for_timeout(1200)
            await opts(pg)
            check("countdown stops cycle", await pg.get_attribute("[data-testid=rotate-button]", "aria-pressed") == "false")
        check("no page errors", not pg._errs, pg._errs)
        await b.close()
    print(f"{sum(R)}/{len(R)} passed")
asyncio.run(main())
