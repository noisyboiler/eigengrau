import asyncio
from playwright.async_api import async_playwright
FX = "document.querySelector('[data-testid=effect-flash]').dataset.effect"
async def m():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width": 1440, "height": 860})
        await pg.add_init_script("localStorage.setItem('eigengrau-about-seen','1')")
        await pg.goto("http://localhost:3000/", wait_until="networkidle"); await pg.wait_for_timeout(1200)
        for t in ["wait-button", "rotate-button", "mode-list-item-milkyway", "awake-button"]:
            el = f"[data-testid={t}]"; e = pg.locator(el).last
            print(t, "|", (await e.inner_text()).replace("\n", " "), "|", await e.get_attribute("title"))
        print("sleep line:", await pg.inner_text("[data-testid=sleep-length]"), "| rise:", await pg.inner_text("[data-testid=awake-timer]"), "| alarm:", await pg.inner_text("[data-testid=awake-alarm-line]"))
        await pg.click("[data-testid=sleep-length]"); await pg.wait_for_timeout(300)
        s = pg.locator("[data-testid=sleep-length-popover-slider] [role=slider]")
        await s.focus(); await pg.keyboard.press("End"); await pg.wait_for_timeout(200)
        print("slider max ->", await pg.inner_text("[data-testid=sleep-length]")); await pg.keyboard.press("Home"); await pg.wait_for_timeout(200)
        print("slider min ->", await pg.inner_text("[data-testid=sleep-length]"))
        for _ in range(5): await pg.keyboard.press("ArrowRight")
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(200)
        await pg.reload(wait_until="networkidle"); await pg.wait_for_timeout(1000)
        print("remembered:", await pg.inner_text("[data-testid=sleep-length]"))
        await pg.click("[data-testid=mode-list-item-milkyway] >> nth=-1"); await pg.wait_for_timeout(1500)
        print("sleep start:", await pg.evaluate(FX), "countdown left min:", round(await pg.evaluate("window.__sleepModeLeft") / 60000, 1))
        await pg.click("[data-testid=awake-button]"); await pg.wait_for_timeout(300)
        print("set alarm opens:", await pg.locator("[data-testid=awake-alarm-panel]").count(), "| note:", await pg.inner_text("[data-testid=awake-alarm-note]"), "| mode still:", await pg.evaluate(FX))
        await pg.fill("[data-testid=awake-alarm-input]", "07:15"); await pg.wait_for_timeout(200)
        print("alarm line:", await pg.inner_text("[data-testid=awake-alarm-line]"))
        await pg.reload(wait_until="networkidle"); await pg.wait_for_timeout(1000)
        print("alarm remembered:", await pg.inner_text("[data-testid=awake-alarm-line]"))
        await pg.evaluate("window.__alarmNow = true"); await pg.click("[data-testid=awake-button]"); await pg.fill("[data-testid=awake-alarm-input]", await pg.evaluate("(()=>{const d=new Date();return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')})()"))
        await pg.keyboard.press("Escape"); await pg.mouse.click(700, 400); await pg.wait_for_timeout(300)
        await pg.evaluate("window.__alarmNow = true; window.__alarmCheck()"); await pg.wait_for_timeout(2500)
        print("alarm fired:", await pg.evaluate(FX), "| rising:", await pg.inner_text("[data-testid=awake-timer]"), "| awake on:", await pg.get_attribute("[data-testid=awake-button]", "aria-pressed"))
        await pg.click("[data-testid=awake-button]"); await pg.click("[data-testid=awake-alarm-clear]"); await pg.wait_for_timeout(200)
        print("cleared:", await pg.inner_text("[data-testid=awake-alarm-line]"))
        await b.close()
asyncio.run(m())
