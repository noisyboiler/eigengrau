import asyncio, sys, json
from playwright.async_api import async_playwright
SEL = sys.argv[1].split(",")
async def m():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for w,h in [(1440,860),(390,844),(844,390)]:
      pg=await b.new_page(viewport={"width":w,"height":h})
      await pg.goto("http://localhost:3000/",wait_until="networkidle"); await pg.wait_for_timeout(3000)
      await pg.mouse.click(w//2,h//3); await pg.wait_for_timeout(500)
      await pg.click("[data-testid=sleepless-switch-button]"); await pg.wait_for_timeout(600)
      r=await pg.evaluate("(s)=>s.map(x=>{const e=document.querySelector(x); if(!e) return x+': none'; const r=e.getBoundingClientRect(); return x+': '+[r.left,r.top,r.right,r.bottom].map(Math.round).join(',')})", SEL)
      print(w,h); [print("  ",x) for x in r]
      await pg.close()
    await b.close()
asyncio.run(m())
