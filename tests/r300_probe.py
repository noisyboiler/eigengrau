import asyncio, sys
sys.path.insert(0, "/app/tests")
from playwright.async_api import async_playwright
from r298_common import open_at

JS = """() => { const e = document.querySelector('[data-testid=mode-list-item-eigengrau]'); const out=[]; let n=e;
 while(n && n!==document.body){const cs=getComputedStyle(n); if(+cs.opacity<1 || cs.filter!=='none') out.push((n.dataset.testid||n.className||n.tagName)+':'+cs.opacity+':'+cs.filter); n=n.parentElement;}
 return {chain: out, stage: document.querySelector('.stage')?.className}; }"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for hh in (12, 23):
            pg = await open_at(b, hh, 10)
            if hh == 23:
                await pg.click("[data-testid=sunrise-button]"); await pg.wait_for_timeout(300)
                await pg.click("[data-testid=sleepless-switch-button]")
            else:
                await pg.click("[data-testid=sleepless-switch-button]")
            for t in (300, 1500, 4000):
                await pg.wait_for_timeout(t)
                print(hh, t, await pg.evaluate(JS))
            await pg.close()
        await b.close()
if __name__ == "__main__": asyncio.run(main())
