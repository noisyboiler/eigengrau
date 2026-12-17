import asyncio, sys
sys.argv=[sys.argv[0]]
exec(open('/app/tests/m335.py').read().split("async def main")[0])
async def run():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        c,pg,errs=await page(b,320,568,(1,20))
        await tap(pg,"modal-options-link",700); await tap(pg,"mode-list-item-milkyway",1500); await tap(pg,"modal-options-link",1200)
        if not await pg.evaluate(R,"sleep-countdown"): await tap(pg,"side-link-sleepless",1000)
        await pg.evaluate("()=>document.querySelector('[data-testid=sleep-countdown]')?.scrollIntoView()"); await tap(pg,"sleep-countdown",900)
        await pg.evaluate("()=>document.querySelector('[data-testid=sleep-panel-toggle]').scrollIntoView({block:'end'})"); await pg.wait_for_timeout(600)
        vis = await pg.evaluate("""()=>{const t=document.querySelector('[data-testid=sleep-panel-toggle]').getBoundingClientRect();const e=document.elementFromPoint(t.left+t.width/2,t.top+t.height/2);return [Math.round(t.top),Math.round(t.bottom),!!e.closest('[data-testid=sleep-panel-toggle]')]}""")
        print("toggle reachable after scrolling the list:",vis)
        await pg.screenshot(path="/app/tests/out_m335_sleep_scrolled_320.jpg",quality=40,type="jpeg"); await c.close(); await b.close()
asyncio.run(run())
