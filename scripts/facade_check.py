import asyncio
from playwright.async_api import async_playwright
from PIL import Image

CHECK = r"""() => {
 const shown = (e) => e.checkVisibility({opacityProperty: true, visibilityProperty: true}) && e.getBoundingClientRect().width > 0;
 const o = {};
 o.neutral = [...document.querySelectorAll('[data-testid=neutral-foot] a, [data-testid=neutral-foot] button')].filter(shown).map(e=>e.innerText.trim().slice(0,20));
 o.text = [...document.querySelectorAll('button, a')].filter(shown).map(e => (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 18));
 const sw = [...document.querySelectorAll('[data-testid=fullscreen-top-button], .side-switch .safety-stop, .centre-links button, [data-testid=now-sleep-word], [data-testid=awake-button], [data-testid=eigengrau-mark], [data-testid=wait-button], [data-testid=keep-button]')];
 o.cur = sw.map(b => b.dataset.testid + (b.classList.contains('is-current') ? '*' : ''));
 o.overlaps = [];
 for (const a of sw) { const r = a.getBoundingClientRect();
  for (const e of document.querySelectorAll('button, a, .guide-status, .sleep-panel, .drift-stop, .ml-heading, .eigengrau-mark, .ml-item, .awake-timer, .ns-sleep')) {
   if (a === e || a.contains(e) || e.contains(a) || !shown(e)) continue;
   let q = e.getBoundingClientRect(); const sc = e.closest('.side'); if (sc && !a.closest('.side')) { const c = sc.getBoundingClientRect(); q = {left: q.left, right: q.right, top: Math.max(q.top, c.top), bottom: Math.min(q.bottom, c.bottom)}; if (q.bottom <= q.top) continue; }
   if (q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top) o.overlaps.push((a.dataset.testid||a.className) + ' x ' + (e.dataset.testid || e.className));
  } }
 return o; }"""


async def main():
    shots = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w, h in [(1440, 860), (390, 844), (360, 740), (844, 390)]:
            for side in ["night", "morning"]:
                pg = await b.new_page(viewport={"width": w, "height": h})
                await pg.goto("http://localhost:3000/", wait_until="networkidle")
                await pg.wait_for_timeout(3500)
                if side == "morning":
                    await pg.mouse.click(w // 2, h // 3)
                    await pg.wait_for_timeout(600)
                    await pg.click("[data-testid=morning-switch-button]")
                    await pg.wait_for_function("document.querySelector('.stage').classList.contains('is-morning')")
                    await pg.wait_for_timeout(2500)
                else:
                    await pg.mouse.click(w // 2, h // 3)
                    await pg.wait_for_timeout(600)
                    await pg.click("[data-testid=more-button]")
                    await pg.click("[data-testid=sleep-button]")
                    await pg.click("[data-testid=sleepless-switch-button]")
                await pg.mouse.move(w / 2, h / 3)
                await pg.wait_for_timeout(4000)
                for state in ["closed", "opts"]:
                    if state == "opts":
                        await pg.click("[data-testid=morning-switch-button]" if side == "morning" else "[data-testid=sleepless-switch-button]")
                        await pg.wait_for_timeout(5000)
                    if state == "opts":
                        await pg.evaluate("document.querySelector('.stage .side:not([hidden]) .neutral-foot')?.scrollIntoView()")
                        await pg.wait_for_timeout(400)
                    r = await pg.evaluate(CHECK)
                    print(w, h, side, state, await pg.evaluate("document.querySelector('.stage').className.match(/is-(opts|tingle|morning|idle)/g)"), "\n    text:", r["text"][:8] if state == "closed" else (r["text"][:14] if state == "opts" else len(r["text"])), "\n    overlaps:", r["overlaps"], "\n    neutral:", r["neutral"])
                    f = f"/app/scripts/out/f_{w}_{side}_{state}.png"
                    await pg.screenshot(path=f)
                    shots.append(f)
                await pg.close()
        await b.close()
    ims = [Image.open(f) for f in shots]
    ims = [i.resize((360, int(360 * i.height / i.width))) for i in ims]
    rows = [ims[k:k + 4] for k in range(0, len(ims), 4)]
    c = Image.new("RGB", (1440, sum(max(i.height for i in r) for r in rows)), "white")
    y = 0
    for r in rows:
        for k, i in enumerate(r):
            c.paste(i, (k * 360, y))
        y += max(i.height for i in r)
    c.save("/app/scripts/out/facade.jpg", quality=70)

asyncio.run(main())
