# Round 288 (Round 328: the gold line is now IBM Plex Mono; Round 354: the circle-with-sun logo on the right): the calm Eigengrau share card (frontend/public/og-image.jpg, 1200x630), made from the live Eigengrau mode.
import asyncio, base64
from playwright.async_api import async_playwright

LINE = "A quiet place for nights when you can't sleep."
OUT = "/app/frontend/public/og-image.jpg"
LOGO = "/app/scripts/assets/eigengrau-logo.jpg"


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={"width": 1200, "height": 630})
        await pg.goto("http://localhost:3000/")
        await pg.wait_for_selector("[data-testid=about-text]")
        await pg.click("[data-testid=about-text]", force=True)
        await pg.add_style_tag(content=".hud, .side, .sky-arc, .about-mark, [data-testid=eigengrau-mark], .hud-bottom, .modal-link, .sound-hint, .home-hint, .side-switch, [data-testid$=switch-button], .nhs-mode-link, .your-time, .secret-row, .legal-foot, .charity-foot, .full-moon-glow { display: none !important; }")
        await pg.wait_for_timeout(3500)
        bg = base64.b64encode(await pg.screenshot(type="png")).decode()
        logo = base64.b64encode(open(LOGO, "rb").read()).decode()
        card = f"""<html><head><link href="https://fonts.googleapis.com/css2?family=Outfit:wght@200;300&family=IBM+Plex+Mono:wght@300&display=block" rel="stylesheet"></head>
<body style="margin:0;width:1200px;height:630px;background:url(data:image/png;base64,{bg}) center/cover;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;padding:0 110px;box-sizing:border-box;position:relative">
<img src="data:image/jpeg;base64,{logo}" alt="" style="position:absolute;right:-70px;top:50%;width:620px;height:620px;transform:translateY(-50%);mix-blend-mode:lighten;-webkit-mask-image:radial-gradient(ellipse 34% 26% at 50% 50%, #000 60%, transparent 100%);mask-image:radial-gradient(ellipse 34% 26% at 50% 50%, #000 60%, transparent 100%)">
<div style="position:relative;font-family:Outfit;font-weight:200;font-size:84px;letter-spacing:0.32em;color:rgba(241,239,232,0.92);text-transform:lowercase">eigengrau</div>
<div style="position:relative;margin-top:26px;font-family:'IBM Plex Mono',monospace;font-weight:300;font-size:26px;letter-spacing:0.02em;color:rgba(253,230,138,0.82)">{LINE}</div>
<div style="position:relative;margin-top:40px;font-family:Outfit;font-weight:300;font-size:22px;letter-spacing:0.3em;color:rgba(212,212,220,0.55)">EIGENGRAU.LIFE</div>
</body></html>"""
        await pg.set_content(card)
        await pg.evaluate("document.fonts.ready")
        await pg.wait_for_timeout(1500)
        await pg.screenshot(path=OUT, type="jpeg", quality=88)
        await b.close()
    print("share card:", OUT)


asyncio.run(main())
