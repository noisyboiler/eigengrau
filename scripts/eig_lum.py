import asyncio, sys
from playwright.async_api import async_playwright
from PIL import Image, ImageStat
async def m():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for w,h in [(1920,800),(390,844)]:
      ctx=await b.new_context(viewport={"width":w,"height":h}); pg=await ctx.new_page(); await pg.add_init_script("localStorage.setItem('eigengrau-about-seen','1')")
      await pg.goto(sys.argv[1] if len(sys.argv)>1 else "http://localhost:3000/",wait_until="networkidle"); await pg.wait_for_timeout(6000)
      await pg.screenshot(path=f"/app/scripts/out/eig_{w}.png", clip={"x":w*0.55,"y":h*0.45,"width":w*0.4,"height":h*0.2})
      st=ImageStat.Stat(Image.open(f"/app/scripts/out/eig_{w}.png").convert("L"))
      print(w,"effect",await pg.evaluate("document.querySelector('[data-testid=effect-flash]').dataset.effect"),"mean",round(st.mean[0],1),"stddev",round(st.stddev[0],1))
      await ctx.close()
    await b.close()
asyncio.run(m())
