import asyncio
from playwright.async_api import async_playwright
BOX = "(s)=>{const e=document.querySelector(s); if(!e||!e.checkVisibility({opacityProperty:true})) return null; const r=e.getBoundingClientRect(); return [r.left,r.top,r.right,r.bottom].map(Math.round)}"
def hit(a, b): return a and b and a[0] < b[2] and a[2] > b[0] and a[1] < b[3] and a[3] > b[1]
OTHERS = {"modesL": "[data-testid=sleepless-switch-button]", "modesR": "[data-testid=morning-switch-button]", "arc": "[data-testid=sky-arc]", "dawn": "[data-testid=dawn-countdown]", "nhs": "[data-testid=nhs-mode-link]",
          "sleep": ".title-stack", "pair": "[data-testid=wait-pair]", "awake": ".bottom-right", "mark": "[data-testid=eigengrau-mark]", "list": "[data-testid=mode-list]", "about": ".about-copy p"}
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w, h in [(1920, 800), (1440, 860), (390, 844), (320, 568), (360, 640), (844, 390), (667, 375), (568, 320)]:
            pg = await b.new_page(viewport={"width": w, "height": h})
            await pg.goto("http://localhost:3000/", wait_until="domcontentloaded"); await pg.wait_for_timeout(400)
            op = await pg.evaluate("(()=>{const e=document.querySelector('.about-copy p'); return e ? getComputedStyle(document.querySelector('.about-copy')).opacity : 'none'})()")
            inabout = await pg.locator("[data-testid=about-sound-hint]").count()
            await pg.wait_for_timeout(8500)
            more = await pg.locator("[data-testid=about-sound-hint] .sh-more").count()
            ab = await pg.evaluate(BOX, "[data-testid=about-sound-hint]")
            ab_hits = [n for n, s in OTHERS.items() if n != "about" and hit(ab, await pg.evaluate(BOX, s))]
            sep = await pg.get_attribute("[data-testid=sound-hint]", "data-show")
            await pg.screenshot(path=f"/app/scripts/out/r269_{w}x{h}_first.png")
            await pg.close()
            pg = await b.new_page(viewport={"width": w, "height": h})
            await pg.add_init_script("localStorage.setItem('eigengrau-about-seen','1')")
            await pg.goto("http://localhost:3000/", wait_until="networkidle"); await pg.wait_for_timeout(9000)
            hb = await pg.evaluate(BOX, "[data-testid=sound-hint]")
            h_hits = [n for n, s in OTHERS.items() if hit(hb, await pg.evaluate(BOX, s))]
            txt = (await pg.inner_text("[data-testid=sound-hint]")).replace("\n", " / ")
            await pg.screenshot(path=f"/app/scripts/out/r269_{w}x{h}_hint.png")
            await pg.click("[data-testid=wait-button]", force=True); await pg.wait_for_timeout(300)
            st = await pg.evaluate("(async()=>{await new Promise(r=>setTimeout(r,500)); return document.querySelector('[data-testid=sound-hint]').dataset.show})()")
            print(w, h, f"| about at 0.4s opacity {op}, sound line in about {inabout}, follow-up {more}, about-line clashes {ab_hits}, separate hint during about {sep} | 2nd visit hint box {hb} clashes {h_hits} | after tap/pause show={st}")
            if w == 1920: print("   text:", txt)
            await pg.close()
        await b.close()
asyncio.run(main())
