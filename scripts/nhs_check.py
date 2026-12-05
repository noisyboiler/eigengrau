import asyncio
from playwright.async_api import async_playwright

CHECK = r"""() => {
 const shown = (e) => e.checkVisibility({opacityProperty: true, visibilityProperty: true}) && e.getBoundingClientRect().width > 0;
 const n = document.querySelector('[data-testid=nhs-mode-link]');
 if (!n || !shown(n)) return {nhs: null};
 const r = n.getBoundingClientRect(), op = getComputedStyle(n).opacity;
 const hits = [];
 for (const e of document.querySelectorAll('button, a, .ml-item, .eigengrau-mark, .awake-timer, .guide-status, .sleep-panel')) {
  if (e === n || n.contains(e) || e.contains(n) || !shown(e)) continue;
  let q = e.getBoundingClientRect(); const sc = e.closest('.side');
  if (sc) { const c = sc.getBoundingClientRect(); q = {left: q.left, right: q.right, top: Math.max(q.top, c.top), bottom: Math.min(q.bottom, c.bottom)}; if (q.bottom <= q.top) continue; }
  if (q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top) hits.push(e.dataset.testid || e.className);
 }
 const inMore = [...document.querySelectorAll('.more-panel [data-testid=nhs-mode-link]')].length;
 return {nhs: n.innerText.trim(), box: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)], op, inMore, hits, count: document.querySelectorAll('[data-testid=nhs-mode-link]').length,
   fit: r.right <= innerWidth && r.bottom <= innerHeight, href: n.href, target: n.target};
}"""


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w, h in [(1920, 800), (1440, 860), (390, 844), (360, 740), (844, 390), (740, 360)]:
            pg = await b.new_page(viewport={"width": w, "height": h})
            await pg.add_init_script("localStorage.setItem('eigengrau-about-seen','1')")
            await pg.goto("http://localhost:3000/", wait_until="networkidle")
            await pg.wait_for_timeout(2500)
            for mid in ["dream", "rbd"]:
                await pg.click(f"[data-testid=mode-list-item-{mid}]")
                await pg.wait_for_timeout(1200)
                print(w, h, mid, "list open", await pg.evaluate(CHECK))
                if mid == "rbd":
                    await pg.click("[data-testid=more-button]")
                    await pg.wait_for_timeout(800)
                    print(w, h, mid, "more open", await pg.evaluate(CHECK))
                    await pg.screenshot(path=f"/app/scripts/out/nhs_{w}x{h}_more.png")
                    await pg.click("[data-testid=more-button]")
                    await pg.wait_for_timeout(500)
            await pg.click("[data-testid=sleepless-switch-button]")
            await pg.mouse.move(w / 2, h / 2)
            await pg.wait_for_timeout(7000)
            print(w, h, "list closed + idle", await pg.evaluate(CHECK), await pg.evaluate("document.querySelector('.stage').className"))
            await pg.screenshot(path=f"/app/scripts/out/nhs_{w}x{h}_closed.png")
            await pg.close()
        await b.close()

asyncio.run(main())
