import asyncio
from playwright.async_api import async_playwright
OP = "(()=>{const e=document.querySelector('[data-testid=about-copy]'); return e ? +(+getComputedStyle(e).opacity).toFixed(2) : 'gone'})()"
async def m():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w, h in [(1920, 800), (390, 844)]:
            pg = await b.new_page(viewport={"width": w, "height": h})
            await pg.goto("http://localhost:3000/", wait_until="domcontentloaded")
            tl = []
            for s in [0.5, 6, 12.5, 13.5, 14.5, 15.2, 16.5]:
                await pg.wait_for_timeout(int((s - (tl[-1][0] if tl else 0)) * 1000)); tl.append((s, await pg.evaluate(OP)))
            await pg.click("[data-testid=eigengrau-mark]")
            mk = []
            for s in [0.4, 1.5, 12.5, 14.5, 16.5]:
                await pg.wait_for_timeout(int((s - (mk[-1][0] if mk else 0)) * 1000)); mk.append((s, await pg.evaluate(OP)))
            await pg.click("[data-testid=eigengrau-mark]"); await pg.wait_for_timeout(1500); await pg.click("[data-testid=about-text]"); await pg.wait_for_timeout(300)
            print(w, h, "arrival:", tl, "\n   from mark:", mk, "\n   click closes early:", await pg.evaluate(OP))
            await pg.close()
        await b.close()
asyncio.run(m())
