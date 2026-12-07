# Round 298: midday / night / overlap side states, faded peek lists, ?mode= gating
import asyncio, sys
sys.path.insert(0, "/app/tests")
from playwright.async_api import async_playwright
from r298_common import open_at, state

R = []
def check(name, ok, info=""):
    R.append((name, ok)); print(("PASS " if ok else "FAIL ") + name, info if not ok else "")

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        # ---- midday
        pg = await open_at(b, 12, 10)
        s = await state(pg); print("midday", s)
        check("midday sides", s["sides"] == {"morning": True, "night": False}, s["sides"])
        check("midday arrival good morning", "mode-list-item-morning" in s["active"] and s["morningList"] and not s["morningFaded"], s)
        check("midday sleepless faded", s["sleeplessFaded"] == "true")
        op = await pg.evaluate("getComputedStyle(document.querySelector('[data-testid=sleepless-switch-button] .ml-label')).opacity")
        check("midday sleepless label opacity low", float(op) < 0.6, op)
        await pg.click("[data-testid=sleepless-switch-button]"); await pg.wait_for_timeout(600)
        s = await state(pg)
        check("peek shows faded mode-list", s["modeList"] and s["modeFaded"] == "true", s)
        check("sleepless note", any("sleepless-faded-note:opens an hour before sunset" in n for n in s["notes"]), s["notes"])
        check("morning list hidden during peek", not s["morningList"], s)
        dis = await pg.get_attribute("[data-testid=mode-list-item-paralysis]", "aria-disabled")
        check("paralysis aria-disabled", dis == "true", dis)
        await pg.screenshot(path="/app/tests/out_r298_midday_peek.png")
        await pg.click("[data-testid=mode-list-item-paralysis]", force=True); await pg.wait_for_timeout(800)
        s = await state(pg)
        check("click faded item no change", s["flash"] == "morning" and s["modeList"] and s["modeFaded"] == "true", s)
        await pg.click("[data-testid=morning-switch-button]"); await pg.wait_for_timeout(600)
        s = await state(pg)
        check("wakened returns normal list", s["morningList"] and not s["morningFaded"] and not s["modeList"], s)
        await pg.click("[data-testid=sleepless-switch-button]"); await pg.wait_for_timeout(500)
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(500)
        s = await state(pg)
        check("esc closes faded list (midday)", not s["modeList"] and s["flash"] == "morning", s)
        # toggle again: tap sleepless twice
        await pg.click("[data-testid=sleepless-switch-button]"); await pg.wait_for_timeout(300)
        await pg.click("[data-testid=sleepless-switch-button]"); await pg.wait_for_timeout(300)
        s = await state(pg); check("second tap on sleepless closes peek", not s["modeList"], s)
        # double tap anywhere at midday should not go to eigengrau
        await pg.mouse.dblclick(720, 500); await pg.wait_for_timeout(1200)
        s = await state(pg); check("double-tap at midday stays on morning side", s["flash"] in ("morning",) or s["flash"] in ["stillwater"], s["flash"])
        check("midday no page errors", not pg._errs, pg._errs)
        await pg.close()

        # ---- night
        pg = await open_at(b, 23, 10)
        s = await state(pg); print("night", s)
        check("night sides", s["sides"] == {"morning": False, "night": True}, s["sides"])
        check("night arrival eigengrau", s["flash"] == "eigengrau" and "mode-list-item-eigengrau" in s["active"], s)
        check("night no wakened btn, sunrise btn", not s["wakenedBtn"] and s["sunriseBtn"], s)
        txt = await pg.inner_text("[data-testid=sunrise-button]")
        col = await pg.evaluate("getComputedStyle(document.querySelector('[data-testid=sunrise-button] .ml-label')).color")
        sb = await pg.locator("[data-testid=sunrise-button]").bounding_box()
        print("sunrise", txt, col, sb)
        check("sunrise label + right side", txt.strip().lower() == "sunrise" and sb["x"] > 1440 / 2, (txt, sb))
        await pg.click("[data-testid=sunrise-button]"); await pg.wait_for_timeout(600)
        s = await state(pg)
        check("sunrise shows faded morning-list", s["morningList"] and s["morningFaded"] == "true" and not s["modeList"], s)
        check("wakened note", any("wakened-faded-note:opens an hour before sunrise" in n for n in s["notes"]), s["notes"])
        await pg.screenshot(path="/app/tests/out_r298_night_peek.png")
        await pg.click("[data-testid=mode-list-item-chorus]", force=True); await pg.wait_for_timeout(800)
        s = await state(pg); check("click chorus does nothing", s["flash"] == "eigengrau" and s["morningFaded"] == "true", s)
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(500)
        s = await state(pg); check("esc closes faded morning list", not s["morningList"], s)
        # sleepless tap while peek -> normal night list
        await pg.click("[data-testid=sunrise-button]"); await pg.wait_for_timeout(300)
        await pg.click("[data-testid=sleepless-switch-button]"); await pg.wait_for_timeout(500)
        s = await state(pg); check("sleepless tap from peek shows normal night list", s["modeList"] and not s["modeFaded"] and not s["morningList"], s)
        # escape the wake (safety stop) - should not go to morning at night
        await pg.dblclick("body", position={"x": 720, "y": 450}); await pg.wait_for_timeout(1500)
        s = await state(pg); print("after dblclick night", s["flash"], s["wakenedBtn"], s["sunriseBtn"])
        check("night no page errors", not pg._errs, pg._errs)
        await pg.close()

        # ---- overlap
        for hh, mm, lab in [(15, 20, "dusk"), (7, 20, "dawn")]:
            pg = await open_at(b, hh, mm)
            s = await state(pg); print(lab, s)
            check(f"{lab} both sides", s["sides"] == {"morning": True, "night": True}, s["sides"])
            check(f"{lab} no fade, no sunrise", s["sleeplessFaded"] is None and not s["sunriseBtn"] and s["wakenedBtn"], s)
            await pg.click("[data-testid=morning-switch-button]"); await pg.wait_for_timeout(1200)
            s = await state(pg); check(f"{lab} wakened link works", s["morningList"] and not s["morningFaded"] and s["flash"] == "morning", s)
            await pg.click("[data-testid=sleepless-switch-button]"); await pg.wait_for_timeout(1200)
            s = await state(pg); check(f"{lab} sleepless link works", s["modeList"] and not s["modeFaded"] and s["flash"] == "eigengrau", s)
            await pg.close()

        # ---- ?mode=
        pg = await open_at(b, 12, 10, query="?mode=paralysis")
        s = await state(pg); check("?mode=paralysis midday -> morning", s["flash"] == "morning", s["flash"]); await pg.close()
        pg = await open_at(b, 23, 10, query="?mode=paralysis")
        s = await state(pg); check("?mode=paralysis night -> paralysis", s["flash"] == "paralysis", s["flash"]); await pg.close()
        pg = await open_at(b, 23, 10, query="?mode=chorus")
        s = await state(pg); check("?mode=chorus night -> eigengrau", s["flash"] == "eigengrau", s["flash"]); await pg.close()
        pg = await open_at(b, 12, 10, query="?mode=chorus")
        s = await state(pg); check("?mode=chorus midday -> chorus", s["flash"] == "chorus", s["flash"]); await pg.close()
        await b.close()
    print(f"\n{sum(o for _, o in R)}/{len(R)} passed")

asyncio.run(main())
