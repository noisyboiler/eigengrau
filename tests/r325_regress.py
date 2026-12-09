# Round 325 regressions adapted to the footer row: typed acid squelch, braindance flash via row, Round 319 hover lists, options rollover
import asyncio, sys, time
sys.path.insert(0, "/app/tests")
from playwright.async_api import async_playwright
from r298_common import open_at
from r324_braindance import R, check, mid, base_for, sun_of, flash, beat, LUM_JS, analyse
from r325_secrets_row import open_secrets

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
        sun = await sun_of(b)
        # typed acid
        pg = await open_at(b, 0, 0, shift=mid(base_for(sun, "night")))
        await pg.keyboard.type("acid", delay=60); await pg.wait_for_timeout(800)
        s = await pg.evaluate("({sq: window.__squelchOn===true, rave: !!document.querySelector('[data-testid=rave-overlay]')})")
        check("[acid typed] squelch + rave", s["sq"] and s["rave"], s)
        rs = await pg.evaluate("!!document.querySelector('[data-testid=secret-row]')")
        print("[acid typed] secret row shown after typing acid:", rs)
        await pg.wait_for_timeout(9500)
        s = await pg.evaluate("({sq: window.__squelchOn===true, rave: !!document.querySelector('[data-testid=rave-overlay]')})")
        check("[acid typed] ends, squelch off", not s["sq"] and not s["rave"], s)
        check("[acid] no page errors", not pg._errs, pg._errs); await pg.close()
        # braindance flash safety via row
        pg = await open_at(b, 0, 0, shift=mid(base_for(sun, "night")))
        await pg.keyboard.press("s"); await pg.wait_for_timeout(1300)
        await pg.click("[data-testid=secret-row-braindance]"); await pg.wait_for_timeout(1500)
        await pg.mouse.move(700, 450); await pg.wait_for_timeout(3000)
        sm = await pg.evaluate(LUM_JS, 6); mean, mn, mx, ev, worst = analyse(sm)
        print("[flash] fps", len(sm) / 6, "worst/1s", worst)
        check("[flash] braindance via row <=3 swings/s", await flash(pg) == "braindance" and worst <= 3, worst)
        await pg.close()
        # hover + rollover
        pg = await open_at(b, 0, 0, shift=mid(base_for(sun, "night")))
        await open_secrets(pg)
        vis = lambda s: pg.evaluate("(s) => { const e = document.querySelector(s); if (!e || !e.getBoundingClientRect().width) return false; for (let x = e.querySelector('ul') || e; x; x = x.parentElement) { const c = getComputedStyle(x); if (c.visibility === 'hidden' || c.opacity === '0') return false; } return true; }", s)
        await pg.mouse.move(960, 500, steps=5); await pg.wait_for_timeout(2000)
        bb = await pg.locator("[data-testid=sleepless-switch-button]").bounding_box()
        await pg.mouse.move(bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2, steps=4); await pg.wait_for_timeout(600)
        check("[hover] hovering sleepless opens list", await vis("[data-testid=mode-list]"))
        it = await pg.locator("[data-testid=mode-list-item-paralysis]").bounding_box()
        await pg.mouse.move(it["x"] + 10, it["y"] + it["height"] / 2, steps=8); await pg.wait_for_timeout(1200)
        check("[hover] stays open over list", await vis("[data-testid=mode-list]"))
        await pg.mouse.click(it["x"] + 10, it["y"] + it["height"] / 2); await pg.wait_for_timeout(1500)
        check("[hover] pick paralysis", await flash(pg) == "paralysis", await flash(pg))
        await pg.mouse.move(960, 500, steps=6); await pg.wait_for_timeout(1500)
        check("[hover] list closes after leave", not await vis("[data-testid=mode-list]"))
        bb = await pg.locator("[data-testid=morning-switch-button]").bounding_box()
        await pg.mouse.move(bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2, steps=4); await pg.wait_for_timeout(700)
        check("[hover] hovering sunrise opens morning list (secrets on)", await vis("[data-testid=morning-list]"))
        await pg.mouse.move(960, 500, steps=6); await pg.wait_for_timeout(1500)
        ob = await pg.locator("[data-testid=modal-options-link]").bounding_box()
        await pg.mouse.move(ob["x"] + ob["width"] / 2, ob["y"] + ob["height"] / 2, steps=4); await pg.wait_for_timeout(800)
        m = await pg.evaluate("document.querySelector('.hud-bottom').dataset.modal")
        r = await pg.evaluate("!!document.querySelector('[data-testid=secret-row]')")
        check("[rollover] options opens on hover, row hidden", m == "open" and not r, (m, r))
        await pg.mouse.move(960, 300, steps=6); await pg.wait_for_timeout(1800)
        m = await pg.evaluate("document.querySelector('.hud-bottom').dataset.modal")
        r = await pg.evaluate("!!document.querySelector('[data-testid=secret-row]')")
        check("[rollover] closes after leaving, row back", m == "closed" and r, (m, r))
        check("[hover] no page errors", not pg._errs, pg._errs); await pg.close()
        await b.close()
    print(f"\n{sum(ok for _, ok in R)}/{len(R)} passed")
    for n, ok in R:
        if not ok: print("FAILED:", n)

asyncio.run(main())
