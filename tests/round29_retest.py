# Round 29 retest: every list item (11 with acid) hit-testable + clickable at 1920x800, 1366x768, 390x844; mobile grid geometry
import asyncio, json
from playwright.async_api import async_playwright
from round26_sleep import URL

HIT = """() => [...document.querySelectorAll('[data-testid^=mode-list-item-]')].map(e => {
  const r = e.getBoundingClientRect(); const pts = [[r.left+6, r.top+r.height/2],[r.left+r.width/2, r.top+r.height/2],[r.right-6, r.top+r.height/2]];
  return [e.dataset.testid.replace('mode-list-item-',''), Math.round(r.left), Math.round(r.top), Math.round(r.bottom), Math.round(r.height),
    pts.map(([x,y]) => { const t = document.elementFromPoint(x,y); return e.contains(t) ? 'self' : (t ? (t.dataset.testid || t.tagName+'.'+t.className) : null); })]; })"""
GEO = """() => { const g = s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect();
  return r.width && r.height ? {x:Math.round(r.left),y:Math.round(r.top),r:Math.round(r.right),b:Math.round(r.bottom)} : null; };
  return {list: g('[data-testid=mode-list]'), title: g('[data-testid=main-title]'), pl: g('[data-testid=playlist-panel]'), pltab: g('[data-testid=playlist-panel-toggle]'),
    sw: document.documentElement.scrollWidth, vw: innerWidth, cols: getComputedStyle(document.querySelector('.hud-modes ul')).gridTemplateColumns}; }"""

def ov(a, b): return bool(a and b and a["x"] < b["r"] and b["x"] < a["r"] and a["y"] < b["b"] and b["y"] < a["b"])

async def wake(page, w):
    x = min(200, w - 20)
    await page.mouse.move(x, 700); await page.mouse.move(x + 5, 705); await page.wait_for_timeout(150)

async def main():
    out = {}
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for (w, h, tag) in [(1920, 800, "desk"), (1366, 768, "laptop"), (390, 844, "mobile")]:
            page = await b.new_page(viewport={"width": w, "height": h})
            errs = []; page.on("pageerror", lambda e: errs.append(str(e)))
            await page.goto(URL, wait_until="domcontentloaded", timeout=60000); await page.wait_for_timeout(3500)
            try: await page.locator("[data-testid=hum-start-button]").click(timeout=4000)
            except Exception: print(tag, "no hum-start")
            await wake(page, w)
            g = await page.evaluate(GEO)
            print(tag, "LOCKED geo", g, "title_overlap", ov(g["list"], g["title"]), "pl_overlap", ov(g["list"], g["pl"] or g["pltab"]))
            await page.keyboard.type("acid", delay=80); await page.wait_for_timeout(500); await wake(page, w)
            g = await page.evaluate(GEO)
            print(tag, "UNLOCKED geo", g, "title_overlap", ov(g["list"], g["title"]), "pl_overlap", ov(g["list"], g["pl"] or g["pltab"]),
                  "gap_to_title", g["title"]["y"] - g["list"]["b"] if g["title"] else None, "hscroll", g["sw"] > g["vw"])
            hit = await page.evaluate(HIT)
            print(tag, "count", len(hit), "bad_hits", [x for x in hit if any(p != 'self' for p in x[5])], "heights", sorted(set(x[4] for x in hit)))
            print(tag, "item boxes", [(x[0], x[1], x[2], x[3]) for x in hit])
            res = []
            for x in hit[::-1]:
                mid = x[0]; await wake(page, w)
                try: await page.locator(f"[data-testid=mode-list-item-{mid}]").click(timeout=3000)
                except Exception: res.append((mid, "CLICK FAIL")); continue
                await page.wait_for_timeout(150)
                eff = await page.locator("[data-testid=effect-flash]").get_attribute("data-effect")
                act = await page.eval_on_selector_all("[data-testid^=mode-list-item-][data-active=true]", "els => els.map(e => e.dataset.testid)")
                res.append((mid, eff == mid and act == [f"mode-list-item-{mid}"]))
            print(tag, "clicks", res, "ALL_OK", all(r[1] is True for r in res))
            await wake(page, w)
            await page.screenshot(path=f"/app/tests/r29b_{tag}.jpg", quality=40, type="jpeg")
            if tag == "mobile":
                # idle fade + sleep hides afx on mobile
                await page.mouse.move(w - 10, 10); await page.wait_for_timeout(5000)
                print("mobile idle opacity", await page.evaluate("getComputedStyle(document.querySelector('[data-testid=mode-list]')).opacity"))
            print(tag, "errors", errs)
            await page.close()
        await b.close()

if __name__ == "__main__":
    asyncio.run(main())
