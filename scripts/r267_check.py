import asyncio
from playwright.async_api import async_playwright

SIZES = [(320, 568), (360, 640), (667, 375), (568, 320), (1920, 800), (1600, 900), (1366, 768), (1440, 860), (1280, 720), (1024, 768), (390, 844), (360, 740), (430, 932), (844, 390), (740, 360), (667, 375), (568, 320)]
BOX = """(sel) => { const e = document.querySelector(sel); if (!e || !e.checkVisibility({opacityProperty: true})) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }"""
ITEMS = {"sleep": "[data-testid=mode-list-item-milkyway].now-sleep-link", "wait": "[data-testid=wait-button]", "rotate": "[data-testid=rotate-button]", "keep": "[data-testid=keep-button]",
         "awake": "[data-testid=awake-button]", "mark": "[data-testid=eigengrau-mark]", "arc": "[data-testid=sky-arc]", "nhs": "[data-testid=nhs-mode-link]",
         "modesL": "[data-testid=sleepless-switch-button]", "modesR": "[data-testid=morning-switch-button]", "about": ".about-copy p", "links": "[data-testid=about-links]", "pace": "[data-testid=rotate-pace]", "slen": "[data-testid=sleep-length]", "rise": "[data-testid=awake-timer]", "alarm": "[data-testid=awake-alarm-line]"}


def clashes(b):
    names = [k for k in b if b[k]]
    out = []
    for i, a in enumerate(names):
        for c in names[i + 1:]:
            if {a, c} == {"about", "links"} or {a, c} == {"awake", "rise"} and False:
                continue
            x, y = b[a], b[c]
            if x[0] < y[2] - 1 and x[2] > y[0] + 1 and x[1] < y[3] - 1 and x[3] > y[1] + 1:
                out.append(f"{a}x{c}")
    return out


async def boxes(pg):
    return {k: await pg.evaluate(BOX, v) for k, v in ITEMS.items()}


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w, h in SIZES:
            pg = await b.new_page(viewport={"width": w, "height": h})
            await pg.add_init_script("localStorage.setItem('eigengrau-about-seen','1')")
            await pg.goto("http://localhost:3000/", wait_until="networkidle")
            await pg.wait_for_timeout(2000)
            if await pg.locator("[data-testid=about-text]").count(): await pg.click("[data-testid=about-text]"); await pg.wait_for_timeout(400)
            more = await pg.evaluate("document.querySelectorAll('[data-testid=more-button]').length")
            last_n = await pg.evaluate("[...document.querySelectorAll('[data-testid=mode-list] li')].pop()?.innerText")
            await pg.click("[data-testid=mode-list-item-dream]")
            await pg.wait_for_timeout(800)
            r1 = clashes(await boxes(pg))
            await pg.click("[data-testid=eigengrau-mark]")
            await pg.wait_for_timeout(3500)
            bx = await boxes(pg)
            fit = bx["links"] and bx["links"][3] <= h and bx["links"][2] <= w
            r2 = clashes(bx)
            await pg.screenshot(path=f"/app/scripts/out/r264_{w}x{h}_about.png")
            await pg.click("[data-testid=morning-switch-button]")
            await pg.wait_for_timeout(2500)
            await pg.click("[data-testid=morning-switch-button]")
            await pg.wait_for_timeout(1000)
            last_m = await pg.evaluate("[...document.querySelectorAll('[data-testid=morning-list] li')].map(l => l.innerText)")
            more_m = await pg.evaluate("document.querySelectorAll('[data-testid=more-button]').length")
            r3 = clashes(await boxes(pg))
            await pg.screenshot(path=f"/app/scripts/out/r264_{w}x{h}_morning.png")
            print(w, h, "| more:", more, more_m, "| night last:", last_n, "| morning:", last_m, "| night clashes", r1, "| about clashes", r2, "links fit", fit, "| morning clashes", r3)
            await pg.close()
        await b.close()

asyncio.run(main())
