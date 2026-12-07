# Fit check: top modes links, sundial, NHS link and the options panel at many sizes.
import asyncio, os
from playwright.async_api import async_playwright
SIZES=[(320,568),(360,640),(375,667),(390,844),(430,932),(568,320),(667,375),(844,390),(932,430),(768,1024),(1024,768),(1280,800),(1440,900),(1920,800)]
TOP="""(()=>{const g=s=>{const e=document.querySelector(s);if(!e||!(e.offsetParent||e instanceof SVGElement))return null;const r=e.getBoundingClientRect();return r.width?r:null};
const L=g('[data-testid=sleepless-switch-button] .ml-label'),R=g('[data-testid=morning-switch-button] .ml-label')||g('[data-testid=sunrise-button] .ml-label'),A=g('[data-testid=sky-arc] .sky-arc-line'),N=g('[data-testid=nhs-mode-link]');
const ov=(a,b)=>a&&b&&a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1;const bad=[];
if(ov(L,A))bad.push('L/arc');if(ov(R,A))bad.push('R/arc');if(ov(L,R))bad.push('L/R');if(ov(L,N))bad.push('L/nhs');if(ov(R,N))bad.push('R/nhs');
if(!L||L.left<0)bad.push('L off');if(!R||R.right>innerWidth)bad.push('R off');if(L&&L.height>22)bad.push('L wraps');if(R&&R.height>22)bad.push('R wraps');return bad})()"""
PANEL="""(()=>{const P=document.querySelector('[data-testid=modal-options-panel]').getBoundingClientRect();const L=document.querySelector('[data-testid=modal-options-link]').getBoundingClientRect();const bad=[];
if(P.left<0||P.right>innerWidth||P.top<0)bad.push('panel off');if(P.bottom>L.top)bad.push('panel/link');
const els=[...document.querySelectorAll('.modal-sheet .ns-sleep')];els.forEach(e=>{const r=document.createRange();r.selectNodeContents(e);const t=r.getBoundingClientRect();if(t.left<P.left||t.right>P.right)bad.push('over:'+e.textContent)});
const R=els.map(e=>e.getBoundingClientRect());for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++){const a=R[i],b=R[j];if(a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)bad.push(els[i].textContent+'x'+els[j].textContent)}return bad})()"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w,h in SIZES:
            pg = await b.new_page(viewport={"width":w,"height":h})
            # Round 298: SHIFT_MS moves the sky (e.g. into the dusk hour so both sides are open)
            await pg.add_init_script(f"window.__sunShift={int(os.environ.get('SHIFT_MS', 0))}")
            await pg.goto("http://localhost:3000/"); await pg.wait_for_selector("[data-testid=about-text]")
            await pg.click("[data-testid=about-text]", force=True); await pg.wait_for_timeout(2700)
            # by day (sleepless closed) the night list is not open on arrival: show it faded instead
            if not await pg.locator("[data-testid=mode-list]").count():
                await pg.click("[data-testid=sleepless-switch-button]", force=True); await pg.wait_for_timeout(400)
            await pg.click("[data-testid=mode-list] li:nth-child(3) .ml-item", force=True); await pg.mouse.move(w/2,h/2); await pg.wait_for_timeout(600)
            night = await pg.evaluate(TOP)
            await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(500)
            panel = await pg.evaluate(PANEL)
            await pg.screenshot(path=f"/app/scripts/out/fit_{w}x{h}.png")
            await pg.mouse.click(w/2, h/2); await pg.wait_for_timeout(300)
            if await pg.locator("[data-testid=morning-switch-button]").count():
                await pg.click("[data-testid=morning-switch-button]", force=True); await pg.wait_for_timeout(500)
                await pg.click("[data-testid=morning-list] .ml-item >> nth=0", force=True); await pg.mouse.move(w/2+3,h/2); await pg.wait_for_timeout(1500)
                morning = await pg.evaluate(TOP)
            else:
                await pg.click("[data-testid=sunrise-button]", force=True); await pg.wait_for_timeout(600)
                morning = await pg.evaluate(TOP)
            print(w,h,'night',night or 'ok','| panel',panel or 'ok','| morning',morning or 'ok')
            await pg.close()
        await b.close()
asyncio.run(main())
