# Round 318 debug: quick pass (<150ms) over a side link should not open its list
import asyncio, sys, time
sys.path.insert(0, "/app/tests")
from playwright.async_api import async_playwright
from r318_hover_sides import open_pg, st, ctr, close_all, park, now_ms
from r313_activate import sun_of, mid, base_for, check, R

async def run(b, sun, tod):
    sh = mid(sun["rise"] - 4 * 3600000 - now_ms()) if tod == "night" else mid(base_for(sun, "day"))
    pg = await open_pg(b, sh)
    await pg.evaluate("""() => { window.__ev = []; for (const t of ['pointerenter','pointerleave']) document.addEventListener(t, e => { if (e.target.dataset?.testid?.includes('button')) window.__ev.push([t, e.target.dataset.testid, Math.round(performance.now())]); }, true); }""")
    await close_all(pg)
    for tid in ["sleepless-switch-button", "sunrise-button" if tod == "night" else "morning-switch-button"]:
        x, y = await ctr(pg, tid)
        t0 = time.time()
        await pg.mouse.move(x, y, steps=2); await pg.wait_for_timeout(40); await pg.mouse.move(700, 600, steps=2)
        dt = int((time.time() - t0) * 1000)
        await pg.wait_for_timeout(600); s = await st(pg)
        ev = await pg.evaluate("window.__ev.splice(0)")
        print(tod, tid, "pass ms", dt, "events", ev, "opts", s["opts"])
        check(f"[{tod}] quick pass {tid} does not open", not s["opts"], s)
        await close_all(pg)
    # also a standard hover after a long close (sanity)
    await pg._ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); sun = await sun_of(b)
        for tod in ["night", "day"]: await run(b, sun, tod)
        await b.close()
    print(f"{sum(o for _, o in R)}/{len(R)}")
asyncio.run(main())
