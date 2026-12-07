# Round 298: crossing at sunset, hourly secret window (day + night), cycle visits only open side
import asyncio, sys
sys.path.insert(0, "/app/tests")
from playwright.async_api import async_playwright
from r298_common import open_at, state, shift_to

WHICH = sys.argv[1]
def out(name, ok, info=""): print(("PASS " if ok else "FAIL ") + name, "" if ok else info)

async def track(pg, secs):
    seq = []
    for _ in range(int(secs * 5)):
        f = await pg.evaluate("document.querySelector('[data-testid=effect-flash]')?.dataset.effect")
        if not seq or seq[-1] != f: seq.append(f)
        await pg.wait_for_timeout(200)
    return seq

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        if WHICH == "cross":
            pg = await open_at(b, 15, 52, 39)
            s = await state(pg); print(s["sides"], s["sun"])
            await pg.click("[data-testid=morning-switch-button]"); await pg.wait_for_timeout(1500)
            s = await state(pg); out("on morning side before sunset", s["flash"] == "morning", s)
            await pg.wait_for_timeout(38000)
            s = await state(pg); print(s)
            out("after sunset -> eigengrau", s["flash"] == "eigengrau", s["flash"])
            out("after sunset sunrise button", s["sunriseBtn"] and not s["wakenedBtn"], s)
            out("after sunset sides", s["sides"] == {"morning": False, "night": True}, s["sides"])
            # crossing at sunset-1h with peek open
            pg2 = await open_at(b, 14, 52, 50)
            await pg2.click("[data-testid=sleepless-switch-button]"); await pg2.wait_for_timeout(500)
            s = await state(pg2); out("peek open before night opens", s["modeFaded"] == "true", s)
            await pg2.wait_for_timeout(25000)
            s = await state(pg2); print("after night opens", s)
            out("after night opens: no faded state, still morning", s["sleeplessFaded"] is None and s["flash"] == "morning" and s["modeFaded"] is None, s)
        elif WHICH in ("secretday", "secretnight"):
            hh = 12 if WHICH == "secretday" else 23
            pg = await open_at(b, hh, 59, 52)
            lst = "morning-list" if WHICH == "secretday" else "mode-list"
            await pg.wait_for_timeout(10000)  # now about HH:00:05
            s = await state(pg)
            cls = await pg.evaluate("document.querySelector('[data-testid=mode-list-item-mayday]')?.className")
            inl = await pg.locator(f"[data-testid={lst}] [data-testid=mode-list-item-mayday]").count()
            out(f"{WHICH}: mayday shows with ml-secret in {lst}", cls and "ml-secret" in cls and inl == 1, (cls, inl, s))
            out(f"{WHICH}: __secretHour true", s["secret"] is True, s["secret"])
            await pg.screenshot(path=f"/app/tests/out_r298_{WHICH}.png")
            await pg.wait_for_timeout(27000)  # ~HH:00:32
            s = await state(pg)
            n = await pg.locator("[data-testid=mode-list-item-mayday]").count()
            out(f"{WHICH}: mayday gone after :30", n == 0 and s["secret"] is False, (n, s["secret"]))
            await pg.close()
            # pick during window
            pg = await open_at(b, hh, 59, 58)
            await pg.wait_for_timeout(6000)
            await pg.click("[data-testid=mode-list-item-mayday]", force=True); await pg.wait_for_timeout(1000)
            s = await state(pg); out(f"{WHICH}: mayday picked", s["flash"] == "mayday", s)
            await pg.wait_for_timeout(30000)
            s = await state(pg); print("after window", s)
            out(f"{WHICH}: mayday keeps playing after window", s["flash"] == "mayday", s["flash"])
            out(f"{WHICH}: no page errors", not pg._errs, pg._errs)
        elif WHICH in ("cycleday", "cyclenight"):
            hh = 12 if WHICH == "cycleday" else 23
            pg = await open_at(b, hh, 10, extra="window.__journeyMs=1200;window.__journeyFadeSecs=1;")
            await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(500)
            await pg.click("[data-testid=rotate-button]")
            seq = await track(pg, 18)
            print(WHICH, seq)
            je = await pg.get_attribute("[data-testid=journey-end]", "data-on")
            j = await pg.evaluate("window.__journey")
            print("journey-end", je, "journey", j)
            m = ["morning", "stillwater", "hypnopompia", "inertia", "chorus", "madeit"]
            if WHICH == "cycleday":
                out("cycle day only wakened", all(x in m for x in seq) and len(set(seq)) == 6, seq)
            else:
                out("cycle night only sleepless 11", not any(x in m for x in seq) and len(set(seq)) == 11, seq)
            out(f"{WHICH} ended with fade", je == "true" and j is None, (je, j))
        await b.close()

asyncio.run(main())
