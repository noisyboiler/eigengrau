# Round 298: edge cases - secret window in overlap hour on morning side; mayday at midday then wakened; mobile fit of faded lists
import asyncio, sys
sys.path.insert(0, "/app/tests")
from playwright.async_api import async_playwright
from r298_common import open_at, state

WHICH = sys.argv[1]
FIT = """(sel)=>{const l=document.querySelector(sel);if(!l)return 'missing';const bad=[];const vw=innerWidth,vh=innerHeight;
[...l.querySelectorAll('.ml-item, .ml-faded-note, .ml-label')].forEach(e=>{const r=e.getBoundingClientRect();if(r.left<0||r.right>vw||r.top<0||r.bottom>vh)bad.push('off:'+e.textContent.trim());});
const n=l.querySelector('.ml-faded-note');if(n){const r=n.getBoundingClientRect();const o=[...document.querySelectorAll('[data-testid=sleepless-switch-button] .ml-label,[data-testid=morning-switch-button] .ml-label,[data-testid=sunrise-button] .ml-label,[data-testid=sky-arc] .sky-arc-line')].map(x=>x.getBoundingClientRect());
o.forEach((b,i)=>{if(r.left<b.right-1&&b.left<r.right-1&&r.top<b.bottom-1&&b.top<r.bottom-1)bad.push('note overlaps '+i)});}
const f=document.querySelector('[data-testid=modal-options-link]').getBoundingClientRect();const last=[...l.querySelectorAll('.ml-item')].pop()?.getBoundingClientRect();if(last&&last.bottom>f.top)bad.push('list under options');return bad}"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        if WHICH == "overlapsecret":
            pg = await open_at(b, 14, 59, 50)
            await pg.click("[data-testid=morning-switch-button]"); await pg.wait_for_timeout(1500)
            await pg.wait_for_timeout(9000)
            s = await state(pg); n = await pg.locator("[data-testid=mode-list-item-mayday]").count()
            print("15:00:05 on morning side (overlap):", s["secret"], s["flash"], "morningList", s["morningList"], "mayday count", n)
        elif WHICH == "maydaywake":
            pg = await open_at(b, 12, 59, 58)
            await pg.wait_for_timeout(6000)
            await pg.click("[data-testid=mode-list-item-mayday]", force=True); await pg.wait_for_timeout(1000)
            s = await state(pg); print("picked", s["flash"], s["morningList"], s["modeList"])
            await pg.click("[data-testid=morning-switch-button]"); await pg.wait_for_timeout(1500)
            s = await state(pg); print("after wakened tap:", s["flash"], "morningList", s["morningList"], "active", s["active"])
            await pg.screenshot(path="/app/tests/out_r298_mayday_wake.png")
        elif WHICH == "fit":
            for w, h in [(390, 844), (1440, 900), (320, 568), (844, 390)]:
                pg = await open_at(b, 12, 10, w=w, h=h)
                await pg.click("[data-testid=sleepless-switch-button]", force=True); await pg.wait_for_timeout(700)
                r1 = await pg.evaluate(FIT, "[data-testid=mode-list]")
                if w == 390: await pg.screenshot(path="/app/tests/out_r298_fit_day_390.png")
                await pg.close()
                pg = await open_at(b, 23, 10, w=w, h=h)
                await pg.click("[data-testid=sunrise-button]", force=True); await pg.wait_for_timeout(700)
                r2 = await pg.evaluate(FIT, "[data-testid=morning-list]")
                if w == 390: await pg.screenshot(path="/app/tests/out_r298_fit_night_390.png")
                print(w, h, "day sleepless peek:", r1 or "ok", "| night wakened peek:", r2 or "ok")
                await pg.close()
        await b.close()
asyncio.run(main())
