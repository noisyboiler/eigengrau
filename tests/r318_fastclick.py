# Round 318: a fast mouse click (move + click within the 160ms hover intent) on a side link; the pending hover must not override the click
import asyncio, sys
sys.path.insert(0, "/app/tests")
from playwright.async_api import async_playwright
from r318_hover_sides import open_pg, st, ctr, close_all, park, now_ms
from r313_activate import sun_of, mid, toggle_ae, check, R

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); sun = await sun_of(b)
        night = mid(sun["rise"] - 4 * 3600000 - now_ms())
        # A: night + activate secrets, fast click wakened -> should land on own wakened list with mayday + morning beat
        pg = await open_pg(b, night); await toggle_ae(pg); await park(pg, 1300)
        await pg.click("[data-testid=morning-switch-button]"); await pg.wait_for_timeout(3000)
        s = await st(pg); beat = await pg.locator("[data-testid=morning-beat-item]").count()
        print("A", s, "morningBeat", beat)
        check("[A night AE] fast click wakened -> morning list has Mayday + morning beat", s["mayday"] and beat > 0, (s, beat))
        await pg._ctx.close()
        # B: night, own list open on arrival, fast click sleepless should close it (toggle as before)
        pg = await open_pg(b, night); await park(pg, 300)
        s0 = await st(pg)
        await pg.click("[data-testid=sleepless-switch-button]"); await pg.wait_for_timeout(800)
        s = await st(pg); print("B before", s0["opts"], "after", s["opts"])
        check("[B night] fast click on open sleepless closes it (no reopen by hover)", s0["opts"] and not s["opts"], (s0["opts"], s["opts"]))
        await pg._ctx.close()
        # C: day, faded sleepless fast click opens faded peek and stays
        pg = await open_pg(b, mid(sun["rise"] + 4 * 3600000 - now_ms())); await close_all(pg)
        await pg.click("[data-testid=sleepless-switch-button]"); await pg.wait_for_timeout(800)
        s = await st(pg); print("C", s["night"], s["faded"])
        check("[C day] fast click faded sleepless opens faded list", s["night"] and s["faded"] > 0, s)
        await pg._ctx.close(); await b.close()
    print(f"{sum(o for _, o in R)}/{len(R)}")
asyncio.run(main())
