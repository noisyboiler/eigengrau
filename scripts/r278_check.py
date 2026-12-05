import asyncio, io
from playwright.async_api import async_playwright
from PIL import Image, ImageStat
FX = "document.querySelector('[data-testid=effect-flash]').dataset.effect"
async def opn(pg):
    if not await pg.locator("[data-testid=awake-alarm-panel]").count(): await pg.click("[data-testid=awake-button]")
async def shut(pg):
    if await pg.locator("[data-testid=awake-alarm-panel]").count(): await pg.click("[data-testid=awake-button]")
async def m():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w, h in []:
            pg = await b.new_page(viewport={"width": w, "height": h})
            await pg.add_init_script("window.__swSpeed = 3;")
            await pg.goto("http://localhost:3000/", wait_until="networkidle"); await pg.wait_for_timeout(800)
            await pg.click("[data-testid=about-text]"); await pg.wait_for_timeout(300)
            names = await pg.evaluate("[...document.querySelectorAll('[data-testid=mode-list] li')].map(l=>l.innerText.trim())")
            print(w, "list has Dreaming:", any("Dreaming" in n for n in names), "| last item:", names[-1])
            await pg.click("[data-testid=mode-list-item-sleepwalking]"); await pg.wait_for_timeout(1500)
            await pg.click("[data-testid=sleepless-switch-button]"); await pg.wait_for_timeout(600)
            st = await pg.evaluate("window.__sleepwalk"); print("  start:", st)
            # point at the target door (positions as drawn)
            tx = await pg.evaluate(f"(()=>{{const xs = {w} < 700 ? [0.46,0.67,0.88] : [0.3,0.5,0.7]; return xs[window.__sleepwalk.target]*{w}}})()")
            dh = min(h * 0.34, 300); ty = h * 0.8 - dh / 2
            await pg.mouse.move(tx, ty)
            lum = []
            for i in range(30):
                await pg.wait_for_timeout(250)
                im = Image.open(io.BytesIO(await pg.screenshot(type="jpeg", quality=40))).convert("L").resize((96, 54)); lum.append(ImageStat.Stat(im).mean[0])
                if i == 14: await pg.screenshot(path=f"/app/scripts/out/r278_sw_{w}.png")
            st2 = await pg.evaluate("window.__sleepwalk")
            await pg.wait_for_timeout(2600)
            st3 = await pg.evaluate("window.__sleepwalk")
            await pg.screenshot(path=f"/app/scripts/out/r278_sw_{w}_end.png")
            print("  after pointing:", st2, "| later:", st3, "| biggest brightness step per 0.25s:", round(max(abs(a - b) for a, b in zip(lum, lum[1:])), 2))
            await pg.close()
        pg = await b.new_page(viewport={"width": 1440, "height": 860})
        await pg.add_init_script("""const o = AudioContext.prototype.createGain; AudioContext.prototype.createGain = function(){ const g = o.call(this); if (!window.__outGain) window.__outGain = g; return g; };""")
        await pg.goto("http://localhost:3000/", wait_until="networkidle"); await pg.wait_for_timeout(800)
        await pg.mouse.click(700, 500)
        await opn(pg); await pg.fill("[data-testid=awake-alarm-input]", "06:30"); await shut(pg); await pg.wait_for_timeout(9000)
        print("alarm set: dim", await pg.evaluate("getComputedStyle(document.querySelector('[data-testid=alarm-dim]')).opacity"), "| sound", round(await pg.evaluate("window.__outGain.gain.value"), 2), "| controls visible:", await pg.locator("[data-testid=awake-alarm-line]").is_visible())
        await pg.evaluate("(()=>{const d=new Date();window.__alarmNow=true;})()")
        await opn(pg); await pg.fill("[data-testid=awake-alarm-input]", await pg.evaluate("(()=>{const d=new Date();return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')})()")); await shut(pg)
        await pg.evaluate("window.__alarmNow = true; window.__alarmCheck()"); await pg.wait_for_timeout(9000)
        print("alarm rose: dim", await pg.evaluate("getComputedStyle(document.querySelector('[data-testid=alarm-dim]')).opacity"), "| sound", round(await pg.evaluate("window.__outGain.gain.value"), 2), "| mode", await pg.evaluate(FX))
        await opn(pg); await pg.click("[data-testid=awake-alarm-clear]"); await pg.click("[data-testid=awake-button]")
        await pg.fill("[data-testid=awake-alarm-input]", "06:30"); await shut(pg); await pg.wait_for_timeout(2000)
        await opn(pg); await pg.click("[data-testid=awake-alarm-clear]"); await shut(pg); await pg.wait_for_timeout(9000)
        print("alarm cleared: dim", await pg.evaluate("getComputedStyle(document.querySelector('[data-testid=alarm-dim]')).opacity"), "| sound", round(await pg.evaluate("window.__outGain.gain.value"), 2))
        await b.close()
asyncio.run(m())
