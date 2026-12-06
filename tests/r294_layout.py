# Round 294 sundial layout + hover pill at many sizes, default mode and 3rd mode (Insomnia), day/night/arc ends
import asyncio, re
from playwright.async_api import async_playwright
URL = open('/app/frontend/.env').read().split('REACT_APP_BACKEND_URL=')[1].split()[0]
SIZES=[(1920,800),(1024,768),(390,844),(320,568),(844,390),(667,375),(568,320)]
H=3600000
SHIFTS={'day':0,'night':9*H,'nightL':int(3.05*H),'nightR':int(18.6*H),'dayR':int(18.95*H),'dayL':int(2.8*H)}
GEOM="""(()=>{const g=s=>{const e=document.querySelector(s);if(!e||!(e.offsetParent||e instanceof SVGElement))return null;const r=e.getBoundingClientRect();return r.width?r:null};
const L=g('[data-testid=sleepless-switch-button] .ml-label'),R=g('[data-testid=morning-switch-button] .ml-label'),A=g('[data-testid=sky-arc] .sky-arc-line'),N=g('[data-testid=nhs-mode-link]');
const ov=(a,b)=>a&&b&&a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1;const bad=[];
if(ov(L,A))bad.push('L/arc');if(ov(R,A))bad.push('R/arc');if(ov(N,A))bad.push('nhs/arc');
if(A&&(A.left<0||A.right>innerWidth||A.top<0))bad.push('arc off');
return {bad,arcL:A&&Math.round(A.left),arcR:A&&Math.round(innerWidth-A.right),arcT:A&&Math.round(A.top),nhs:!!N,
 nhsR:N&&[Math.round(N.left),Math.round(N.top),Math.round(N.right),Math.round(N.bottom)],
 Lr:L&&[Math.round(L.left),Math.round(L.top),Math.round(L.right),Math.round(L.bottom)],Rr:R&&[Math.round(R.left),Math.round(R.top),Math.round(R.right),Math.round(R.bottom)]}})()"""
PILL="""(()=>{const t=document.querySelector('[data-testid=sky-time]');if(!t)return null;const r=t.getBoundingClientRect();
const m=document.querySelector('[data-testid=sky-time-moon]');
const g=s=>{const e=document.querySelector(s);if(!e||!e.offsetParent)return null;const q=e.getBoundingClientRect();return q.width?q:null};
const ov=(a,b)=>a&&b&&a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1;
const N=g('[data-testid=nhs-mode-link]'),L=g('[data-testid=sleepless-switch-button] .ml-label'),R=g('[data-testid=morning-switch-button] .ml-label');
return {text:t.innerText.replace(/\\n/g,' | '),togo:document.querySelector('[data-testid=sky-time-togo]').textContent,moon:m?m.textContent:null,
 inside:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight,rect:[Math.round(r.left),Math.round(r.top),Math.round(r.right),Math.round(r.bottom)],
 overNHS:ov(r,N),overL:ov(r,L),overR:ov(r,R)}})()"""
PH=['new moon','waxing crescent','first quarter','waxing gibbous','full moon','waning gibbous','last quarter','waning crescent']
issues=[]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w,h in SIZES:
            for mode in ['default','insomnia']:
                pg = await b.new_page(viewport={"width":w,"height":h})
                await pg.add_init_script("window.__sunShift=0; window.__skyTick=150;")
                await pg.goto(URL); await pg.wait_for_selector("[data-testid=about-text]")
                await pg.click("[data-testid=about-text]", force=True); await pg.wait_for_timeout(2700)
                await pg.add_style_tag(content=".sky-hit,.sky-body,.sky-time{transition:none!important}")
                if mode=='insomnia':
                    await pg.click("[data-testid=mode-list] li:nth-child(3) .ml-item", force=True)
                await pg.mouse.move(w/2,h/2); await pg.wait_for_timeout(1500)
                for name,s in SHIFTS.items():
                    await pg.evaluate(f"window.__sunShift={s}"); await pg.wait_for_timeout(1300)
                    g = await pg.evaluate(GEOM)
                    body = await pg.get_attribute('[data-testid=sky-arc]','data-body'); x=await pg.get_attribute('[data-testid=sky-arc]','data-x')
                    # hover the target
                    tb = await pg.locator('[data-testid=sky-time-target]').bounding_box()
                    await pg.mouse.move(tb['x']+tb['width']/2, tb['y']+tb['height']/2); await pg.wait_for_timeout(500)
                    pl = await pg.evaluate(PILL)
                    await pg.mouse.move(w/2,h/2+40); await pg.wait_for_timeout(300)
                    gone = await pg.locator('[data-testid=sky-time]').count()==0
                    tag=f"{w}x{h} {mode} {name}"
                    errs=list(g['bad'])
                    if not pl: errs.append('no pill')
                    else:
                        if not pl['inside']: errs.append('pill off '+str(pl['rect']))
                        if pl['overNHS']: errs.append('pill over NHS')
                        if not re.match(r'^\d\d:\d\d', pl['text']): errs.append('no HH:MM')
                        exp='sunset in' if body=='sun' else 'sunrise in'
                        if not re.match(exp+r' (\d+h \d+m|\d+m)$', pl['togo']): errs.append('togo '+pl['togo'])
                        if body=='moon' and pl['moon'] not in PH: errs.append('moon '+str(pl['moon']))
                        if body=='sun' and pl['moon']: errs.append('moon by day')
                    if not gone: errs.append('pill stays after leave')
                    if errs: issues.append((tag,errs))
                    print(tag, body, x, 'arcL/R/T',g['arcL'],g['arcR'],g['arcT'],'nhs',g['nhsR'],'L',g['Lr'],'R',g['Rr'],'|',pl and pl['text'], pl and pl['rect'], 'ERR' if errs else 'ok', errs)
                    if name=='night': await pg.screenshot(path=f"/app/tests/out294_{w}x{h}_{mode}.png")
                await pg.close()
        print('ISSUES', issues)
        await b.close()
asyncio.run(main())
