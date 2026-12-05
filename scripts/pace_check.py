import asyncio
from playwright.async_api import async_playwright
FX = "document.querySelector('[data-testid=effect-flash]').dataset.effect"
BOX = "(s)=>{const r=document.querySelector(s).getBoundingClientRect();return [r.left,r.top,r.right,r.bottom].map(Math.round)}"
async def m():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w, h in [(1920, 800), (390, 844), (844, 390), (568, 320)]:
            pg = await b.new_page(viewport={"width": w, "height": h})
            await pg.add_init_script("localStorage.setItem('eigengrau-about-seen','1')")
            await pg.goto("http://localhost:3000/", wait_until="networkidle"); await pg.wait_for_timeout(1200)
            t0 = await pg.inner_text("[data-testid=rotate-pace]")
            await pg.click("[data-testid=rotate-pace]"); await pg.wait_for_timeout(300)
            mb = await pg.evaluate(BOX, "[data-testid=rotate-pace-menu]")
            await pg.screenshot(path=f"/app/scripts/out/pace_{w}x{h}.png")
            await pg.click("[data-testid=rotate-pace-3]"); await pg.wait_for_timeout(300)
            await pg.reload(wait_until="networkidle"); await pg.wait_for_timeout(1000)
            print(w, h, "default:", t0, "| menu box", mb, "inside", mb[0] >= 0 and mb[2] <= w and mb[1] >= 0, "| after pick 3 + reload:", await pg.inner_text("[data-testid=rotate-pace]"), "| title:", (await pg.get_attribute("[data-testid=rotate-button]", "title"))[60:80])
            await pg.evaluate("localStorage.removeItem('eigengrau-rotate-mins')")
            await pg.close()
        pg = await b.new_page(viewport={"width": 1440, "height": 860})
        await pg.add_init_script("localStorage.setItem('eigengrau-about-seen','1'); localStorage.setItem('eigengrau-rotate-mins','1')")
        await pg.goto("http://localhost:3000/", wait_until="networkidle"); await pg.wait_for_timeout(1000)
        await pg.click("[data-testid=rotate-button]"); await pg.wait_for_timeout(3000)
        await pg.click("[data-testid=rotate-pace]"); await pg.click("[data-testid=rotate-pace-5]")
        print("journey on after pace change:", await pg.get_attribute("[data-testid=rotate-button]", "aria-pressed"), await pg.evaluate(FX))
        await pg.wait_for_timeout(59000)
        print("at ~62s (old 1 min pace kept for this mode):", await pg.evaluate(FX))
        await b.close()
asyncio.run(m())
