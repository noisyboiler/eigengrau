import asyncio, sys
sys.argv=[sys.argv[0]]
exec(open('/app/tests/m335.py').read().split("async def main")[0])
LUM = """(ms)=>new Promise(res=>{const c=document.querySelector('canvas');const o=document.createElement('canvas');o.width=32;o.height=32;const x=o.getContext('2d',{willReadFrequently:true});
const out=[];const t0=performance.now();const f=()=>{x.drawImage(c,0,0,32,32);const d=x.getImageData(0,0,32,32).data;let s=0,q=[0,0,0,0];
for(let i=0;i<d.length;i+=4){const l=(0.2126*d[i]+0.7152*d[i+1]+0.0722*d[i+2])/255;s+=l;const px=(i/4)%32,py=Math.floor(i/4/32);q[(py>=16)*2+(px>=16)]+=l}
out.push([s/1024,...q.map(v=>v/256)]);if(performance.now()-t0<ms)requestAnimationFrame(f);else res(out)};f()})"""
async def run():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        for rm in ("no-preference","reduce"):
            c=await b.new_context(viewport={"width":390,"height":844},reduced_motion=rm,timezone_id="Europe/London")
            await c.add_init_script(init(shift_to(1,20))); pg=await c.new_page(); await pg.goto(URL); await pg.wait_for_timeout(5000)
            await ensure_night_list(pg); await tap(pg,"mode-list-item-distraction",4000)
            v=await pg.frames[1].evaluate(LUM,8000)
            jumps=[max(abs(v[i+1][k]-v[i][k]) for k in range(5)) for i in range(len(v)-1)]
            m=[s[0] for s in v]
            print(rm,"frames",len(v),"mean lum",round(sum(m)/len(m),4),"range",round(min(m),4),round(max(m),4),"biggest frame jump (any quarter)",round(max(jumps),4),"flashes(>0.1)",sum(j>0.1 for j in jumps))
            await c.close()
        await b.close()
asyncio.run(run())
