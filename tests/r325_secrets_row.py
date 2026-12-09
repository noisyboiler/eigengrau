# Round 325: "secrets" option at bottom, secret modes in a footer row, 5-minute auto-off, hourly reveal
import asyncio, sys, time
sys.path.insert(0, "/app/tests")
from playwright.async_api import async_playwright
from r298_common import open_at
from r324_braindance import R, check, mid, base_for, sun_of, flash, beat, show_list, now_ms

AE = "[data-testid=activate-everything-button]"
ROW = ["secret-row-braindance", "footer-beat-item", "footer-acid-item"]

async def side_secrets(pg):
    return await pg.evaluate("""() => [...document.querySelectorAll('.side [data-testid]')].map(e => e.dataset.testid)
      .filter(t => /mayday|braindance|beat-item|acid-item/.test(t))""")

async def row_state(pg):
    return await pg.evaluate("""(ids) => ({ row: !!document.querySelector('[data-testid=secret-row]'),
      items: ids.filter(i => !!document.querySelector(`[data-testid=${i}]`)) })""", ROW)

async def open_secrets(pg):
    await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(500)
    await pg.click(AE); await pg.wait_for_timeout(900)
    await pg.keyboard.press("Escape"); await pg.wait_for_timeout(700)
    if await pg.evaluate("document.querySelector('.hud-bottom').dataset.modal") == "open":
        await pg.mouse.click(960, 300); await pg.wait_for_timeout(700)

OVERLAP_JS = """(ids) => {
  const r = (e) => e ? e.getBoundingClientRect() : null;
  const vis = (e) => { for (let x = e; x; x = x.parentElement) { const c = getComputedStyle(x); if (c.visibility === 'hidden' || c.opacity === '0' || c.display === 'none') return false; } return true; };
  const ov = (a, b) => a && b && a.width && b.width && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  const others = [];
  for (const s of ['modal-options-link', 'eigengrau-mark', 'cycle-timer', 'nhs-mode-link', 'sleepless-switch-button', 'morning-switch-button', 'sunrise-button']) {
    const e = document.querySelector(`[data-testid=${s}]`); if (e && vis(e) && (s !== 'cycle-timer' || e.dataset.hidden !== 'true')) others.push([s, r(e)]); }
  document.querySelectorAll('.side li button, .side .ml-item').forEach((e, i) => { if (vis(e)) others.push(['side:' + e.dataset.testid, r(e)]); });
  const bad = []; const offscreen = [];
  for (const id of ids) { const e = document.querySelector(`[data-testid=${id}]`); if (!e) continue; const a = r(e);
    if (!a || a.left < 0 || a.right > innerWidth || a.top < 0 || a.bottom > innerHeight) offscreen.push(id);
    for (const [n, b] of others) if (ov(a, b)) bad.push(id + ' x ' + n); }
  // row items overlapping each other
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { const a = r(document.querySelector(`[data-testid=${ids[i]}]`)), b = r(document.querySelector(`[data-testid=${ids[j]}]`)); if (ov(a, b)) bad.push(ids[i] + ' x ' + ids[j]); }
  return { bad, offscreen, others: others.map(o => o[0]) };
}"""

async def t_panel(b, sun):
    for (w, h) in ((320, 568), (390, 844), (667, 375), (844, 390), (1024, 768), (1920, 800)):
        tag = f"[panel {w}x{h}]"
        pg = await open_at(b, 0, 0, w=w, h=h, shift=mid(base_for(sun, "night")))
        await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(900)
        info = await pg.evaluate("""() => { const p = document.querySelector('[data-testid=modal-options-panel]');
          const btns = [...p.querySelectorAll('button')].filter(e => e.offsetParent !== null);
          const last = btns[btns.length - 1]; const ae = document.querySelector('[data-testid=activate-everything-button]');
          const aw = document.querySelector('[data-testid=awake-button]'); const sp = document.querySelector('[data-testid=sun-place]');
          const R = (e) => e.getBoundingClientRect(); const a = R(ae), w = R(aw), s = sp ? R(sp) : null;
          const ov = (x, y) => x.left < y.right && y.left < x.right && x.top < y.bottom && y.top < x.bottom;
          const all = btns.map(e => [e.dataset.testid, R(e)]); const o = [];
          for (let i = 0; i < all.length; i++) for (let j = i+1; j < all.length; j++) if (all[i][1].width && all[j][1].width && ov(all[i][1], all[j][1])) o.push(all[i][0] + ' x ' + all[j][0]);
          if (s) for (const [n, r] of all) if (r.width && ov(r, s)) o.push(n + ' x sun-place');
          return { lastId: last?.dataset.testid, label: ae.textContent.trim(), aeTop: a.top, aeBottom: a.bottom, awTop: w.top, awBottom: w.bottom,
            spTop: s && s.top, inView: a.top >= 0 && a.bottom <= innerHeight && a.left >= 0 && a.right <= innerWidth && (!s || (s.bottom <= innerHeight + 1)), ov: o }; }""")
        print(tag, info)
        check(f"{tag} label 'secrets'", info["label"] == "secrets", info["label"])
        check(f"{tag} secrets is last button", info["lastId"] == "activate-everything-button", info["lastId"])
        check(f"{tag} secrets below awake button", info["aeTop"] >= info["awBottom"] - 2, info)
        check(f"{tag} sun-place below secrets", info["spTop"] is not None and info["spTop"] >= info["aeBottom"] - 2, info)
        check(f"{tag} fits in view", info["inView"], info)
        check(f"{tag} no overlaps in panel", not info["ov"], info["ov"])
        if (w, h) in ((320, 568), (667, 375), (1920, 800)):
            await pg.screenshot(path=f"/app/tests/out_r325_panel_{w}x{h}.jpg", quality=40, type="jpeg")
        # row hidden while panel open (with secrets on)
        await pg.click(AE); await pg.wait_for_timeout(800)
        rs = await row_state(pg)
        mo = await pg.evaluate("document.querySelector('.hud-bottom').dataset.modal")
        check(f"{tag} row hidden while options panel open", mo != "open" or not rs["row"], (mo, rs))
        check(f"{tag} no page errors", not pg._errs, pg._errs); await pg.close()

async def t_row(b, sun):
    for tod in ("night", "day"):
        for (w, h) in ((320, 568), (390, 844), (667, 375), (844, 390), (1024, 768), (1920, 800)):
            tag = f"[row {tod} {w}x{h}]"
            pg = await open_at(b, 0, 0, w=w, h=h, shift=mid(base_for(sun, tod)), extra="window.__journeyMs=60000;")
            await open_secrets(pg)
            rs = await row_state(pg)
            check(f"{tag} row + 3 items", rs["row"] and len(rs["items"]) == 3, rs)
            pressed = await pg.get_attribute(AE, "aria-pressed")
            sides = await pg.evaluate("window.__sides")
            check(f"{tag} secrets pressed + both sides open", pressed == "true" and sides == {"night": True, "morning": True}, (pressed, sides))
            await show_list(pg, tod)
            ss = await side_secrets(pg)
            check(f"{tag} no secret items in .side list", not ss, ss)
            faded = await pg.evaluate("document.querySelectorAll('[data-faded]').length")
            check(f"{tag} nothing faded", faded == 0, faded)
            ov = await pg.evaluate(OVERLAP_JS, ROW)
            check(f"{tag} row clear (side list open)", not ov["bad"] and not ov["offscreen"], ov)
            if w in (320, 1920) or (w, h) == (667, 375):
                await pg.screenshot(path=f"/app/tests/out_r325_row_{tod}_{w}x{h}.jpg", quality=40, type="jpeg")
            # start cycle to show the timer, pick a mode with NHS link
            if tod == "night":
                await show_list(pg, "night")
                await pg.evaluate("document.querySelector('.side [data-testid=mode-list-item-dream]')?.click()"); await pg.wait_for_timeout(1500)
            await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(500)
            await pg.click("[data-testid=rotate-button]"); await pg.wait_for_timeout(500)
            await pg.keyboard.press("Escape"); await pg.wait_for_timeout(800)
            if await pg.evaluate("document.querySelector('.hud-bottom').dataset.modal") == "open":
                await pg.mouse.click(w // 2, h // 3); await pg.wait_for_timeout(800)
            tv = await pg.evaluate("(() => { const e = document.querySelector('[data-testid=cycle-timer]'); return e && e.dataset.hidden !== 'true' && e.getBoundingClientRect().width > 0 })()")
            ov2 = await pg.evaluate(OVERLAP_JS, ROW)
            print(tag, "timer visible", tv, "nhs", await pg.evaluate("!!document.querySelector('[data-testid=nhs-mode-link]')"), ov2["others"])
            check(f"{tag} row clear with cycle timer", tv and not ov2["bad"] and not ov2["offscreen"], (tv, ov2))
            if w in (320, 1920):
                await pg.screenshot(path=f"/app/tests/out_r325_rowcycle_{tod}_{w}x{h}.jpg", quality=40, type="jpeg")
            check(f"{tag} no page errors", not pg._errs, pg._errs); await pg.close()

async def t_pick(b, sun):
    pg = await open_at(b, 0, 0, shift=mid(base_for(sun, "night")))
    await open_secrets(pg)
    await pg.click("[data-testid=secret-row-mayday]"); await pg.wait_for_timeout(1500)
    f = await flash(pg); check("[pick] mayday from row", f == "mayday", f)
    await pg.click("[data-testid=secret-row-braindance]"); await pg.wait_for_timeout(1500)
    f = await flash(pg); check("[pick] braindance from row + beat on", f == "braindance" and await beat(pg), f)
    await show_list(pg, "night")
    el = await pg.query_selector(".side [data-testid=mode-list-item-dream]")
    if el: await el.click(); await pg.wait_for_timeout(1500)
    check("[pick] leaving braindance -> beat off", not await beat(pg))
    await pg.click("[data-testid=footer-beat-item]"); await pg.wait_for_timeout(1200)
    check("[pick] footer beats on", await beat(pg))
    await pg.click("[data-testid=footer-beat-item]"); await pg.wait_for_timeout(1200)
    check("[pick] footer beats off", not await beat(pg))
    await pg.click("[data-testid=footer-acid-item]"); await pg.wait_for_timeout(800)
    s = await pg.evaluate("({sq: window.__squelchOn===true, rave: !!document.querySelector('[data-testid=rave-overlay]')})")
    check("[pick] footer acid on (rave+squelch)", s["rave"] and s["sq"], s)
    await pg.click("[data-testid=footer-acid-item]", force=True); await pg.wait_for_timeout(800)
    s = await pg.evaluate("({sq: window.__squelchOn===true, rave: !!document.querySelector('[data-testid=rave-overlay]')})")
    check("[pick] footer acid off", not s["rave"] and not s["sq"], s)
    check("[pick] no page errors", not pg._errs, pg._errs); await pg.close()

async def t_auto(b, sun):
    # secrets option auto-off at 6 s (scale 0.02), braindance keeps playing
    for tod in ("night", "day"):
        tag = f"[auto {tod}]"
        pg = await open_at(b, 0, 0, shift=mid(base_for(sun, tod)), extra="window.__secretScale=0.02;")
        sky = await pg.evaluate("window.__sides")
        await open_secrets(pg)
        t0 = time.time()
        await pg.click("[data-testid=secret-row-braindance]"); await pg.wait_for_timeout(1000)
        check(f"{tag} braindance playing", await flash(pg) == "braindance" and await beat(pg))
        rs = await row_state(pg); check(f"{tag} row shown before 6s", rs["row"], rs)
        await asyncio.sleep(max(0, 7.5 - (time.time() - t0)))
        rs = await row_state(pg)
        pressed = await pg.get_attribute(AE, "aria-pressed")
        sides = await pg.evaluate("window.__sides")
        print(tag, "sky", sky, "after", sides, rs, pressed)
        check(f"{tag} row gone after 5 min (scaled)", not rs["row"], rs)
        check(f"{tag} secrets aria-pressed=false", pressed == "false", pressed)
        check(f"{tag} sky decides again", sides == sky, (sky, sides))
        check(f"{tag} braindance keeps playing", await flash(pg) == "braindance" and await beat(pg), await flash(pg))
        await show_list(pg, tod if tod == "day" else "night")
        ss = await side_secrets(pg)
        check(f"{tag} no secrets in main lists after", not ss, ss)
        check(f"{tag} no page errors", not pg._errs, pg._errs); await pg.close()
    # S key
    pg = await open_at(b, 0, 0, shift=mid(base_for(sun, "night")), extra="window.__secretScale=0.02;")
    await pg.keyboard.press("s"); await pg.wait_for_timeout(1200)
    rs = await row_state(pg); check("[S] S shows row", rs["row"] and len(rs["items"]) == 3, rs)
    await pg.keyboard.press("s"); await pg.wait_for_timeout(1200)
    rs = await row_state(pg); check("[S] S again hides row", not rs["row"], rs)
    await pg.keyboard.press("s"); await pg.wait_for_timeout(1000); t0 = time.time()
    await pg.click("[data-testid=secret-row-braindance]"); await pg.wait_for_timeout(1200)
    check("[S] mayday picked", await flash(pg) == "braindance")
    await asyncio.sleep(max(0, 7.5 - (time.time() - t0)))
    rs = await row_state(pg); check("[S] row gone after scaled 5 min", not rs["row"], rs)
    check("[S] mayday keeps playing", await flash(pg) == "braindance", await flash(pg))
    await show_list(pg, "night")
    ss = await side_secrets(pg); check("[S] mayday not in main lists after row hides", not ss, ss)
    await pg.keyboard.press("s"); await pg.wait_for_timeout(1200)
    rs = await row_state(pg); check("[S] S re-shows after auto-off", rs["row"], rs)
    check("[S] no page errors", not pg._errs, pg._errs); await pg.close()

async def t_hourly(b, sun):
    for tod in ("night", "day"):
        tag = f"[hourly {tod}]"
        n = now_ms() + base_for(sun, tod)
        sh = (n // 3600000 + 1) * 3600000 + 3000 - now_ms() - 7000
        pg = await open_at(b, 0, 0, shift=sh, extra="window.__secretScale=0.02;")
        await pg.wait_for_timeout(3000)
        t0 = time.time()
        sec = await pg.evaluate("window.__secretHour"); rs = await row_state(pg)
        check(f"{tag} row shows in hourly reveal", sec and rs["row"] and len(rs["items"]) == 3, (sec, rs))
        await show_list(pg, tod)
        ss = await side_secrets(pg); check(f"{tag} no secrets in lists during reveal", not ss, ss)
        await asyncio.sleep(10)
        rs = await row_state(pg); check(f"{tag} still shown after ~13s (not cut by 5-min scale)", rs["row"], rs)
        await asyncio.sleep(max(0, 30 - (time.time() - t0)))
        rs = await row_state(pg); sec = await pg.evaluate("window.__secretHour")
        check(f"{tag} gone after 30 s", not rs["row"] and not sec, (sec, rs))
        check(f"{tag} no page errors", not pg._errs, pg._errs); await pg.close()

async def main():
    sel = sys.argv[1:] or ["panel", "row", "pick", "auto", "hourly"]
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
        sun = await sun_of(b); print("sun", sun)
        for name in sel:
            try: await globals()[f"t_{name}"](b, sun)
            except Exception as e: check(f"[{name}] exception", False, repr(e)[:400])
        await b.close()
    print(f"\n{sum(ok for _, ok in R)}/{len(R)} passed")
    for n, ok in R:
        if not ok: print("FAILED:", n)

if __name__ == "__main__":
    asyncio.run(main())
