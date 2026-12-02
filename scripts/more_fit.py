import asyncio
from playwright.async_api import async_playwright

JS = """() => { const side = document.querySelector('.side'), cs = getComputedStyle(side), s = side.getBoundingClientRect();
 const fade = 26; const out = [];
 for (const e of document.querySelectorAll('[data-testid=more-panel][data-open=true] a, [data-testid=more-panel][data-open=true] button, [data-testid=more-panel][data-open=true] .visitor-count, [data-testid=more-panel][data-open=true] input, [data-testid=more-button]')) {
  if (!e.checkVisibility()) continue; const r = e.getBoundingClientRect();
  const ok = r.top >= s.top - 1 && r.bottom <= s.bottom - fade && r.left >= 0 && r.right <= innerWidth;
  out.push(e.innerText.trim().slice(0, 16) + (ok ? ' ok' : ' CUT ' + Math.round(r.bottom) + '>' + Math.round(s.bottom - fade))); }
 const hits = [];
 const p = document.querySelector('[data-testid=more-panel]').getBoundingClientRect();
 for (const t of ['now-sleep-word', 'awake-button', 'spangle-button', 'awake-timer']) { const q = document.querySelector(`[data-testid=${t}]`)?.getBoundingClientRect(); if (q && q.left < p.right && q.right > p.left && q.top < Math.min(p.bottom, s.bottom) && q.bottom > p.top) hits.push(t); }
 const pr=document.querySelector('[data-testid=more-panel]').getBoundingClientRect(); return ['panelH:'+Math.round(pr.height)+' sideH:'+Math.round(s.height), out.filter(x=>x.includes('CUT')).length+' cut of '+out.length, out.filter(x=>x.includes('CUT')).slice(0,3), 'hits:' + hits, 'pad-bottom:' + cs.paddingBottom, 'mask:' + cs.maskImage.slice(0, 60)]; }"""


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w, h in [(1920, 800), (1440, 700), (1440, 860), (390, 844), (360, 640), (844, 390), (667, 375), (932, 430), (568, 320)]:
            for side in ["night", "morning"]:
                pg = await b.new_page(viewport={"width": w, "height": h})
                await pg.goto("http://localhost:3000/", wait_until="networkidle")
                await pg.wait_for_timeout(2500)
                if side == "morning":
                    await pg.click("[data-testid=morning-switch-button]")
                    await pg.wait_for_timeout(3500)
                if side == "night":
                    await pg.click("[data-testid=mode-list-item-dream]")
                    await pg.wait_for_timeout(800)
                mb = pg.locator("[data-testid=more-button]")
                await mb.scroll_into_view_if_needed()
                await mb.click()
                await pg.wait_for_timeout(900)
                print(w, h, side, await pg.evaluate(JS))
                await pg.screenshot(path=f"/app/scripts/out/fit_{w}x{h}_{side}.png")
                await pg.close()
        await b.close()

asyncio.run(main())
