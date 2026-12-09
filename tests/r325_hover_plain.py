# Round 325: Round 319 hover close-after-leave with secrets off (sky mode)
import asyncio, sys
sys.path.insert(0, "/app/tests")
from playwright.async_api import async_playwright
from r298_common import open_at
from r324_braindance import R, check, mid, base_for, sun_of, flash
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
        sun = await sun_of(b)
        for secrets in (False, True):
            pg = await open_at(b, 0, 0, shift=mid(base_for(sun, "night")))
            if secrets:
                await pg.keyboard.press("s"); await pg.wait_for_timeout(1200)
            vis = lambda s: pg.evaluate("(s) => { const e = document.querySelector(s); if (!e || !e.getBoundingClientRect().width) return false; for (let x = e.querySelector('ul') || e; x; x = x.parentElement) { const c = getComputedStyle(x); if (c.visibility === 'hidden' || c.opacity === '0') return false; } return true; }", s)
            await pg.keyboard.press("Escape"); await pg.mouse.move(960, 500, steps=5); await pg.wait_for_timeout(2000)
            print("S" if secrets else "plain", "rest visible", await vis("[data-testid=mode-list]"))
            bb = await pg.locator("[data-testid=sleepless-switch-button]").bounding_box()
            await pg.mouse.move(bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2, steps=4); await pg.wait_for_timeout(600)
            it = await pg.locator("[data-testid=mode-list-item-paralysis]").bounding_box()
            await pg.mouse.move(it["x"] + 10, it["y"] + it["height"] / 2, steps=8); await pg.wait_for_timeout(800)
            await pg.mouse.click(it["x"] + 10, it["y"] + it["height"] / 2); await pg.wait_for_timeout(1500)
            await pg.mouse.move(960, 500, steps=6); await pg.wait_for_timeout(1500)
            check(f"[hover {'S' if secrets else 'plain'}] list closes after leave", not await vis("[data-testid=mode-list]"))
            if secrets: check("[hover S] row still shown", await pg.evaluate("!!document.querySelector('[data-testid=secret-row]')"))
            await pg.close()
        await b.close()
asyncio.run(main())
