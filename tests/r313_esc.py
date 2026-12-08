# Round 313 regression: Esc order (options -> list -> good morning) with activate everything on at night, and by day
import asyncio, sys
sys.path.insert(0, "/app/tests")
from playwright.async_api import async_playwright
from r313_activate import sun_of, mid, base_for, open_at, toggle_ae, flash, check, R

async def st(pg):
    return await pg.evaluate("() => ({ modal: document.querySelector('.hud-bottom').dataset.modal, opts: document.querySelector('.stage').classList.contains('is-opts'), optsOpen: window.__optsOpen })")

async def run(b, sun, tod, ae):
    tag = f"[esc {tod} ae={ae}]"
    pg = await open_at(b, 0, 0, shift=mid(base_for(sun, tod)))
    if ae: await toggle_ae(pg)
    else:
        await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(500)
    s = await st(pg); print(tag, "start", s, await flash(pg))
    await pg.keyboard.press("Escape"); await pg.wait_for_timeout(600)
    s1 = await st(pg); f1 = await flash(pg); print(tag, "esc1", s1, f1)
    check(f"{tag} Esc1 closes options only", s1["modal"] == "closed" and f1 == "eigengrau", (s1, f1))
    if s1["opts"]:
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(1200)
        s2 = await st(pg); f2 = await flash(pg); print(tag, "esc2", s2, f2)
        check(f"{tag} Esc2 closes list only", not s2["opts"] and f2 == "eigengrau", (s2, f2))
    await pg.keyboard.press("Escape"); await pg.wait_for_timeout(2500)
    f3 = await flash(pg); print(tag, "esc3", f3)
    if ae or tod == "day": check(f"{tag} Esc with nothing open -> good morning", f3 == "morning", f3)
    check(f"{tag} no errors", not pg._errs, pg._errs); await pg.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        sun = await sun_of(b)
        for tod, ae in [("night", True), ("night", False), ("day", False)]:
            try: await run(b, sun, tod, ae)
            except Exception as e: check(f"[{tod} {ae}] exception", False, repr(e)[:300])
        await b.close()
    print(f"{sum(o for _, o in R)}/{len(R)}")

if __name__ == "__main__":
    asyncio.run(main())
