import asyncio, sys
sys.argv=[sys.argv[0]]
exec(open('/app/tests/m335.py').read().split("async def main")[0])
A = "(id)=>{const e=document.querySelector(`[data-testid=${id}]`);return e&&[e.getAttribute('role'),e.getAttribute('aria-label')]}"
async def run():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        for (w,h) in ((320,568),(390,844),(1024,1366),(1366,1024)):
            c,pg,errs=await page(b,w,h,(1,20))
            await tap(pg,"modal-options-link",900)
            await pg.evaluate("()=>document.querySelector('[data-testid=options-policy-links]')?.scrollIntoView({block:'end'})"); await pg.wait_for_timeout(500)
            boxes={k:await pg.evaluate(R,k) for k in ("options-legal-link","options-privacy-page-link","options-support-page-link","modal-options-panel")}
            hit=await pg.evaluate("""()=>['options-legal-link','options-privacy-page-link','options-support-page-link'].map(i=>{const r=document.querySelector(`[data-testid=${i}]`).getBoundingClientRect();const e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!(e&&e.closest(`[data-testid=${i}]`))})""")
            a11y=await pg.evaluate(A,"options-privacy-page-link")
            await pg.screenshot(path=f"/app/tests/out_m336_opts_{w}x{h}.jpg",quality=40,type="jpeg")
            await tap(pg,"options-legal-link",1200)
            lp={k:await pg.evaluate(R,k) for k in ("legal-privacy-page-link","legal-support-page-link")}
            await pg.screenshot(path=f"/app/tests/out_m336_legal_{w}x{h}.jpg",quality=40,type="jpeg")
            print(f"[{w}x{h}] options {boxes} tappable {hit} a11y {a11y}\n   legal panel links {lp} {errs[:2]}")
            await c.close()
        await b.close()
asyncio.run(run())
