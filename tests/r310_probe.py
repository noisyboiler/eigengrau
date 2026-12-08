import asyncio, sys, time
sys.path.insert(0, "/app/tests")
from playwright.async_api import async_playwright
from r298_common import open_at, state
from importlib import import_module

def now_ms(): return int(time.time() * 1000)
def mid(base):
    n = now_ms() + base; return (n // 3600000) * 3600000 + 20 * 60000 - now_ms()
OP = """(s)=>{const e=document.querySelector(s); if(!e) return null; const r=[]; let n=e; while(n&&n!==document.body){const o=+getComputedStyle(n).opacity; if(o<1) r.push([n.className||n.tagName, o]); n=n.parentElement;} return r;}"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
        pg = await open_at(b, 12, 10); sun = await pg.evaluate("window.__sun"); await pg.close()
        for tod in ("night", "day"):
            base = (sun["rise"] + 4 * 3600000 if tod == "day" else sun["rise"] - 3 * 3600000) - now_ms()
            pg = await open_at(b, 0, 0, shift=mid(base))
            await pg.keyboard.press("s"); await pg.wait_for_timeout(1500)
            for s in ("mode-list-item-mayday", "mode-list-item-eigengrau", "morning-list-item-eigengrau", "mode-list-item-morning", "night-beat-item", "morning-beat-item"):
                print(tod, s, await pg.evaluate(OP, f"[data-testid={s}]"))
            await pg.mouse.move(700, 450); await pg.wait_for_timeout(300)
            print(tod, "after mouse move mayday", await pg.evaluate(OP, "[data-testid=mode-list-item-mayday]"))
            await pg.hover("[data-testid=mode-list-item-mayday]"); await pg.wait_for_timeout(600)
            print(tod, "hover mayday", await pg.evaluate(OP, "[data-testid=mode-list-item-mayday]"))
            css = await pg.evaluate("(()=>{const e=document.querySelector('[data-testid=mode-list-item-mayday]'); return [e.className, getComputedStyle(e).color, getComputedStyle(e).animationName]})()")
            print(tod, "mayday css", css)
            await pg.screenshot(path=f"/app/tests/out_r310_probe_S_{tod}.jpg", quality=40, type="jpeg")
            if tod == "day":
                await pg.click("[data-testid=mode-list-item-mayday]"); await pg.wait_for_timeout(2000)
                st = await state(pg); print("day after pick mayday", st)
                vis = await pg.evaluate("[...document.querySelectorAll('[data-testid=mode-list],[data-testid=morning-list],[data-testid=side-night],[data-testid=side-wake]')].map(e=>e.dataset.testid+':'+e.children.length)")
                print("day lists present", vis)
                await pg.screenshot(path="/app/tests/out_r310_probe_day_after_mayday.jpg", quality=40, type="jpeg")
                await pg.keyboard.press("s"); await pg.wait_for_timeout(1500)
                print("day after S off", await state(pg))
                await pg.screenshot(path="/app/tests/out_r310_probe_day_after_S_off.jpg", quality=40, type="jpeg")
                await pg.click("[data-testid=morning-switch-button]"); await pg.wait_for_timeout(1500)
                st = await state(pg); print("day after wakened tap", st)
                print("mayday count", await pg.locator("[data-testid=mode-list-item-mayday]").count(), "morning beat", await pg.locator("[data-testid=morning-beat-item]").count())
                await pg.screenshot(path="/app/tests/out_r310_probe_day_after_wakened.jpg", quality=40, type="jpeg")
            await pg.close()
        await b.close()
asyncio.run(main())
