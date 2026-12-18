import asyncio
from playwright.async_api import async_playwright
Q = """()=>{const e=document.querySelector('[data-testid=about-words]');if(!e)return null;const r=e.getBoundingClientRect();
const ov=['night-column','wake-column','modal-options-link','charity-foot','legal-link','eigengrau-mark'].filter(id=>{const o=document.querySelector(`[data-testid=${id}]`);if(!o)return false;const b=o.getBoundingClientRect();return b.width&&r.left<b.right&&b.left<r.right&&r.top<b.bottom&&b.top<r.bottom});
return {text:e.innerText,label:e.getAttribute('aria-label'),lines:Math.round(r.height/parseFloat(getComputedStyle(e).lineHeight)),box:[Math.round(r.left),Math.round(r.top),Math.round(r.right),Math.round(r.bottom)],inside:r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight,overlaps:ov}}"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for (w, h) in ((320, 568), (390, 844), (430, 932), (768, 1024), (1024, 1366), (1366, 1024)):
            c = await b.new_context(viewport={"width": w, "height": h}); pg = await c.new_page()
            await pg.goto("http://localhost:3001/"); await pg.wait_for_timeout(5000)
            print(f"[{w}x{h}]", await pg.evaluate(Q))
            await pg.screenshot(path=f"/app/tests/out_m344_{w}x{h}.jpg", quality=40, type="jpeg"); await c.close()
        await b.close()
asyncio.run(main())
