import asyncio, sys, datetime, json
from playwright.async_api import async_playwright
URL = "http://localhost:3001/"

def shift_to(h, m):
    now = datetime.datetime.now(datetime.timezone.utc)
    return int((now.replace(hour=h, minute=m, second=0, microsecond=0) - now).total_seconds() * 1000)

def init(shift, extra=""):
    return ("(()=>{const s=%d;const D=Date;class F extends D{constructor(...a){if(a.length===0)super(D.now()+s);else super(...a)}"
            "static now(){return D.now()+s}};window.Date=F;%s"
            "try{localStorage.setItem('eigengrau-about-shown','true')}catch(e){}})()") % (shift, extra)

R = "(id)=>{const e=document.querySelector(`[data-testid=${id}]`);if(!e)return null;const r=e.getBoundingClientRect();if(!r.width)return null;return {x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height),r:Math.round(r.right),b:Math.round(r.bottom)}}"
TXT = "(id)=>document.querySelector(`[data-testid=${id}]`)?.innerText"
ENG = """()=>{const e=window.__egEngine;const n=e.layers.filter(l=>l.noise&&!l.kill).map(l=>[l.noise,+l.player.volume.toFixed(4),l.player.playing]);
return {on:e.distractionOn(),fade:e.fade,left:Math.round(e.fadeLeft()/1000),out:+e.out().toFixed(3),vol:e.vol,mix:e.mix,noises:n,mode:e.mode&&e.mode.name}}"""

async def page(b, w, h, when, extra=""):
    c = await b.new_context(viewport={"width": w, "height": h}, timezone_id="Europe/London")
    await c.add_init_script(init(shift_to(*when), extra))
    pg = await c.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:150]))
    await pg.goto(URL); await pg.wait_for_timeout(5000)
    await pg.mouse.click(5, h // 2); await pg.wait_for_timeout(300)
    return c, pg, errs

async def tap(pg, id, wait=700):
    await pg.click(f"[data-testid={id}]", force=True); await pg.wait_for_timeout(wait)

async def ensure_night_list(pg):
    if not await pg.evaluate(R, "mode-list-item-distraction"):
        await tap(pg, "side-link-sleepless", 1000)

async def main(which):
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
        if which == "flow":
            c, pg, errs = await page(b, 390, 844, (1, 20))
            await ensure_night_list(pg)
            order = await pg.evaluate("()=>[...document.querySelectorAll('[data-testid=mode-list] [data-testid^=mode-list-item-]')].map(e=>e.dataset.testid.replace('mode-list-item-',''))")
            print("night list:", order)
            await tap(pg, "mode-list-item-distraction", 6000)
            print("NHS:", await pg.evaluate(TXT, "nhs-mode-link"), "| mix link:", await pg.evaluate(R, "distraction-mix-button"))
            print("engine 6s:", await pg.evaluate(ENG))
            await tap(pg, "distraction-mix-button", 900)
            vals = {n: await pg.evaluate(TXT, f"mix-value-{n}") for n in ("rain", "cafe", "traffic", "fan")}
            print("mix values:", vals, "| fade:", await pg.evaluate(TXT, "mix-fade-status"), "| panel:", await pg.evaluate(R, "distraction-mix-panel"))
            await pg.evaluate("()=>{window.__egEngine.setMix('cafe',0);window.__egEngine.setMix('traffic',100)}"); await pg.wait_for_timeout(1500)
            print("after cafe 0, traffic 100:", await pg.evaluate(TXT, "mix-value-cafe"), await pg.evaluate(TXT, "mix-value-traffic"), await pg.evaluate(ENG))
            await pg.screenshot(path="/app/tests/out_m335_mix_390.jpg", quality=40, type="jpeg")
            await tap(pg, "mix-fade-switch", 800)
            print("fade off:", await pg.evaluate(TXT, "mix-fade-status"))
            await tap(pg, "mix-fade-switch", 800)
            print("fade on again:", await pg.evaluate(TXT, "mix-fade-status"), await pg.evaluate(ENG))
            await tap(pg, "distraction-mix-close", 800)
            # story book
            await tap(pg, "modal-options-link", 900)
            order = await pg.evaluate("()=>[...document.querySelectorAll('[data-testid=modal-options-panel] [data-testid]')].map(e=>e.dataset.testid).filter(t=>/^(awake-button|story-book-button|activate-secrets-button|sun-place)$/.test(t))")
            print("options order:", order)
            await tap(pg, "story-book-button", 900)
            print("story panel:", await pg.evaluate(TXT, "story-book-panel"))
            hrefs = await pg.evaluate("()=>['story-link-audible','story-link-nosy-crow'].map(i=>!!document.querySelector(`[data-testid=${i}]`))")
            print("story links:", hrefs, "slider:", await pg.evaluate(R, "story-volume-slider"))
            await pg.screenshot(path="/app/tests/out_m333_story_390.jpg", quality=40, type="jpeg")
            sl = await pg.evaluate(R, "story-volume-slider")
            await pg.mouse.click(sl["x"] + sl["w"] * 0.3, sl["y"] + sl["h"] / 2); await pg.wait_for_timeout(800)
            print("volume after click at 30%:", await pg.evaluate(TXT, "story-volume-value"), await pg.evaluate(ENG))
            await pg.evaluate("()=>{window.__egEngine.alarmFull=true}"); await pg.wait_for_timeout(400)
            print("alarm rising (full):", await pg.evaluate(ENG))
            await pg.evaluate("()=>{window.__egEngine.alarmFull=false}")
            await tap(pg, "story-book-close", 600)
            # sleep countdown from distraction keeps the noises; quieter wins
            await tap(pg, "modal-options-link", 700) if not await pg.evaluate(R, "mode-list-item-milkyway") else None
            await tap(pg, "mode-list-item-milkyway", 3000)
            print("under countdown:", await pg.evaluate(ENG))
            print("errors:", errs[:3]); await c.close()
        elif which == "fade":
            c, pg, errs = await page(b, 390, 844, (1, 20), "window.__distractionFadeScale=0.004;")
            await ensure_night_list(pg); await tap(pg, "mode-list-item-distraction", 1500)
            print("start:", await pg.evaluate(ENG))
            await pg.wait_for_timeout(3000); print("3.5 s (of 7.2):", await pg.evaluate(ENG))
            await pg.wait_for_timeout(5000)
            await tap(pg, "distraction-mix-button", 900)
            print("faded:", await pg.evaluate(TXT, "mix-fade-status"), await pg.evaluate(ENG))
            await tap(pg, "mix-fade-switch", 1500); print("fade off:", await pg.evaluate(TXT, "mix-fade-status"), await pg.evaluate(ENG))
            await tap(pg, "mix-fade-switch", 600); print("fade on (restart):", await pg.evaluate(TXT, "mix-fade-status"), await pg.evaluate(ENG))
            await tap(pg, "distraction-mix-close", 300)
            await pg.wait_for_timeout(8000); await ensure_night_list(pg)
            await tap(pg, "mode-list-item-distraction", 600); print("re-picked:", await pg.evaluate(ENG), errs[:2])
            await c.close()
        else:
            for (w, h) in (() if which == "sleep" else ((320, 568), (390, 844), (1024, 1366), (1366, 1024))):
                for tod in ("night", "day"):
                    c, pg, errs = await page(b, w, h, (1, 20) if tod == "night" else (13, 20))
                    await ensure_night_list(pg); await tap(pg, "mode-list-item-distraction", 2500)
                    nhs, mix = await pg.evaluate(R, "nhs-mode-link"), await pg.evaluate(R, "distraction-mix-button")
                    await pg.screenshot(path=f"/app/tests/out_m334_{tod}_{w}x{h}.jpg", quality=40, type="jpeg")
                    await tap(pg, "distraction-mix-button", 900)
                    panel = await pg.evaluate(R, "distraction-mix-panel"); sw = await pg.evaluate(R, "mix-fade-switch"); cl = await pg.evaluate(R, "distraction-mix-close")
                    await pg.screenshot(path=f"/app/tests/out_m335_{tod}_{w}x{h}.jpg", quality=40, type="jpeg")
                    await tap(pg, "distraction-mix-close", 500)
                    await tap(pg, "modal-options-link", 800); await tap(pg, "story-book-button", 900)
                    sp = await pg.evaluate(R, "story-book-panel"); sc = await pg.evaluate(R, "story-book-close")
                    await pg.screenshot(path=f"/app/tests/out_m333_{tod}_{w}x{h}.jpg", quality=40, type="jpeg")
                    await tap(pg, "story-book-close", 500)
                    print(f"[{w}x{h} {tod}] nhs {nhs} mix {mix} | mix panel {panel} switch {sw} close {cl} | story {sp} close {sc} {errs[:2]}")
                    await c.close()
            # sleep countdown panel at the edge
            for (w, h) in ((320, 568), (390, 844), (1024, 1366)):
                c, pg, errs = await page(b, w, h, (1, 20))
                await tap(pg, "modal-options-link", 700); await tap(pg, "mode-list-item-milkyway", 1500); await tap(pg, "modal-options-link", 1200)
                if not await pg.evaluate(R, "sleep-countdown"): await tap(pg, "side-link-sleepless", 1000)
                await pg.screenshot(path=f"/app/tests/out_m335_sleep0_{w}x{h}.jpg", quality=40, type="jpeg")
                await pg.evaluate("()=>document.querySelector('[data-testid=sleep-countdown]')?.scrollIntoView()")
                await tap(pg, "sleep-countdown", 900)
                boxes = {k: await pg.evaluate(R, k) for k in ("sleep-panel", "sleep-length-slider", "sleep-panel-toggle")}
                print(f"[{w}x{h}] sleep panel:", boxes, "inside:", all(v and v["x"] >= 0 and v["r"] <= w and v["b"] <= h for v in boxes.values()))
                await pg.screenshot(path=f"/app/tests/out_m335_sleep_{w}x{h}.jpg", quality=40, type="jpeg"); await c.close()
        await b.close()
asyncio.run(main(sys.argv[1] if len(sys.argv) > 1 else "flow"))
