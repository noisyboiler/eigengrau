# Round 325 probe: geometry of secret row vs cycle timer (landscape) and vs NHS link (dream picked)
import asyncio, sys
sys.path.insert(0, "/app/tests")
from playwright.async_api import async_playwright
from r298_common import open_at
from r324_braindance import R, check, mid, base_for, sun_of, show_list
from r325_secrets_row import open_secrets, OVERLAP_JS, ROW

GEO = """() => { const g = (s) => { const e = document.querySelector(`[data-testid=${s}]`); if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; };
  return Object.fromEntries(['secret-row-mayday','secret-row-braindance','footer-beat-item','footer-acid-item','cycle-timer','modal-options-link','eigengrau-mark','nhs-mode-link'].map(s => [s, g(s)])); }"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
        sun = await sun_of(b)
        for (w, h) in ((667, 375), (844, 390)):
            pg = await open_at(b, 0, 0, w=w, h=h, shift=mid(base_for(sun, "night")), extra="window.__journeyMs=60000;")
            await open_secrets(pg)
            await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(500)
            await pg.click("[data-testid=rotate-button]"); await pg.wait_for_timeout(500)
            await pg.keyboard.press("Escape"); await pg.wait_for_timeout(1500)
            print(w, h, await pg.evaluate(GEO))
            await pg.screenshot(path=f"/app/tests/out_r325_overlap_{w}x{h}.jpg", quality=40, type="jpeg"); await pg.close()
        for (w, h) in ((320, 568), (390, 844), (667, 375), (844, 390), (1024, 768), (1920, 800)):
            pg = await open_at(b, 0, 0, w=w, h=h, shift=mid(base_for(sun, "night")))
            await open_secrets(pg)
            await show_list(pg, "night")
            await pg.evaluate("document.querySelector('.side [data-testid=mode-list-item-dream]')?.click()"); await pg.wait_for_timeout(1500)
            await pg.mouse.click(w // 2, h // 3); await pg.wait_for_timeout(1200)
            ov = await pg.evaluate(OVERLAP_JS, ROW)
            nhs = await pg.evaluate("!!document.querySelector('[data-testid=nhs-mode-link]')")
            check(f"[nhs {w}x{h}] NHS link shown + row clear", nhs and not ov["bad"] and not ov["offscreen"], (nhs, ov))
            if w == 320: await pg.screenshot(path=f"/app/tests/out_r325_nhs_{w}x{h}.jpg", quality=40, type="jpeg")
            await pg.close()
        await b.close()
    print(f"\n{sum(ok for _, ok in R)}/{len(R)} passed")

asyncio.run(main())
