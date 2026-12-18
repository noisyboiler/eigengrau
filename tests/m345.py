import asyncio, sys
sys.argv=[sys.argv[0]]
exec(open('/app/tests/m335.py').read().split("async def main")[0])
Q = """()=>{const p=document.querySelector('[data-testid=modal-options-panel]');const r=p.getBoundingClientRect();
const items=['sleep-countdown-button','mode-list-item-milkyway','wait-button','rotate-button','keep-button','awake-button','sun-calendar-button','story-book-button','activate-secrets-button'].map(id=>{const e=document.querySelector(`[data-testid=${id}]`);if(!e)return null;const b=e.getBoundingClientRect();const t=[...e.querySelectorAll('div')].find(d=>d.children.length===0&&d.innerText.trim());return [id,Math.round(b.height),t&&getComputedStyle(t).fontSize]}).filter(Boolean);
const sc=document.querySelector('[data-testid=modal-options-scroll]');return {panel:[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)],scrolls:sc.scrollHeight>sc.clientHeight+1,items}}"""
async def run():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        for (w,h) in ((320,568),(390,844),(1024,1366),(1366,1024)):
            c,pg,errs=await page(b,w,h,(1,20))
            if not await pg.evaluate(R,"mode-list-item-distraction"): await tap(pg,"side-link-sleepless",900)
            name=await pg.evaluate(TXT,"mode-list-item-distraction")
            await tap(pg,"modal-options-link",900)
            print(f"[{w}x{h}] list name {name!r}", await pg.evaluate(Q), errs[:2])
            await pg.screenshot(path=f"/app/tests/out_m345_{w}x{h}.jpg",quality=40,type="jpeg"); await c.close()
        await b.close()
asyncio.run(run())
