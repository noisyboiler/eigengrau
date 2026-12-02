import asyncio
from playwright.async_api import async_playwright
async def m():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for w,h in [(1440,860),(390,844),(844,390)]:
      for side in ["night","morning"]:
        pg=await b.new_page(viewport={"width":w,"height":h})
        await pg.goto("http://localhost:3000/",wait_until="networkidle"); await pg.wait_for_timeout(2500)
        st=lambda: pg.evaluate("[document.querySelector('.stage').className.match(/is-(opts|morning)/g), document.querySelector('[data-testid=more-panel]')?.dataset.open]")
        if side=="morning":
          await pg.click("[data-testid=morning-switch-button]"); await pg.wait_for_timeout(3500)
        before=await pg.evaluate("[...document.querySelectorAll('[data-testid=neutral-foot] a, [data-testid=neutral-foot] button')].filter(e=>e.checkVisibility()).length")
        mb=pg.locator("[data-testid=more-button]"); await mb.scroll_into_view_if_needed(); await mb.click(); await pg.wait_for_timeout(400)
        await pg.locator("[data-testid=more-panel]").scroll_into_view_if_needed()
        links=await pg.evaluate("[...document.querySelectorAll('[data-testid=more-panel] a, [data-testid=more-panel] button, [data-testid=more-panel] .visitor-count')].filter(e=>e.checkVisibility()).map(e=>{const r=e.getBoundingClientRect();return e.innerText.trim().slice(0,22)+'@'+Math.round(r.x)+','+Math.round(r.y)+(r.right>innerWidth||r.x<0?' OUT':'')+(e.target?' t='+e.target:'')})")
        print(w,side,"hidden before:",before==0,"open:",await st(),links)
        await pg.screenshot(path=f"/app/scripts/out/more_{w}_{side}.png")
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(500); print("   Esc:",await st())
        await mb.click(); await pg.wait_for_timeout(300); await mb.click(); await pg.wait_for_timeout(300); print("   tap twice:",await st())
        await mb.click(); await pg.wait_for_timeout(300); await pg.mouse.click(w//2, h//2); await pg.wait_for_timeout(400); print("   outside:",await st())
        await mb.click(); await pg.wait_for_timeout(300); await pg.get_by_text("legal & privacy").click(); await pg.wait_for_timeout(700)
        print("   legal:", "rivacy" in (await pg.evaluate("document.querySelector('.legal-panel')?.innerText||''")))
        await pg.close()
    await b.close()
asyncio.run(m())
