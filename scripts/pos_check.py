import asyncio, sys
from playwright.async_api import async_playwright
async def m():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for s in sys.argv[1:]:
      w,h=map(int,s.split('x')); pg=await b.new_page(viewport={"width":w,"height":h})
      await pg.add_init_script("localStorage.setItem('eigengrau-about-seen','1')")
      await pg.goto("http://localhost:3000/",wait_until="networkidle"); await pg.wait_for_timeout(1200)
      o=[]
      for t in ["mode-list-item-milkyway","wait-button","rotate-button","rotate-pace","keep-button","awake-button","awake-timer","awake-alarm-line","eigengrau-mark"]:
        o.append(t[:6]+str(await pg.evaluate(f"(()=>{{const e=[...document.querySelectorAll('[data-testid={t}]')].pop();const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom].map(Math.round)}})()")))
      print(s,' '.join(o)); await pg.close()
    await b.close()
asyncio.run(m())
