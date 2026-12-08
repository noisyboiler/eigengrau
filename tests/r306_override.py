# Round 306: override hides everything but a list of the secret modes; exit via override-off, Esc, or tap outside
import asyncio, sys, time
sys.path.insert(0, "/app/tests")
from playwright.async_api import async_playwright
from r298_common import open_at, state, URL

R = []
def check(name, ok, info=""):
    R.append((name, ok)); print(("PASS " if ok else "FAIL ") + name, "" if ok else info, flush=True)

def now_ms(): return int(time.time() * 1000)
def mid_hour_shift(base):
    n = now_ms() + base
    return (n // 3600000) * 3600000 + 20 * 60000 - now_ms()

HIDE = ["[data-testid=sky-arc]", ".hud-bottom", ".side", ".side-switch", "[data-testid=nhs-mode-link]", "[data-testid=about-copy]",
        "[data-testid=eigengrau-mark]", "[data-testid=sleepless-switch-button]", "[data-testid=morning-switch-button]", "[data-testid=sunrise-button]",
        "[data-testid=mode-list]", "[data-testid=morning-list]", "[data-testid=modal-options-link]"]

async def hidden_report(pg):
    return await pg.evaluate("""(sels) => {
      const out = {};
      for (const s of sels) for (const e of document.querySelectorAll(s)) {
        const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue;
        const cs = getComputedStyle(e);
        const cx = Math.min(innerWidth-1, Math.max(0, r.left + r.width/2)), cy = Math.min(innerHeight-1, Math.max(0, r.top + r.height/2));
        const hit = document.elementFromPoint(cx, cy);
        const clickable = hit && (e === hit || e.contains(hit));
        let op = 1, n = e; while (n && n !== document.body) { op *= +getComputedStyle(n).opacity; n = n.parentElement; }
        if (clickable || op > 0.01) out[s] = {vis: cs.visibility, clickable, op};
      }
      return out;
    }""", HIDE)

async def visible_back(pg):
    return await pg.evaluate("""() => {
      const v = s => { const e=document.querySelector(s); if(!e) return null; const cs=getComputedStyle(e); return cs.visibility!=='hidden' && +cs.opacity>0.3; };
      return {arc: v('[data-testid=sky-arc]'), hud: v('.hud-bottom'), opts: v('[data-testid=modal-options-link]'), sw: v('.side-switch'), mark: v('[data-testid=eigengrau-mark]')};
    }""")

async def ov_on(pg):
    await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(700)
    await pg.click("[data-testid=override-button]"); await pg.wait_for_timeout(1500)

async def screen_info(pg):
    return await pg.evaluate("""() => {
      const s=document.querySelector('[data-testid=override-screen]'); if(!s) return null;
      const bx=e=>{const r=e.getBoundingClientRect(); return [r.left,r.top,r.right,r.bottom].map(Math.round)};
      const l=document.querySelector('[data-testid=override-list]'), o=document.querySelector('[data-testid=override-off-button]'), m=document.querySelector('[data-testid=override-item-mayday]');
      const t=l.querySelector('.override-title');
      const ocs=getComputedStyle(o);
      const lb=l.getBoundingClientRect(), obb=o.getBoundingClientRect();
      const on = r => r.left>=-1 && r.top>=-1 && r.right<=innerWidth+1 && r.bottom<=innerHeight+1;
      const hitM = document.elementFromPoint((m.getBoundingClientRect().left+m.getBoundingClientRect().right)/2, (m.getBoundingClientRect().top+m.getBoundingClientRect().bottom)/2);
      const hitO = document.elementFromPoint((obb.left+obb.right)/2, (obb.top+obb.bottom)/2);
      return {title: t && t.textContent, items: [...l.querySelectorAll('button')].map(b=>b.dataset.testid), list: bx(l), off: bx(o),
        offText: o.textContent, offAnim: ocs.animationName, offColor: ocs.color, offShadow: ocs.textShadow, offOp: ocs.opacity,
        listOn: on(lb), offOn: on(obb), overlap: !(obb.top>=lb.bottom || obb.bottom<=lb.top), offBelow: obb.top>=lb.bottom,
        mClick: !!hitM && (hitM===m||m.contains(hitM)), oClick: !!hitO && (hitO===o||o.contains(hitO)),
        mColor: getComputedStyle(m).color, modal: document.querySelector('.hud-bottom').dataset.modal};
    }""")

async def scenario(b, sun, w, h, tod, rm=False):
    tag = f"[{w}x{h} {tod}{' rm' if rm else ''}]"
    base = sun["rise"] + 4 * 3600000 if tod == "day" else sun["rise"] - 3 * 3600000
    sh = mid_hour_shift(base - now_ms())
    pg = await open_at(b, 0, 0, shift=sh, w=w, h=h)
    if rm: await pg.emulate_media(reduced_motion="reduce")
    s0 = await state(pg); f0 = s0["flash"]
    print(tag, "before", s0["flash"], s0["sides"], s0["sleeplessFaded"], "secret", s0["secret"])
    await ov_on(pg)
    si = await screen_info(pg); print(tag, si)
    check(f"{tag} override-screen shows", si is not None)
    if not si: await pg.close(); return
    check(f"{tag} options panel closed", si["modal"] == "closed", si["modal"])
    check(f"{tag} title 'secret modes' + mayday", (si["title"] or "").strip().lower() == "secret modes" and "override-item-mayday" in si["items"], si)
    check(f"{tag} list & off on-screen, off below list", si["listOn"] and si["offOn"] and si["offBelow"], si)
    check(f"{tag} mayday + off clickable", si["mClick"] and si["oClick"], si)
    check(f"{tag} __override true", await pg.evaluate("window.__override") is True)
    if rm: check(f"{tag} reduced motion: off steady", si["offAnim"] == "none" and si["offShadow"] != "none", si)
    else: check(f"{tag} off glow anim options-glow", si["offAnim"] == "options-glow", si["offAnim"])
    hr = await hidden_report(pg)
    check(f"{tag} everything else hidden", not hr, hr)
    tabs = []
    for _ in range(8):
        await pg.keyboard.press("Tab"); await pg.wait_for_timeout(80)
        tabs.append(await pg.evaluate("document.activeElement && (document.activeElement.dataset.testid||document.activeElement.className)"))
    print(tag, "INFO tab order", tabs)
    check(f"{tag} Tab only reaches override controls", all(t in ("override-item-mayday", "override-off-button") for t in tabs), tabs)
    f1 = (await state(pg))["flash"]
    check(f"{tag} visual keeps playing (effect unchanged)", f1 == f0 and await pg.locator("canvas").count() >= 1, (f0, f1))
    await pg.screenshot(path=f"/app/tests/out_r306_{w}x{h}_{tod}{'_rm' if rm else ''}.jpg", quality=40, type="jpeg")
    # pick mayday
    await pg.click("[data-testid=override-item-mayday]"); await pg.wait_for_timeout(1500)
    f2 = (await state(pg))["flash"]
    check(f"{tag} mayday plays off the hour", f2 == "mayday", f2)
    check(f"{tag} screen stays after pick", await pg.locator("[data-testid=override-screen]").count() == 1)
    a = await pg.get_attribute("[data-testid=override-item-mayday]", "aria-current")
    check(f"{tag} mayday marked active", a == "true", a)
    # exit 1: Escape
    await pg.keyboard.press("Escape"); await pg.wait_for_timeout(1500)
    st = await state(pg)
    stopped = await pg.evaluate("!!document.querySelector('.stage.is-stopped')")
    check(f"{tag} Esc exits", await pg.locator("[data-testid=override-screen]").count() == 0 and await pg.evaluate("window.__override") is False)
    check(f"{tag} Esc no safety stop", st["flash"] == "mayday" and not stopped, (st["flash"], stopped))
    await pg.wait_for_timeout(1000)
    vb = await visible_back(pg); check(f"{tag} UI back after Esc", all(vb.values()), vb)
    # exit 2: tap outside
    await ov_on(pg)
    await pg.mouse.click(8, h // 2); await pg.wait_for_timeout(1200)
    check(f"{tag} tap outside exits", await pg.locator("[data-testid=override-screen]").count() == 0)
    # exit 3: off button
    await ov_on(pg)
    await pg.click("[data-testid=override-off-button]"); await pg.wait_for_timeout(1500)
    check(f"{tag} off-button exits", await pg.locator("[data-testid=override-screen]").count() == 0 and await pg.evaluate("window.__override") is False)
    await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(600)
    ap = await pg.get_attribute("[data-testid=override-button]", "aria-pressed")
    busy = await pg.get_attribute(".hud-bottom", "data-busy")
    check(f"{tag} after exit: override-button not pressed, hud not busy", ap == "false" and busy == "false", (ap, busy))
    await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(1200)
    st = await state(pg); print(tag, "after", st)
    vb = await visible_back(pg); check(f"{tag} UI back", all(vb.values()), vb)
    if tod == "day":
        check(f"{tag} sides follow sky (night closed, sleepless faded)", st["sides"] == {"night": False, "morning": True} and st["sleeplessFaded"] == "true", st)
    else:
        check(f"{tag} sides follow sky (sunrise-button)", st["sides"] == {"night": True, "morning": False} and st["sunriseBtn"], st)
        # open list: mayday stays unlocked
        if not st["modeList"] or not await pg.locator("[data-testid=mode-list]").is_visible():
            await pg.click("[data-testid=sleepless-switch-button]"); await pg.wait_for_timeout(1200)
        m = await pg.locator("[data-testid=mode-list] [data-testid=mode-list-item-mayday]").count()
        dis = await pg.get_attribute("[data-testid=mode-list-item-mayday]", "aria-disabled") if m else "missing"
        check(f"{tag} mayday unlocked in open list", m == 1 and dis is None, (m, dis))
    check(f"{tag} no page errors", not pg._errs, pg._errs)
    await pg.close()

async def extra(b, sun):
    # title click, Esc without override still triggers safety stop (sanity), S peek + override, cycle/alarm not affected
    sh = mid_hour_shift(sun["rise"] - 3 * 3600000 - now_ms())
    pg = await open_at(b, 0, 0, shift=sh, w=1920, h=800)
    await ov_on(pg)
    await pg.click("[data-testid=override-list] .override-title"); await pg.wait_for_timeout(1000)
    print("INFO title click closes override:", await pg.locator("[data-testid=override-screen]").count() == 0)
    # cycle running then override -> cycle keeps? 
    await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(600)
    await pg.click("[data-testid=rotate-button]"); await pg.wait_for_timeout(500)
    await pg.click("[data-testid=override-button]"); await pg.wait_for_timeout(1200)
    print("INFO with cycle on, override on:", await pg.evaluate("window.__override"), "journey", await pg.evaluate("JSON.stringify(window.__journey)"))
    await pg.click("[data-testid=override-item-mayday]"); await pg.wait_for_timeout(1500)
    f = (await state(pg))["flash"]
    j = await pg.evaluate("JSON.stringify(window.__journey)")
    print("INFO after picking mayday with cycle on: flash", f, "journey", j)
    await pg.wait_for_timeout(2000)
    await pg.keyboard.press("Escape"); await pg.wait_for_timeout(1200)
    await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(600)
    print("INFO rotate pressed after:", await pg.get_attribute("[data-testid=rotate-button]", "aria-pressed"), "flash", (await state(pg))["flash"])
    await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(1000)
    # sanity: plain Esc still triggers safety stop when no override
    await pg.keyboard.press("Escape"); await pg.wait_for_timeout(1500)
    stopped = await pg.evaluate("!!document.querySelector('.stage.is-stopped')")
    print("INFO plain Esc (no override) -> stopped:", stopped, (await state(pg))["flash"])
    # by night the safety Esc does nothing (morning side closed) - by design; info only
    check("[extra] no page errors", not pg._errs, pg._errs)
    await pg.close()

async def main():
    which = sys.argv[1:] or ["main", "extra"]
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await open_at(b, 12, 10)
        sun = await pg.evaluate("window.__sun"); await pg.close()
        if "main" in which:
            for w, h in [(1920, 800), (390, 844), (320, 568), (844, 390)]:
                for tod in ["day", "night"]:
                    await scenario(b, sun, w, h, tod)
            await scenario(b, sun, 1920, 800, "night", rm=True)
        if "extra" in which: await extra(b, sun)
        await b.close()
    print(f"\n{sum(ok for _, ok in R)}/{len(R)} passed")

asyncio.run(main())
