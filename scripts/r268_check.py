import asyncio
from playwright.async_api import async_playwright
BOX = "(s)=>{const e=document.querySelector(s); if(!e) return null; const r=e.getBoundingClientRect(); return [r.left,r.top,r.right,r.bottom].map(Math.round)}"
SKY = """() => { const a = document.querySelector('[data-testid=sky-arc]'); const op = (t) => +document.querySelector(`[data-testid=sky-${t}]`).style.opacity;
  return {body: a.dataset.body, x: +a.dataset.x, sun: op('sun').toFixed(2), moon: op('moon').toFixed(2)}; }"""
def hit(a, b): return a and b and a[0] < b[2] and a[2] > b[0] and a[1] < b[3] and a[3] > b[1]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(); await pg.goto("http://localhost:3000/", wait_until="networkidle"); await pg.wait_for_timeout(800)
        s = await pg.evaluate("(() => { const s = window.__sun; return {rise: s.rise, set: s.set, now: Date.now()}; })()"); await pg.close()
        day = 86400000
        rise = s["rise"] if s["rise"] < s["set"] else s["rise"] - day
        moments = {"sunrise-2m": rise - 120000, "sunrise": rise, "sunrise+2m": rise + 120000, "sunrise+10m": rise + 600000, "noon": (rise + s["set"]) / 2,
                   "sunset-10m": s["set"] - 600000, "sunset": s["set"], "sunset+10m": s["set"] + 600000, "midnight": s["set"] + (rise + day - s["set"]) / 2}
        for w, h in [(1920, 800), (390, 844), (844, 390), (568, 320)]:
            for name, t in moments.items():
                pg = await b.new_page(viewport={"width": w, "height": h})
                await pg.add_init_script(f"localStorage.setItem('eigengrau-about-seen','1'); window.__sunShift = {int(t - s['now'])};")
                await pg.goto("http://localhost:3000/", wait_until="networkidle"); await pg.wait_for_timeout(700)
                sk = await pg.evaluate(SKY)
                body = await pg.evaluate(BOX, f"[data-testid=sky-{sk['body']}]")
                hits = [n for n, sel in [("modesL", "[data-testid=sleepless-switch-button]"), ("modesR", "[data-testid=morning-switch-button]"), ("nhs", "[data-testid=nhs-mode-link]"), ("dawn", "[data-testid=dawn-countdown]"), ("hint", "[data-testid=sound-hint][data-show=true]")] if hit(body, await pg.evaluate(BOX, sel))]
                if w == 1920 or hits: print(w, h, name, sk, "body", body, "hits", hits)
                await pg.close()
        await b.close()
asyncio.run(main())
