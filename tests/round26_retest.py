# Round 26 retest (iteration_31): breeze x3, mobile chip wrap, sleep regression, desktop layout
import asyncio
from playwright.async_api import async_playwright
from round26_sleep import URL, wake

LAYOUT = """() => {
  const ids=['sleep-button','hum-button','acid-sounds-button','mode-button','music-play-stop-button','spotify-embed'];
  const o={sw: document.documentElement.scrollWidth, cw: innerWidth};
  ids.forEach(i=>{const e=document.querySelector(`[data-testid=${i}]`); if(e){const b=e.getBoundingClientRect(); o[i]=[Math.round(b.left),Math.round(b.right),Math.round(b.top),Math.round(b.bottom)];}});
  return o;}"""

def overlap(a, b):
    return a and b and not (a[1] <= b[0] or b[1] <= a[0] or a[3] <= b[2] or b[3] <= a[2])

async def tappable(page, tid):
    # elementFromPoint at center hits the element itself
    return await page.evaluate("""(t) => {const e=document.querySelector(`[data-testid=${t}]`); if(!e) return 'absent';
      const b=e.getBoundingClientRect(); const h=document.elementFromPoint(b.left+b.width/2, b.top+b.height/2);
      return !!h && (h===e || e.contains(h));}""", tid)

async def check_layout(page, tag, ids):
    r = await page.evaluate(LAYOUT); print(tag, r, flush=True)
    for i in ids:
        if i in r:
            inside = r[i][0] >= 0 and r[i][1] <= r["cw"] and r[i][3] <= 844
            print(f"  {i} inside={inside} tappable={await tappable(page, i)}", flush=True)
    print("  no_hscroll", r["sw"] <= r["cw"], flush=True)
    chips = [i for i in ids if i in r and i not in ('music-play-stop-button', 'spotify-embed')]
    for c in chips:
        for o in ('spotify-embed', 'music-play-stop-button'):
            if o in r and overlap(r[c], r[o]):
                print(f"  OVERLAP {c} with {o}", flush=True)
    return r

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--autoplay-policy=document-user-activation-required"])
        errs = []
        # ---------- mobile ----------
        page = await b.new_page(viewport={"width": 390, "height": 844})
        page.on("pageerror", lambda e: errs.append("PAGEERR " + str(e)))
        await page.goto(URL); await page.wait_for_timeout(2000)
        await page.locator("[data-testid=hum-start-button]").click(timeout=4000); await page.wait_for_timeout(500)
        await wake(page)
        await check_layout(page, "mobile locked", ['sleep-button', 'hum-button', 'mode-button', 'music-play-stop-button', 'spotify-embed'])
        await page.screenshot(path="/app/tests/r26b_mobile_locked.jpg", quality=40)
        await wake(page); await page.keyboard.type("acid"); await page.wait_for_timeout(600)
        await wake(page)
        await check_layout(page, "mobile unlocked", ['sleep-button', 'hum-button', 'acid-sounds-button', 'mode-button', 'music-play-stop-button', 'spotify-embed'])
        await page.screenshot(path="/app/tests/r26b_mobile_unlocked.jpg", quality=40)
        # real taps
        await wake(page)
        before = await page.locator("[data-testid=effect-flash]").get_attribute("data-effect")
        await page.locator("[data-testid=mode-button]").click(timeout=3000); await page.wait_for_timeout(300)
        print("mobile MODE tap", before, "->", await page.locator("[data-testid=effect-flash]").get_attribute("data-effect"), flush=True)
        await wake(page)
        a = page.locator("[data-testid=acid-sounds-button]")
        p0 = await a.get_attribute("aria-pressed")
        await a.click(timeout=3000); await page.wait_for_timeout(300)
        print("mobile 303 tap", p0, "->", await a.get_attribute("aria-pressed"), flush=True)
        await wake(page); await a.click(timeout=3000)
        # try opening music to see the spotify embed
        await wake(page)
        try:
            await page.locator("[data-testid=music-play-stop-button]").click(timeout=3000); await page.wait_for_timeout(1500)
            await wake(page)
            await check_layout(page, "mobile unlocked+music", ['sleep-button', 'hum-button', 'acid-sounds-button', 'mode-button', 'music-play-stop-button', 'spotify-embed'])
            await page.screenshot(path="/app/tests/r26b_mobile_music.jpg", quality=40)
        except Exception as e:
            print("music click err", str(e)[:120], flush=True)
        await page.close()
        # ---------- desktop ----------
        page = await b.new_page(viewport={"width": 1920, "height": 800})
        page.on("pageerror", lambda e: errs.append("PAGEERR " + str(e)))
        await page.add_init_script("window.__sleepFadeScale = 0.01;")
        await page.goto(URL); await page.wait_for_timeout(2000)
        await page.locator("[data-testid=hum-start-button]").click(timeout=4000); await page.wait_for_timeout(500)
        await wake(page)
        print("desktop", await page.evaluate(LAYOUT), flush=True)
        await page.screenshot(path="/app/tests/r26b_desktop.jpg", quality=40)
        # breeze x3
        for i in range(3):
            await page.evaluate("() => window.__triggerBreeze()"); await page.wait_for_timeout(700)
            c1 = await page.locator("[data-testid=warm-breeze]").count()
            await page.wait_for_timeout(14500)
            c2 = await page.locator("[data-testid=warm-breeze]").count()
            print(f"breeze {i+1}: shown={c1} after15s={c2} __breezes={await page.evaluate('() => window.__breezes')}", flush=True)
        # sleep regression
        await wake(page); await page.locator("[data-testid=sleep-button]").click(); await page.wait_for_timeout(400)
        await page.locator("[data-testid=sleep-pick-20]").click(); await page.wait_for_timeout(600)
        print("sleep label", await page.locator("[data-testid=sleep-button]").inner_text(), flush=True)
        await page.wait_for_timeout(13500)
        op = await page.evaluate("() => {const e=document.querySelector('[data-testid=sleep-fade-overlay]'); return e ? getComputedStyle(e).opacity : null}")
        print("sleep overlay opacity", op, "done", await page.evaluate("() => window.__sleepFadeDone"), flush=True)
        await page.screenshot(path="/app/tests/r26b_sleep_end.jpg", quality=40)
        await wake(page); await page.locator("[data-testid=sleep-button]").click(force=True); await page.wait_for_timeout(800)
        print("after sleep off overlay", await page.locator("[data-testid=sleep-fade-overlay]").count(),
              "label", await page.locator("[data-testid=sleep-button]").inner_text(), flush=True)
        print("ERRORS", errs, flush=True)
        await b.close()

asyncio.run(main())
