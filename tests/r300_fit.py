# Round 300: list vs footer layout, day and night, Eigengrau row visible in both lists
import asyncio, sys
sys.path.insert(0, "/app/tests")
from playwright.async_api import async_playwright
from r298_common import open_at

JS = """(lst) => { const n = document.querySelector(`[data-testid=${lst}]`); if (!n) return 'no list';
 const ul = n.querySelector('ul').getBoundingClientRect(); const items=[...n.querySelectorAll('ul .ml-item')];
 const vis = items.filter(e=>{const r=e.getBoundingClientRect(); return r.bottom<=ul.bottom+1 && r.top>=ul.top-1;});
 const foot = [...document.querySelectorAll('[data-testid=modal-options-link], .hud-bottom .brand, [data-testid=brand]')].map(e=>e.getBoundingClientRect()).filter(r=>r.width);
 const bad=[]; foot.forEach(f=>{ if(ul.bottom>f.top+1 && ul.left<f.right && f.left<ul.right) bad.push('ul/footer '+Math.round(ul.bottom)+'>'+Math.round(f.top)); });
 const eig = n.querySelector('[data-testid$=-eigengrau]').getBoundingClientRect();
 if (eig.left<0||eig.right>innerWidth||eig.top<0) bad.push('eig off');
 return {bad, ul:[Math.round(ul.top),Math.round(ul.bottom)], items: items.length, visible: vis.length}; }"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w, h in [(1920, 800), (390, 844), (320, 568), (844, 390)]:
            for hh, lst, btn in [(12, "morning-list", None), (12, "mode-list", "sleepless-switch-button"), (23, "mode-list", None), (23, "morning-list", "sunrise-button")]:
                pg = await open_at(b, hh, 10, w=w, h=h)
                if btn: await pg.click(f"[data-testid={btn}]", force=True)
                await pg.wait_for_timeout(1500)
                r = await pg.evaluate(JS, lst)
                print(("FAIL" if (isinstance(r, str) or r["bad"]) else "PASS"), w, h, hh, lst, r)
                await pg.screenshot(path=f"/app/tests/out_r300_fit_{w}x{h}_{hh}_{lst}.jpg", quality=40, type="jpeg")
                await pg.close()
        await b.close()
asyncio.run(main())
