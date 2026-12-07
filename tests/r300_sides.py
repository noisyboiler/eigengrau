# Round 300: Eigengrau in both lists, never faded; arrival on Eigengrau day and night; ?mode=
import asyncio, sys
sys.path.insert(0, "/app/tests")
from playwright.async_api import async_playwright
from r298_common import open_at, state

R = []
def check(name, ok, info=""):
    R.append((name, ok)); print(("PASS " if ok else "FAIL ") + name, info if not ok else "")

async def item(pg, tid):
    return await pg.evaluate("""(t) => { const e = document.querySelector(`[data-testid=${t}]`); if (!e) return null;
      return {dis: e.getAttribute('aria-disabled'), faded: e.dataset.faded, op: getComputedStyle(e).opacity,
        ancOp: (()=>{let o=1,n=e;while(n){o*=+getComputedStyle(n).opacity;n=n.parentElement;}return o;})(),
        pe: getComputedStyle(e).pointerEvents, idx: [...e.closest('ul').querySelectorAll('button')].indexOf(e), tab: e.tabIndex}; }""", tid)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        # ---- midday
        pg = await open_at(b, 12, 10)
        s = await state(pg); print("midday", s)
        check("midday sides", s["sides"] == {"morning": True, "night": False}, s["sides"])
        check("midday arrival eigengrau", s["flash"] == "eigengrau", s["flash"])
        check("midday morning-list shown, not faded", s["morningList"] and not s["morningFaded"] and not s["modeList"], s)
        it = await item(pg, "morning-list-item-eigengrau"); print("eig item", it)
        check("eig top of wakened list, enabled, full opacity", it and it["idx"] == 0 and it["dis"] is None and float(it["ancOp"]) > 0.95, it)
        check("eig active in wakened list", "morning-list-item-eigengrau" in s["active"], s["active"])
        await pg.screenshot(path="/app/tests/out_r300_midday.png", quality=40, type="jpeg")
        await pg.click("[data-testid=mode-list-item-morning]"); await pg.wait_for_timeout(1500)
        s = await state(pg); check("pick good morning", s["flash"] == "morning" and s["morningList"], s)
        await pg.click("[data-testid=morning-list-item-eigengrau]"); await pg.wait_for_timeout(1500)
        s = await state(pg); check("back to eigengrau from wakened list", s["flash"] == "eigengrau", s)
        # dismiss about text if it came up
        if await pg.locator("[data-testid=about-text]").count():
            await pg.click("[data-testid=about-text]", force=True); await pg.wait_for_timeout(800)
        s = await state(pg); check("after eig pick, morning list still shown", s["morningList"] and not s["modeList"], s)
        # peek sleepless
        await pg.click("[data-testid=sleepless-switch-button]"); await pg.wait_for_timeout(700)
        s = await state(pg); check("midday sleepless peek faded", s["modeList"] and s["modeFaded"] == "true", s)
        ie = await item(pg, "mode-list-item-eigengrau"); idr = await item(pg, "mode-list-item-dream"); print("peek eig", ie, "dream", idr)
        check("peek eig not faded", ie and ie["dis"] is None and ie["faded"] is None and float(ie["ancOp"]) > 0.95, ie)
        check("peek dream aria-disabled", idr and idr["dis"] == "true", idr)
        await pg.screenshot(path="/app/tests/out_r300_midday_peek.png", quality=40, type="jpeg")
        await pg.click("[data-testid=mode-list-item-dream]", force=True); await pg.wait_for_timeout(1000)
        s = await state(pg); check("peek dream click no-op", s["flash"] == "eigengrau" and s["modeFaded"] == "true", s)
        # go to morning, then peek and pick eig from faded list
        await pg.click("[data-testid=morning-switch-button]"); await pg.wait_for_timeout(600)
        s = await state(pg); print("after wakened btn", s)
        if s["morningList"]:
            await pg.click("[data-testid=mode-list-item-stillwater]"); await pg.wait_for_timeout(1500)
        s = await state(pg); print("stillwater?", s["flash"])
        await pg.click("[data-testid=sleepless-switch-button]"); await pg.wait_for_timeout(700)
        await pg.click("[data-testid=mode-list-item-eigengrau]"); await pg.wait_for_timeout(1500)
        if await pg.locator("[data-testid=about-text]").count():
            await pg.click("[data-testid=about-text]", force=True); await pg.wait_for_timeout(800)
        s = await state(pg); print("after peek eig", s)
        check("peek eig click selects eigengrau", s["flash"] == "eigengrau", s)
        check("midday no page errors", not pg._errs, pg._errs)
        await pg.close()

        # ---- night
        pg = await open_at(b, 23, 10)
        s = await state(pg); print("night", s)
        check("night arrival eigengrau sleepless list", s["flash"] == "eigengrau" and s["modeList"] and not s["modeFaded"], s)
        await pg.click("[data-testid=sunrise-button]"); await pg.wait_for_timeout(700)
        s = await state(pg); check("night sunrise -> faded wakened", s["morningList"] and s["morningFaded"] == "true", s)
        ie = await item(pg, "morning-list-item-eigengrau"); ic = await item(pg, "mode-list-item-morning"); print("night peek eig", ie, ic)
        check("night peek eig not faded, top", ie and ie["dis"] is None and ie["idx"] == 0 and float(ie["ancOp"]) > 0.95, ie)
        check("night peek good morning disabled", ic and ic["dis"] == "true", ic)
        await pg.screenshot(path="/app/tests/out_r300_night_peek.png", quality=40, type="jpeg")
        await pg.click("[data-testid=mode-list-item-morning]", force=True); await pg.wait_for_timeout(1000)
        s = await state(pg); check("night peek morning click no-op", s["flash"] == "eigengrau" and s["morningFaded"] == "true", s)
        # change to dream, then sunrise peek, pick eigengrau
        await pg.click("[data-testid=sleepless-switch-button]"); await pg.wait_for_timeout(600)
        s = await state(pg); print("night after sleepless", s)
        if s["modeList"]:
            await pg.click("[data-testid=mode-list-item-dream]"); await pg.wait_for_timeout(1500)
        s = await state(pg); check("night pick dream", s["flash"] == "dream", s["flash"])
        await pg.click("[data-testid=sunrise-button]"); await pg.wait_for_timeout(700)
        await pg.click("[data-testid=morning-list-item-eigengrau]"); await pg.wait_for_timeout(1500)
        if await pg.locator("[data-testid=about-text]").count():
            await pg.click("[data-testid=about-text]", force=True); await pg.wait_for_timeout(800)
        s = await state(pg); print("night after eig from wakened", s)
        check("night eig from faded wakened list selects eigengrau", s["flash"] == "eigengrau", s)
        check("night no page errors", not pg._errs, pg._errs)
        await pg.close()

        # ---- ?mode=
        for q, hh, want in [("?mode=eigengrau", 12, "eigengrau"), ("?mode=paralysis", 12, "eigengrau"), ("?mode=morning", 12, "morning"),
                            ("?mode=eigengrau", 23, "eigengrau"), ("?mode=morning", 23, "eigengrau"), ("?mode=paralysis", 23, "paralysis")]:
            pg = await open_at(b, hh, 10, query=q)
            s = await state(pg); check(f"{q} at {hh}h -> {want}", s["flash"] == want, s["flash"]); await pg.close()
        await b.close()
    print(f"\n{sum(o for _, o in R)}/{len(R)} passed")

asyncio.run(main())
