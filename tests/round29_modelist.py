# Round 29: left-side mode list (click to jump, highlight follows MODE, afx with acid, idle fade, layout overlap)
import asyncio, json
from playwright.async_api import async_playwright
from round26_sleep import URL, wake

R = {}
def rec(k, v):
    R[k] = v; print(k, "=>", v, flush=True)

LOCKED = ["eigengrau","phosphenes","kaleidoscope","afterglow","fish","fat-fish","microdot","snake","worm","clouds"]

BOXES = """() => {
  const g = s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect();
    return r.width && r.height ? {x:r.left,y:r.top,r:r.right,b:r.bottom} : null; };
  return {list: g('[data-testid=mode-list]'), title: g('[data-testid=main-title]'), pl: g('[data-testid=playlist-panel]'),
    pltab: g('[data-testid=playlist-panel-toggle]'), chips: g('.bottom-chips'), cluster: g('[data-testid=audio-cluster]'),
    links: g('.footer-links'), top: g('[data-testid=fullscreen-link]'), afxlink: g('[data-testid=afx-acid-raid-link]'),
    sw: document.documentElement.scrollWidth, vw: innerWidth, vh: innerHeight};
}"""

def overlaps(a, b):
    return bool(a and b and a["x"] < b["r"] and b["x"] < a["r"] and a["y"] < b["b"] and b["y"] < a["b"])

async def layout(page, tag):
    bx = await page.evaluate(BOXES)
    ov = {k: overlaps(bx["list"], bx[k]) for k in ["title","pl","pltab","chips","cluster","links","top","afxlink"]}
    items = await page.locator("[data-testid^=mode-list-item-]").count()
    lst = bx["list"]
    rec(f"{tag}_layout", {"items": items, "list": lst, "overlaps": {k:v for k,v in ov.items() if v},
        "hscroll": bx["sw"] > bx["vw"], "list_centre_y": lst and round((lst["y"]+lst["b"])/2), "vh": bx["vh"],
        "inside": lst and lst["y"] >= 0 and lst["b"] <= bx["vh"], "title": bx["title"], "pl": bx["pl"] or bx["pltab"], "chips": bx["chips"]})

async def unlock(page):
    await wake(page)
    await page.keyboard.type("acid", delay=80); await page.wait_for_timeout(500)

async def start(b, w, h):
    page = await b.new_page(viewport={"width": w, "height": h})
    errs = []
    page.on("pageerror", lambda e: errs.append("PAGEERR " + str(e)))
    await page.add_init_script("localStorage.setItem('closed-eyes-settings', JSON.stringify({effectId:'eigengrau'}));")
    await page.goto(URL); await page.wait_for_timeout(2500)
    try:
        await page.locator("[data-testid=hum-start-button]").click(timeout=4000)
    except Exception as e:
        print("no hum-start", e)
    await page.wait_for_timeout(500)
    return page, errs

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--autoplay-policy=document-user-activation-required"])
        page, errs = await start(b, 1920, 800)
        ids = await page.eval_on_selector_all("[data-testid^=mode-list-item-]", "els => els.map(e => e.dataset.testid.replace('mode-list-item-',''))")
        rec("locked_ids", {"ids": ids, "match": ids == LOCKED})
        # click every item
        res = []
        for mid in reversed(LOCKED):
            await wake(page)
            await page.locator(f"[data-testid=mode-list-item-{mid}]").click()
            await page.wait_for_timeout(150)
            eff = await page.locator("[data-testid=effect-flash]").get_attribute("data-effect")
            act = await page.eval_on_selector_all("[data-testid^=mode-list-item-][data-active=true]", "els => els.map(e => [e.dataset.testid, e.getAttribute('aria-current'), getComputedStyle(e).backgroundColor])")
            res.append((mid, eff, act))
        rec("click_items", {"all_ok": all(m == e and len(a) == 1 and a[0][0].endswith(m) and a[0][1] == "true" for m, e, a in res), "sample": res[:2]})
        # MODE cycles + highlight follows
        follow = []
        for _ in range(11):
            await wake(page)
            await page.locator("[data-testid=mode-button]").click(); await page.wait_for_timeout(120)
            eff = await page.locator("[data-testid=effect-flash]").get_attribute("data-effect")
            act = await page.eval_on_selector_all("[data-testid^=mode-list-item-][data-active=true]", "els => els.map(e => e.dataset.testid)")
            follow.append((eff, act == [f"mode-list-item-{eff}"]))
        rec("mode_button_follow", follow)
        await wake(page); await layout(page, "desk1920_locked")
        await page.screenshot(path="/app/tests/r29_desk.jpg", quality=40, type="jpeg")
        # idle fade
        await page.wait_for_timeout(4500)
        op_idle = await page.evaluate("getComputedStyle(document.querySelector('[data-testid=mode-list]')).opacity")
        idle_cls = await page.evaluate("document.querySelector('[data-testid=visualiser-stage]').classList.contains('is-idle')")
        await wake(page); await page.wait_for_timeout(1200)
        op_wake = await page.evaluate("getComputedStyle(document.querySelector('[data-testid=mode-list]')).opacity")
        rec("idle_fade", {"idle_cls": idle_cls, "op_idle": op_idle, "op_wake": op_wake})
        # acid unlock
        await unlock(page)
        has_afx = await page.locator("[data-testid=mode-list-item-afx]").count()
        rec("afx_after_acid", has_afx)
        if has_afx:
            await wake(page)
            await page.locator("[data-testid=mode-list-item-afx]").click(); await page.wait_for_timeout(200)
            rec("afx_click_effect", await page.locator("[data-testid=effect-flash]").get_attribute("data-effect"))
            await wake(page); await layout(page, "desk1920_unlocked")
            await page.screenshot(path="/app/tests/r29_desk_afx.jpg", quality=40, type="jpeg")
            await wake(page)
            await page.locator("[data-testid=sleep-button]").click(); await page.wait_for_timeout(300)
            await page.locator("[data-testid=sleep-pick-20]").click(); await page.wait_for_timeout(600)
            rec("after_sleep", {"afx_items": await page.locator("[data-testid=mode-list-item-afx]").count(),
                "effect": await page.locator("[data-testid=effect-flash]").get_attribute("data-effect"),
                "sleep_label": await page.locator("[data-testid=sleep-button]").inner_text(),
                "active": await page.eval_on_selector_all("[data-testid^=mode-list-item-][data-active=true]", "els => els.map(e => e.dataset.testid)")})
            await wake(page); await page.locator("[data-testid=sleep-button]").click(); await page.wait_for_timeout(300)
            rec("sleep_off_label", await page.locator("[data-testid=sleep-button]").inner_text())
        # music button
        await wake(page)
        rec("music_label", await page.locator("[data-testid=music-play-stop-label]").inner_text())
        # snake purple
        await wake(page); await page.locator("[data-testid=mode-list-item-snake]").click()
        p0 = await page.evaluate("window.__purpleEaten||0"); await page.wait_for_timeout(15000)
        p1 = await page.evaluate("window.__purpleEaten||0")
        rec("snake_purple", {"p0": p0, "p1": p1})
        rec("desk_errors", errs)
        await page.close()

        for (w, h, tag) in [(1366, 768, "laptop"), (390, 844, "mobile")]:
            page, errs = await start(b, w, h)
            await wake(page); await layout(page, f"{tag}_locked")
            await unlock(page); await wake(page); await layout(page, f"{tag}_unlocked")
            await page.screenshot(path=f"/app/tests/r29_{tag}.jpg", quality=40, type="jpeg")
            # tappable: elementFromPoint at centre of each item is that item
            tap = await page.evaluate("""() => [...document.querySelectorAll('[data-testid^=mode-list-item-]')].map(e => {
                const r = e.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width/2, r.top + r.height/2);
                return [e.dataset.testid.replace('mode-list-item-',''), !!(t && e.contains(t)), Math.round(r.height)]; })""")
            rec(f"{tag}_hit", {"all_hit": all(t[1] for t in tap), "bad": [t for t in tap if not t[1]], "min_h": min(t[2] for t in tap)})
            if tag == "mobile":
                ok = []
                for mid in ["clouds", "afx", "fish"]:
                    await wake(page)
                    await page.locator(f"[data-testid=mode-list-item-{mid}]").tap() if False else await page.locator(f"[data-testid=mode-list-item-{mid}]").click()
                    await page.wait_for_timeout(150)
                    ok.append((mid, await page.locator("[data-testid=effect-flash]").get_attribute("data-effect")))
                rec("mobile_clicks", ok)
            rec(f"{tag}_errors", errs)
            await page.close()
        await b.close()
    json.dump(R, open("/app/tests/r29.json", "w"), indent=1, default=str)

asyncio.run(main())
