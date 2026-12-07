# Round 300 regressions: cycle / sleep countdown / alarm exclusivity, double tap switching, day and night
import asyncio, sys
sys.path.insert(0, "/app/tests")
from playwright.async_api import async_playwright
from r298_common import open_at, state

def out(name, ok, info=""): print(("PASS " if ok else "FAIL ") + name, "" if ok else info)
FX = "document.querySelector('[data-testid=effect-flash]')?.dataset.effect"

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for hh in (12, 23):
            pg = await open_at(b, hh, 10)
            await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(500)
            await pg.click("[data-testid=rotate-button]"); await pg.wait_for_timeout(800)
            j = await pg.evaluate("window.__journey"); out(f"{hh}h cycle on", j == 0, j)
            await pg.locator("[data-testid=mode-list-item-milkyway]").last.click(force=True); await pg.wait_for_timeout(1500)
            fx = await pg.evaluate(FX); j = await pg.evaluate("window.__journey")
            out(f"{hh}h sleep countdown ends cycle", fx == "milkyway" and j is None, (fx, j))
            if not await pg.locator("[data-testid=awake-button]").count():
                await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(500)
            await pg.locator("[data-testid=awake-button]").last.click(force=True); await pg.wait_for_timeout(400)
            await pg.fill("[data-testid=awake-alarm-input]", "07:15"); await pg.wait_for_timeout(300)
            await pg.keyboard.press("Escape"); await pg.wait_for_timeout(1500)
            fx = await pg.evaluate(FX)
            out(f"{hh}h alarm ends sleep countdown", fx != "milkyway", fx)
            # start cycle with alarm set -> alarm? (report only)
            line = await pg.evaluate("document.querySelector('[data-testid=awake-alarm-line]')?.textContent")
            print(f"{hh}h alarm line:", line, "mode:", fx)
            # clear alarm
            if await pg.locator("[data-testid=awake-alarm-clear]").count() == 0:
                await pg.locator("[data-testid=awake-button]").last.click(force=True); await pg.wait_for_timeout(300)
            if await pg.locator("[data-testid=awake-alarm-clear]").count():
                await pg.click("[data-testid=awake-alarm-clear]", force=True); await pg.wait_for_timeout(300)
            out(f"{hh}h no page errors", not pg._errs, pg._errs)
            await pg.close()

        # double tap
        pg = await open_at(b, 12, 10)
        await pg.mouse.dblclick(960, 500); await pg.wait_for_timeout(2500)
        a = await pg.evaluate(FX)
        await pg.mouse.dblclick(960, 500); await pg.wait_for_timeout(2500)
        c = await pg.evaluate(FX); s = await state(pg)
        print("midday dbl:", a, c, s["morningList"], s["modeList"])
        out("midday dbl-tap eig -> morning", a == "morning", a)
        out("midday dbl-tap morning -> eig (wakened list)", c == "eigengrau" and s["morningList"], (c, s))
        out("midday dbl no errors", not pg._errs, pg._errs); await pg.close()
        pg = await open_at(b, 23, 10)
        await pg.mouse.dblclick(960, 500); await pg.wait_for_timeout(2500)
        a = await pg.evaluate(FX); st = await pg.evaluate("document.querySelector('.stage').className")
        print("night dbl:", a, st)
        out("night dbl-tap stays eigengrau (no morning)", a == "eigengrau", a)
        await pg.mouse.dblclick(960, 500); await pg.wait_for_timeout(2500)
        a = await pg.evaluate(FX); st = await pg.evaluate("document.querySelector('.stage').className")
        print("night dbl2:", a, st)
        out("night dbl no errors", not pg._errs, pg._errs); await pg.close()
        await b.close()
asyncio.run(main())
