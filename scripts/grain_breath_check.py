import asyncio, io
from playwright.async_api import async_playwright
from PIL import Image, ImageStat


async def m():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w, h in [(1920, 800), (390, 844)]:
            ctx = await b.new_context(viewport={"width": w, "height": h})
            pg = await ctx.new_page()
            await pg.add_init_script("localStorage.setItem('eigengrau-about-seen','1')")
            await pg.goto("http://localhost:3000/", wait_until="networkidle")
            await pg.wait_for_timeout(5000)
            means, sds = [], []
            for i in range(64):
                im = Image.open(io.BytesIO(await pg.screenshot(clip={"x": w * 0.55, "y": h * 0.45, "width": w * 0.4, "height": h * 0.2}))).convert("L")
                st = ImageStat.Stat(im); means.append(st.mean[0]); sds.append(st.stddev[0])
                await pg.wait_for_timeout(250)
            jumps = max(abs(a - b) for a, b in zip(means, means[1:]))
            print(w, "mean", round(min(means), 1), "-", round(max(means), 1), "| grain stddev", round(min(sds), 1), "-", round(max(sds), 1), "| biggest step in mean", round(jumps, 2))
            print("  stddev trace", [round(x) for x in sds[::4]])
            sh = await pg.evaluate("getComputedStyle(document.querySelector('.wait-word')).textShadow")
            await pg.click("[data-testid=wait-button]")
            trace = []
            for i in range(24):
                trace.append((await pg.evaluate("getComputedStyle(document.querySelector('.wait-word')).textShadow"))[:40])
                await pg.wait_for_timeout(500)
            await pg.click("[data-testid=wait-button]")
            for i in range(10):
                trace.append((await pg.evaluate("getComputedStyle(document.querySelector('.wait-word')).textShadow"))[:40])
                await pg.wait_for_timeout(500)
            print("  wait glow off:", sh[:40]); print("  on/off trace:", *trace[::2], sep="\n    ")
            await pg.screenshot(path=f"/app/scripts/out/r258_{w}.png")
            await ctx.close()
        await b.close()

asyncio.run(m())
