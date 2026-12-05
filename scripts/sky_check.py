import asyncio
from playwright.async_api import async_playwright

SHOWN = "(e) => e && e.checkVisibility({opacityProperty: true, visibilityProperty: true}) && e.getBoundingClientRect().width > 0"
CLASH = """() => { const shown = %s;
 const a = document.querySelector('[data-testid=sky-arc]'), r = a.getBoundingClientRect(), b = document.querySelector('.sky-body').getBoundingClientRect();
 const hits = [];
 for (const e of document.querySelectorAll('.side-switch button, [data-testid=nhs-mode-link], .about-copy p, .dawn-note, .ml-item, .guide-status, .sleep-panel')) {
  if (!shown(e)) continue; const q = e.getBoundingClientRect();
  for (const [n, x] of [['arc', r], ['body', b]]) if (q.left < x.right && q.right > x.left && q.top < x.bottom && q.bottom > x.top) hits.push(n + ' x ' + (e.dataset.testid || e.className)); }
 return {body: a.dataset.body, f: a.dataset.f, up: a.dataset.up, arc: [r.left, r.top, r.right, r.bottom].map(Math.round), op: getComputedStyle(a).opacity, hits,
   fx: document.querySelector('[data-testid=effect-flash]').dataset.effect, opts: !!document.querySelector('.stage.is-opts'), idle: document.querySelector('.stage').classList.contains('is-idle')}; }""" % SHOWN


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w, h in [(1920, 800), (1440, 860), (390, 844), (360, 740), (844, 390), (740, 360)]:
            for when in ["noon", "night"]:
                pg = await b.new_page(viewport={"width": w, "height": h})
                await pg.add_init_script("localStorage.setItem('eigengrau-about-seen','1'); window.__sunTick = 400; window.__skyTick = 400;")
                await pg.goto("http://localhost:3000/", wait_until="networkidle")
                await pg.wait_for_timeout(1500)
                shift = await pg.evaluate(f"(() => {{ const s = window.__sun; return Math.round(('{when}' === 'noon' ? (s.rise + s.set) / 2 : s.set + 4 * 3600000) - Date.now()); }})()")
                await pg.close()
                pg = await b.new_page(viewport={"width": w, "height": h})
                await pg.add_init_script(f"localStorage.setItem('eigengrau-about-seen','1'); window.__sunTick = 400; window.__skyTick = 400; window.__sunShift = {shift};")
                await pg.goto("http://localhost:3000/", wait_until="networkidle")
                await pg.wait_for_timeout(2500)
                print(w, h, when, "arrival", await pg.evaluate(CLASH))
                await pg.click("[data-testid=mode-list-item-dream]")
                await pg.wait_for_timeout(800)
                print(w, h, when, "insomnia+nhs", (await pg.evaluate(CLASH))["hits"])
                await pg.click("[data-testid=morning-switch-button]")
                await pg.wait_for_timeout(2500)
                await pg.mouse.move(w / 2, h / 2)
                await pg.wait_for_timeout(5000)
                r = await pg.evaluate(CLASH)
                print(w, h, when, "morning idle", r["fx"], r["body"], r["hits"], r["op"], r["idle"])
                await pg.screenshot(path=f"/app/scripts/out/sky_{w}x{h}_{when}_morning.png")
                await pg.click("[data-testid=sleepless-switch-button]")
                await pg.wait_for_timeout(2500)
                await pg.screenshot(path=f"/app/scripts/out/sky_{w}x{h}_{when}_night.png")
                await pg.close()
        # the sky takes over at the next sunrise / sunset, and manual switching holds until then
        pg = await b.new_page(viewport={"width": 1440, "height": 860})
        await pg.add_init_script("localStorage.setItem('eigengrau-about-seen','1'); window.__sunTick = 300; window.__skyTick = 300;")
        await pg.goto("http://localhost:3000/", wait_until="networkidle")
        await pg.wait_for_timeout(1500)
        fx = "document.querySelector('[data-testid=effect-flash]').dataset.effect"
        await pg.evaluate("(() => { const s = window.__sun; window.__sunShift = s.set + 3 * 3600000 - Date.now(); })()")
        await pg.wait_for_timeout(1500)
        print("night:", await pg.evaluate(fx))
        await pg.evaluate("(() => { const s = window.__sun; window.__sunShift = s.nextRise + 3600000 - Date.now() + window.__sunShift; })()")
        await pg.wait_for_timeout(1500)
        print("after sunrise:", await pg.evaluate(fx))
        await pg.click("[data-testid=sleepless-switch-button]")
        await pg.wait_for_timeout(2500)
        print("manual night in daytime, after 2.5s:", await pg.evaluate(fx))
        await pg.evaluate("window.__sunShift += 3600000")
        await pg.wait_for_timeout(1500)
        print("still day, later:", await pg.evaluate(fx))
        await pg.evaluate("(() => { const s = window.__sun; window.__sunShift += s.set - (Date.now() + window.__sunShift) + 3600000; })()")
        await pg.wait_for_timeout(1500)
        print("after sunset:", await pg.evaluate(fx), "moon veil on eigengrau:", await pg.evaluate("getComputedStyle(document.querySelector('[data-testid=moon-veil]')).opacity"))
        await pg.click("[data-testid=mode-list-item-dream]")
        await pg.wait_for_timeout(500)
        print("moon veil on insomnia:", await pg.evaluate("getComputedStyle(document.querySelector('[data-testid=moon-veil]')).opacity"), await pg.evaluate("window.__moon"))
        await b.close()

asyncio.run(main())
