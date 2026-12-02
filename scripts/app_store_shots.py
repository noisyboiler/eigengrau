import asyncio, os, sys
from playwright.async_api import async_playwright
from PIL import Image

URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3000/"
OUT = "/app/frontend/public/app-store-screenshots"
DEVICES = {"iphone-6.9": (440, 956, 3), "ipad-13": (1032, 1376, 2)}
MODES = [("dawn-chorus", "chorus", True, 14000), ("eyelid-hallucinations", "eyelid", False, 16000),
         ("dreaming", "dreaming", False, 12000), ("you-made-it", "madeit", True, 9000)]
HIDE = """
.stage > *:not(.stage-canvas):not(.vignette):not(.grain):not(.fish-canvas):not(.kind-line):not(.eigengrau-mark), .stage > *:not(.kind-line):not(.eigengrau-mark) * { visibility: hidden !important; }
.stage > .eigengrau-mark, .stage > .eigengrau-mark * { visibility: visible !important; opacity: 1 !important; }
.kind-line .kind-btn, .kind-line .kind-form { display: none !important; }
.made-it-line { opacity: 1 !important; }
body > *:not(#root), [data-sonner-toaster] { display: none !important; }
* { cursor: none !important; }
.side-switch, .tingle-btn { display: none !important; }
"""


async def shoot(browser, dev, w, h, scale, slug, mid, morning, wait):
    ctx = await browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=scale)
    page = await ctx.new_page()
    await page.goto(URL, wait_until="networkidle")
    await page.wait_for_timeout(3500)
    if morning:
        await page.click("[data-testid=safety-stop-button]", force=True)
        await page.wait_for_selector("[data-testid=morning-sleep-button]", state="visible")
        await page.wait_for_timeout(2500)
    else:
        await page.mouse.click(w // 2, h // 2)
        await page.wait_for_timeout(800)
    await page.click(f"[data-testid=mode-list-item-{mid}]", force=True)
    await page.wait_for_timeout(300)
    assert await page.evaluate("document.querySelector('[data-testid=effect-flash]').dataset.effect") == mid, mid
    if mid == "chorus":
        await page.evaluate("setInterval(() => { window.__chorusVoices = 10 }, 50)")
    await page.add_style_tag(content=HIDE)
    await page.mouse.move(1, 1)
    await page.wait_for_timeout(wait)
    path = f"{OUT}/eigengrau-{slug}-{dev}.png"
    await page.screenshot(path=path, full_page=False)
    Image.open(path).convert("RGB").save(path, "PNG")
    print(path, Image.open(path).size, Image.open(path).mode)
    await ctx.close()


async def main():
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        browser = await p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required", "--use-gl=angle", "--use-angle=swiftshader"])
        for dev, (w, h, s) in DEVICES.items():
            for slug, mid, morning, wait in MODES:
                await shoot(browser, dev, w, h, s, slug, mid, morning, wait)
        await browser.close()

asyncio.run(main())
