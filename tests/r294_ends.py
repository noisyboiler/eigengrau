# Round 294: arc-end hit test, touch tap pill timeout, label clicks while hovering the sundial
import asyncio
from playwright.async_api import async_playwright
URL = open('/app/frontend/.env').read().split('REACT_APP_BACKEND_URL=')[1].split()[0]
SIZES=[(1920,800),(1024,768),(390,844),(320,568),(844,390),(667,375),(568,320)]
ENDS="""(()=>{const a=document.querySelector('[data-testid=sky-arc]').getBoundingClientRect();const f=(x,y)=>{const out=[];for(const dx of [-10,0,10])for(const dy of [-10,0,10]){const e=document.elementFromPoint(x+dx,y+dy);const t=e&&(e.closest('[data-testid]')||e).dataset?.testid;if(t!=='sky-time-target')out.push(t||e?.tagName)};return [...new Set(out)]};
const sb=document.querySelector('[data-testid=sleepless-switch-button]').getBoundingClientRect(),mb=document.querySelector('[data-testid=morning-switch-button]').getBoundingClientRect();
return {L:f(a.left+1,a.bottom),R:f(a.right-1,a.bottom),sleepBtn:[sb.left,sb.top,sb.right,sb.bottom].map(Math.round),mornBtn:[mb.left,mb.top,mb.right,mb.bottom].map(Math.round)}})()"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w,h in SIZES:
            for mode in ['default','insomnia']:
                pg = await b.new_page(viewport={"width":w,"height":h})
                await pg.goto(URL); await pg.wait_for_selector("[data-testid=about-text]")
                await pg.click("[data-testid=about-text]", force=True); await pg.wait_for_timeout(2700)
                if mode=='insomnia': await pg.click("[data-testid=mode-list] li:nth-child(3) .ml-item", force=True)
                await pg.mouse.move(w/2,h/2); await pg.wait_for_timeout(800)
                # place target at each end and check elementFromPoint at its centre
                r = await pg.evaluate(ENDS)
                print(w,h,mode,'ends covered by (non-target at hit area):',r)
                await pg.close()
        # touch tap: pill shows, disappears after ~3.5s
        ctx = await b.new_context(viewport={"width":390,"height":844}, has_touch=True, is_mobile=True)
        pg = await ctx.new_page()
        await pg.add_init_script("window.__sunShift=32400000;")
        await pg.goto(URL); await pg.wait_for_selector("[data-testid=about-text]")
        await pg.tap("[data-testid=about-text]", force=True); await pg.wait_for_timeout(2700)
        await pg.tap("[data-testid=sky-time-target]")
        await pg.wait_for_timeout(400)
        print('tap pill shown', await pg.locator('[data-testid=sky-time]').count(), await pg.locator('[data-testid=sky-time]').inner_text() if await pg.locator('[data-testid=sky-time]').count() else '')
        await pg.screenshot(path='/app/tests/out294_tap.png', quality=40, type='jpeg')
        await pg.wait_for_timeout(2500); print('at 2.9s', await pg.locator('[data-testid=sky-time]').count())
        await pg.wait_for_timeout(1200); print('at 4.1s', await pg.locator('[data-testid=sky-time]').count())
        await ctx.close()
        # desktop: hover sundial then click sleepless / wakened
        pg = await b.new_page(viewport={"width":1920,"height":800})
        await pg.goto(URL); await pg.wait_for_selector("[data-testid=about-text]")
        await pg.click("[data-testid=about-text]", force=True); await pg.wait_for_timeout(2700)
        await pg.hover("[data-testid=sky-time-target]"); await pg.wait_for_timeout(300)
        print('hover pill', await pg.locator('[data-testid=sky-time]').count())
        await pg.click("[data-testid=sleepless-switch-button]", timeout=4000); await pg.wait_for_timeout(700)
        print('after sleepless click: sleepless list?', await pg.locator('[data-testid=mode-list]').count(), 'morning list', await pg.locator('[data-testid=morning-list]').count())
        await pg.hover("[data-testid=sky-time-target]"); await pg.wait_for_timeout(300)
        await pg.click("[data-testid=morning-switch-button]", timeout=4000); await pg.wait_for_timeout(700)
        print('after wakened click: morning list', await pg.locator('[data-testid=morning-list]').count())
        await pg.screenshot(path='/app/tests/out294_morning.png', quality=40, type='jpeg')
        await b.close()
asyncio.run(main())
