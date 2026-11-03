# Round 27: measure respawn time after forced crash
import asyncio
from playwright.async_api import async_playwright
from round26_sleep import URL

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        page = await b.new_page(viewport={"width": 1920, "height": 1080})
        await page.add_init_script("localStorage.setItem('closed-eyes-settings', JSON.stringify({effectId:'snake'}));")
        await page.goto(URL); await page.wait_for_timeout(2500)
        await page.locator("[data-testid=hum-start-button]").click(timeout=5000)
        await page.wait_for_timeout(12000)
        fps = await page.evaluate("() => new Promise(r => {let n=0; const s=performance.now(); const f=()=>{n++; if(performance.now()-s<1000) requestAnimationFrame(f); else r(n)}; requestAnimationFrame(f)})")
        print("fps", fps)
        res = await page.evaluate("""() => new Promise(r => { const L0 = window.__snakeLength; window.__snakeCrash(); const s = performance.now();
          const iv = setInterval(() => { if (window.__snakeLength !== L0 || performance.now() - s > 15000) { clearInterval(iv); r({L0, L1: window.__snakeLength, ms: performance.now() - s}); } }, 50); })""")
        print("respawn", res)
        await b.close()

asyncio.run(main())
