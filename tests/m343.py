import asyncio, sys
sys.argv = [sys.argv[0]]
exec(open('/app/tests/m335.py').read().split("async def main")[0])
OV = """()=>{const g=(id)=>{const e=document.querySelector(`[data-testid=${id}]`);if(!e)return null;const r=e.getBoundingClientRect();return r.width?r:null};
const ov=(a,b)=>a&&b&&a.left<b.right-0.5&&b.left<a.right-0.5&&a.top<b.bottom-0.5&&b.top<a.bottom-0.5;
const foot=['charity-foot','charity-spotlight-line','legal-link'];const others=['eigengrau-mark','modal-options-link','secret-row','night-column','wake-column','nhs-mode-link','status-stack'];
const bad=[],off=[];for(const f of foot){const a=g(f);if(!a){off.push(f+':missing');continue}if(a.left<0||a.right>innerWidth+0.5||a.bottom>innerHeight+0.5)off.push(f);
for(const o of others)if(ov(a,g(o)))bad.push(f+' x '+o)}
const t=document.querySelector('[data-testid=charity-spotlight-line]');
return {bad,off,charity:t&&t.innerText.slice(0,40),charityLabel:t&&t.getAttribute('aria-label')?.slice(0,50),shown:t&&Math.round(t.getBoundingClientRect().width)}}"""
async def run():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for (w, h) in ((320, 568), (375, 667), (390, 844), (430, 932), (1024, 1366), (1366, 1024)):
            for tod in ("night", "day"):
                c = await b.new_context(viewport={"width": w, "height": h}, timezone_id="Europe/London", accept_downloads=True)
                await c.add_init_script(init(shift_to(*((1, 20) if tod == "night" else (13, 20))), "").replace("try{localStorage.setItem('eigengrau-about-shown','true')}catch(e){}", ""))
                pg = await c.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:120]))
                await pg.goto(URL); await pg.wait_for_timeout(4500)
                about = await pg.evaluate("()=>{const e=document.querySelector('[data-testid=about-words]');return e&&[e.innerText,e.getAttribute('aria-label')]}")
                links_under_about = await pg.evaluate("()=>!!document.querySelector('[data-testid=about-links]')")
                o1 = await pg.evaluate(OV)
                await pg.screenshot(path=f"/app/tests/out_m343_{tod}_{w}x{h}.jpg", quality=40, type="jpeg")
                await pg.mouse.click(5, h // 2); await pg.wait_for_timeout(300)
                await tap(pg, "modal-options-link", 900)
                order = await pg.evaluate("()=>[...document.querySelectorAll('[data-testid=modal-options-panel] [data-testid]')].map(e=>e.dataset.testid).filter(t=>/^(awake-button|sun-calendar-button|story-book-button|activate-secrets-button|options-legal-link)$/.test(t))")
                await tap(pg, "activate-secrets-button", 600); await tap(pg, "modal-options-link", 1600)
                o2 = await pg.evaluate(OV)
                await tap(pg, "modal-options-link", 900); await tap(pg, "sun-calendar-button", 900)
                cal = {k: await pg.evaluate(TXT, k) for k in ("sun-calendar-place", "sun-calendar-sunset", "sun-calendar-sunrise")}
                panel = await pg.evaluate(R, "sun-calendar-panel")
                ics = None
                if w == 390 and tod == "night":
                    async with pg.expect_download() as d:
                        await tap(pg, "sun-calendar-download", 800)
                    path = await (await d.value).path(); ics = open(path).read()
                    await pg.screenshot(path="/app/tests/out_m343_calendar_390.jpg", quality=40, type="jpeg")
                g = await pg.evaluate("()=>document.querySelector('[data-testid=sun-calendar-google-sunset]')?.innerText")
                await tap(pg, "sun-calendar-close", 500)
                print(f"[{w}x{h} {tod}] about {about} links-under-about {links_under_about}\n   footer {o1}\n   with secrets row {o2['bad']} {o2['off']} | options {order}\n   calendar {cal} panel {panel} google {g} {errs[:2]}")
                if ics: print("   ICS:", ics.replace("\r\n", " | ")[:600])
                await c.close()
        await b.close()
asyncio.run(run())
