import asyncio, sys
sys.argv=[sys.argv[0]]
exec(open('/app/tests/m335.py').read().split("async def main")[0])
OV = """()=>{const g=id=>{const e=document.querySelector(`[data-testid=${id}]`);if(!e)return null;const r=e.getBoundingClientRect();return r.width?r:null};
const ov=(a,b)=>a&&b&&a.left<b.right-0.5&&b.left<a.right-0.5&&a.top<b.bottom-0.5&&b.top<a.bottom-0.5;
const ids=['eigengrau-mark','modal-options-link','charity-spotlight-line','legal-link','secret-row','night-column','wake-column','nhs-mode-link','status-stack'];
const bad=[],off=[];for(let i=0;i<ids.length;i++){const a=g(ids[i]);if(!a)continue;if(a.left<0||a.right>innerWidth+0.5||a.bottom>innerHeight+0.5)off.push(ids[i]);for(let j=i+1;j<ids.length;j++)if(ov(a,g(ids[j])))bad.push(ids[i]+' x '+ids[j])}
const b=id=>{const r=g(id);return r&&[Math.round(r.left),Math.round(r.top),Math.round(r.right),Math.round(r.bottom)]};
return {bad,off,markCentre:Math.round((g('eigengrau-mark').left+g('eigengrau-mark').right)/2-innerWidth/2),mark:b('eigengrau-mark'),opts:b('modal-options-link'),charity:b('charity-spotlight-line'),legal:b('legal-link'),row:b('secret-row')}}"""
PANEL = """()=>{const p=document.querySelector('[data-testid=modal-options-panel]').getBoundingClientRect();const l=document.querySelector('[data-testid=modal-options-link]').getBoundingClientRect();
const e=document.querySelector('[data-testid=story-book-button]');const t=[...e.querySelectorAll('div')].find(d=>d.children.length===0&&d.innerText.trim());const sc=document.querySelector('[data-testid=modal-options-scroll]');
return {panel:[Math.round(p.left),Math.round(p.top),Math.round(p.right),Math.round(p.bottom)],onScreen:p.left>=0&&p.right<=innerWidth&&p.top>=0,linkTop:Math.round(l.top),font:getComputedStyle(t).fontSize,rowH:Math.round(e.getBoundingClientRect().height),scrolls:sc.scrollHeight>sc.clientHeight+1}}"""
async def run():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        for (w,h) in ((320,568),(375,667),(390,844),(1024,1366),(1366,1024)):
            for tod in ("night",):
                c,pg,errs=await page(b,w,h,(1,20) if tod=="night" else (13,20))
                o1=await pg.evaluate(OV)
                await tap(pg,"modal-options-link",900); pan=await pg.evaluate(PANEL)
                await tap(pg,"activate-secrets-button",500); await tap(pg,"modal-options-link",1600)
                o2=await pg.evaluate(OV)
                await pg.screenshot(path=f"/app/tests/out_m349_{tod}_{w}x{h}.jpg",quality=40,type="jpeg")
                print(f"[{w}x{h} {tod}] {o1}\n   secrets row: bad {o2['bad']} off {o2['off']} row {o2['row']} | panel {pan} {errs[:2]}")
                await c.close()
        await b.close()
asyncio.run(run())
