# debug: hover at arc ends
import asyncio
from playwright.async_api import async_playwright
URL = open('/app/frontend/.env').read().split('REACT_APP_BACKEND_URL=')[1].split()[0]
H=3600000
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for (w,h,mode) in [(390,844,'default'),(1920,800,'insomnia')]:
            pg = await b.new_page(viewport={"width":w,"height":h})
            await pg.add_init_script("window.__sunShift=0; window.__skyTick=150;")
            await pg.goto(URL); await pg.wait_for_selector("[data-testid=about-text]")
            await pg.click("[data-testid=about-text]", force=True); await pg.wait_for_timeout(2700)
            await pg.add_style_tag(content=".sky-hit,.sky-body,.sky-time{transition:none!important}")
            if mode=='insomnia': await pg.click("[data-testid=mode-list] li:nth-child(3) .ml-item", force=True)
            for s in [int(18.6*H), int(2.8*H), int(18.6*H), int(2.8*H), 9*H]:
                await pg.evaluate(f"window.__sunShift={s}"); await pg.wait_for_timeout(1300)
                tb = await pg.locator('[data-testid=sky-time-target]').bounding_box()
                cx,cy=tb['x']+tb['width']/2, tb['y']+tb['height']/2
                top = await pg.evaluate(f"(()=>{{const e=document.elementFromPoint({cx},{cy});return e?(e.dataset.testid||e.className.baseVal||e.className||e.tagName):null}})()")
                await pg.mouse.move(cx,cy); await pg.wait_for_timeout(500)
                n = await pg.locator('[data-testid=sky-time]').count()
                tb2 = await pg.locator('[data-testid=sky-time-target]').bounding_box()
                print(w,mode,s/H,'target',[round(v) for v in tb.values()],'after',[round(v) for v in tb2.values()],'top=',top,'pill',n)
                await pg.mouse.move(w/2,h/2+40); await pg.wait_for_timeout(300)
            await pg.close()
        await b.close()
asyncio.run(main())
