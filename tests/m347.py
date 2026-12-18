import asyncio, sys, datetime, math
sys.argv=[sys.argv[0]]
exec(open('/app/tests/m335.py').read().split("async def main")[0])
SYN=29.530588853; NEW=datetime.datetime(2000,1,6,18,14,tzinfo=datetime.timezone.utc)
now=datetime.datetime.now(datetime.timezone.utc)
age=((now-NEW).total_seconds()/86400)%SYN
full=now+datetime.timedelta(days=((SYN/2 if age<SYN/2 else SYN*1.5)-age))
fday=full.replace(hour=1,minute=20,second=0,microsecond=0)
def at(dt): return int((dt-now).total_seconds()*1000)
OV="""()=>{const g=id=>{const e=document.querySelector(`[data-testid=${id}]`);if(!e)return null;const r=e.getBoundingClientRect();return r.width?r:null};
const n=g('full-moon-note');if(!n)return null;const ov=(a,b)=>a&&b&&a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom;
return {note:[Math.round(n.left),Math.round(n.top),Math.round(n.right),Math.round(n.bottom)],overlaps:['side-link-sleepless','sunrise-button','night-column','wake-column','sky-time-target','about-copy','status-stack'].filter(i=>ov(n,g(i)))}}"""
OP="()=>{const e=document.querySelector('[data-testid=full-moon-glow]');return e?+(+getComputedStyle(e).opacity).toFixed(3):null}"
async def pg_at(b,w,h,ms,rm="no-preference"):
    c=await b.new_context(viewport={"width":w,"height":h},timezone_id="Europe/London",reduced_motion=rm,accept_downloads=True)
    await c.add_init_script(init(ms,"")); p=await c.new_page(); errs=[]; p.on("pageerror",lambda e:errs.append(str(e)[:120]))
    await p.goto(URL); await p.wait_for_timeout(4000); return c,p,errs
async def run():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        print("full moon at", full.isoformat(), "test night", fday.isoformat())
        for (w,h) in ((320,568),(390,844),(1024,1366)):
            c,pg,errs=await pg_at(b,w,h,at(fday))
            o1=await pg.evaluate(OP); await pg.wait_for_timeout(6000); o2=await pg.evaluate(OP)
            ov=await pg.evaluate(OV); about=await pg.evaluate("()=>{const e=document.querySelector('[data-testid=about-words]');return e&&[e.innerText,e.getAttribute('aria-label')]}")
            await pg.screenshot(path=f"/app/tests/out_m347_full_{w}x{h}.jpg",quality=40,type="jpeg")
            print(f"[{w}x{h} full-moon night] glow opacity 4s {o1} 10s {o2} note {ov} about {about} {errs[:2]}")
            if w==390:
                vals=[]
                for i in range(7): await pg.wait_for_timeout(2000); vals.append(await pg.evaluate(OP))
                print("   breathing 12-24 s:", vals)
                await pg.mouse.click(5,h//2); await pg.wait_for_timeout(300)
                await tap(pg,"modal-options-link",800); await tap(pg,"sun-calendar-button",900)
                ev=await pg.evaluate("()=>[...document.querySelectorAll('[data-testid=sun-calendar-panel] [data-testid^=sun-calendar-]')].map(e=>e.dataset.testid+': '+e.innerText.replace(/\\n/g,' ')).slice(0,12)")
                print("   calendar:",ev)
                async with pg.expect_download() as d: await tap(pg,"sun-calendar-download",800)
                ics=open(await (await d.value).path()).read(); print("   ics events:",[l for l in ics.splitlines() if l.startswith("SUMMARY") or l.startswith("DTSTART") or l.startswith("LOCATION")])
                await pg.screenshot(path="/app/tests/out_m347_calendar_390.jpg",quality=40,type="jpeg")
            await c.close()
        for label,ms,rm in (("full-moon day (sunrise side)",at(fday.replace(hour=13)),"no-preference"),("non-full night",at(fday+datetime.timedelta(days=8)),"no-preference"),("full-moon night reduced motion",at(fday),"reduce")):
            c,pg,errs=await pg_at(b,390,844,ms,rm); await pg.wait_for_timeout(9000)
            vals=[await pg.evaluate(OP)]
            if rm=="reduce":
                for i in range(4): await pg.wait_for_timeout(3000); vals.append(await pg.evaluate(OP))
            print(f"[{label}] glow:",vals,errs[:2]); await c.close()
        # mix panel with 6 noises at 320
        c,pg,errs=await pg_at(b,320,568,at(now.replace(hour=1,minute=20)))
        await pg.mouse.click(5,284); await pg.wait_for_timeout(300)
        if not await pg.evaluate(R,"mode-list-item-distraction"): await tap(pg,"side-link-sleepless",900)
        await pg.evaluate("()=>document.querySelector('[data-testid=mode-list-item-distraction]').scrollIntoView()")
        await tap(pg,"mode-list-item-distraction",5000)
        eng=await pg.evaluate("()=>window.__egEngine.layers.filter(l=>l.noise&&!l.kill).map(l=>[l.noise,+l.player.volume.toFixed(4)])")
        await pg.evaluate("()=>document.querySelector('[data-testid=distraction-mix-button]').scrollIntoView()")
        await tap(pg,"distraction-mix-button",900)
        sl={n:await pg.evaluate(R,f"mix-slider-{n}") for n in ("waves","fire")}; cl=await pg.evaluate(R,"distraction-mix-close")
        await pg.evaluate("()=>window.__egEngine.setMix('fire',0)"); await pg.wait_for_timeout(600)
        print("[320 mix] noises",eng,"| waves/fire sliders",sl,"close",cl,"| fire at 0:",await pg.evaluate(TXT,"mix-value-fire"),errs[:2])
        await pg.screenshot(path="/app/tests/out_m347_mix_320.jpg",quality=40,type="jpeg"); await c.close()
        await b.close()
asyncio.run(run())
