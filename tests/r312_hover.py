# Round 312: options opens on mouse rollover, closes gently after leaving link+panel; touch tap toggles
import asyncio, sys
sys.path.insert(0, "/app/tests")
from playwright.async_api import async_playwright
from r298_common import URL

R = []
def check(name, ok, info=""):
    R.append((name, ok)); print(("PASS " if ok else "FAIL ") + name, "" if ok else info, flush=True)

FOOT = ".hud-bottom"
async def st(pg):
    return await pg.evaluate("""() => { const f = document.querySelector('.hud-bottom'); const a = document.querySelector('[data-testid=about-copy]');
      const s = document.querySelector('[data-testid=modal-options-panel]');
      return { modal: f?.dataset.modal, closing: f?.dataset.closing, aboutVis: !!a && getComputedStyle(a).opacity !== '0' && getComputedStyle(a).visibility !== 'hidden' && a.offsetParent !== null,
        aboutOp: a ? getComputedStyle(a).opacity : null, sheetOp: s ? getComputedStyle(s).opacity : null }; }""")

async def center(pg, tid):
    b = await pg.locator(f"[data-testid={tid}]").first.bounding_box()
    return b["x"] + b["width"] / 2, b["y"] + b["height"] / 2, b

async def open_page(br, w, h, touch=False):
    ctx = await br.new_context(viewport={"width": w, "height": h}, has_touch=touch, is_mobile=touch)
    pg = await ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto(URL)
    await pg.wait_for_selector("[data-testid=modal-options-link]", timeout=20000)
    await pg.wait_for_timeout(2500)
    pg._errs = errs
    return ctx, pg

async def park(pg):
    await pg.mouse.move(400, 200); await pg.wait_for_timeout(1300)

async def mouse_suite(br, w, h):
    tag = f"[{w}x{h}]"
    ctx, pg = await open_page(br, w, h)
    try:
        await pg.mouse.move(300, 150); await pg.wait_for_timeout(300)
        s0 = await st(pg); print(tag, "initial", s0)
        check(f"{tag} closed initially", s0["modal"] == "closed", s0)
        # Hover opens
        x, y, lb = await center(pg, "modal-options-link")
        await pg.mouse.move(x, y, steps=5); await pg.wait_for_timeout(500)
        s1 = await st(pg); print(tag, "after hover", s1)
        check(f"{tag} hover opens panel", s1["modal"] == "open", s1)
        check(f"{tag} about-copy hidden after hover-open", not s1["aboutVis"] or s1["aboutOp"] in ("0",), s1)
        # click right after hover
        await pg.mouse.down(); await pg.mouse.up(); await pg.wait_for_timeout(300)
        s2 = await st(pg); check(f"{tag} click after hover-open keeps open", s2["modal"] == "open", s2)
        # move up into panel
        px, py, pb = await center(pg, "modal-options-panel")
        await pg.mouse.move(px, pb["y"] + pb["height"] - 10, steps=8); await pg.wait_for_timeout(200)
        await pg.mouse.move(px, py, steps=8); await pg.wait_for_timeout(900)
        s3 = await st(pg); check(f"{tag} moving link->panel keeps open", s3["modal"] == "open" and s3["closing"] == "false", s3)
        # brief leave and return
        await pg.mouse.move(px, pb["y"] - 60, steps=2); await pg.wait_for_timeout(250)
        await pg.mouse.move(px, py, steps=2); await pg.wait_for_timeout(900)
        s4 = await st(pg); check(f"{tag} brief leave <0.4s keeps open", s4["modal"] == "open" and s4["closing"] == "false", s4)
        # leave fully
        await pg.mouse.move(px, 100, steps=3)
        seen_closing = False; closed_at = None
        for i in range(30):
            await pg.wait_for_timeout(50)
            s = await st(pg)
            if s["closing"] == "true": seen_closing = True; print(tag, f"closing @{(i+1)*50}ms sheetOp={s['sheetOp']}")
            if s["modal"] == "closed": closed_at = (i + 1) * 50; break
        check(f"{tag} data-closing=true seen", seen_closing)
        check(f"{tag} closes within ~1s after leaving", closed_at is not None and closed_at <= 1100, closed_at)
        print(tag, "closed at ms", closed_at)
        # Hover then leave from link directly downward/outside
        await pg.mouse.move(x, y, steps=4); await pg.wait_for_timeout(400)
        await pg.mouse.move(x + 300, y, steps=3); await pg.wait_for_timeout(1300)
        s5 = await st(pg); check(f"{tag} leave link sideways closes", s5["modal"] == "closed", s5)
        # Hover-then-click after a long dwell (>800ms) toggles closed
        await pg.mouse.move(x, y, steps=4); await pg.wait_for_timeout(1200)
        await pg.mouse.click(x, y); await pg.wait_for_timeout(300)
        s6 = await st(pg); print(tag, "click after long dwell", s6)
        check(f"{tag} click after long dwell closes (toggle)", s6["modal"] == "closed", s6)
        await pg.mouse.click(x, y); await pg.wait_for_timeout(300)
        s7 = await st(pg); check(f"{tag} click again reopens while hovering", s7["modal"] == "open", s7)
        await park(pg)
        await pg.screenshot(path=f"/app/tests/out_r312_{w}_closed.jpg", quality=40)
        check(f"{tag} no page errors", not pg._errs, pg._errs)
    finally:
        await ctx.close()

async def hover_into(pg, tid):
    x, y, _ = await center(pg, "modal-options-link")
    await pg.mouse.move(x, y, steps=4); await pg.wait_for_timeout(500)
    tx, ty, _ = await center(pg, tid)
    await pg.mouse.move(tx, ty, steps=10); await pg.wait_for_timeout(300)
    return tx, ty

async def inner_suite(br, w=1920, h=800):
    tag = f"[inner {w}x{h}]"
    ctx, pg = await open_page(br, w, h)
    try:
        # sleep length popover + slider
        await hover_into(pg, "sleep-length")
        await pg.mouse.click(*(await center(pg, "sleep-length"))[:2]); await pg.wait_for_timeout(400)
        check(f"{tag} sleep-length panel opens", await pg.locator("[data-testid=sleep-length-panel]").is_visible())
        sl = pg.locator("[data-testid=sleep-length-panel] [role=slider]").first
        v0 = await pg.locator("[data-testid=sleep-length-line-value]").inner_text()
        sb = await sl.bounding_box(); await pg.mouse.move(sb["x"] + sb["width"]/2, sb["y"] + sb["height"]/2, steps=5); await pg.wait_for_timeout(200)
        await pg.mouse.click(sb["x"] + sb["width"]/2, sb["y"] + sb["height"]/2)
        await pg.keyboard.press("ArrowRight"); await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(1200)
        v1 = await pg.locator("[data-testid=sleep-length-line-value]").inner_text()
        print(tag, "sleep length", v0, "->", v1)
        check(f"{tag} sleep slider changes length", v0 != v1, (v0, v1))
        check(f"{tag} panel stays open while using slider", (await st(pg))["modal"] == "open", await st(pg))
        # now-sleep-link
        x, y, _ = await center(pg, "now-sleep-word")
        await pg.mouse.move(x, y, steps=8); await pg.mouse.click(x, y); await pg.wait_for_timeout(1500)
        busy = await pg.evaluate("document.querySelector('.hud-bottom').dataset.busy")
        print(tag, "busy after now-sleep", busy, await st(pg))
        check(f"{tag} now-sleep starts countdown (busy=true)", busy == "true", busy)
        await pg.mouse.move(x, y, steps=2)
        if (await st(pg))["modal"] != "open":
            await hover_into(pg, "now-sleep-word")
        await pg.mouse.click(x, y); await pg.wait_for_timeout(1500)
        # wait-button
        await hover_into(pg, "wait-button")
        p0 = await pg.get_attribute("[data-testid=wait-button]", "aria-pressed")
        await pg.mouse.click(*(await center(pg, "wait-button"))[:2]); await pg.wait_for_timeout(400)
        p1 = await pg.get_attribute("[data-testid=wait-button]", "aria-pressed")
        check(f"{tag} wait toggles", p0 != p1, (p0, p1))
        await pg.mouse.click(*(await center(pg, "wait-button"))[:2]); await pg.wait_for_timeout(300)
        # rotate pace menu
        await hover_into(pg, "rotate-pace")
        await pg.mouse.click(*(await center(pg, "rotate-pace"))[:2]); await pg.wait_for_timeout(400)
        check(f"{tag} rotate pace menu opens", await pg.locator("[data-testid=rotate-pace-menu]").is_visible())
        btns = pg.locator("[data-testid=rotate-pace-menu] button")
        n = await btns.count(); tgt = btns.nth(n - 1)
        tb = await tgt.bounding_box(); await pg.mouse.move(tb["x"] + tb["width"]/2, tb["y"] + tb["height"]/2, steps=6)
        await pg.mouse.click(tb["x"] + tb["width"]/2, tb["y"] + tb["height"]/2); await pg.wait_for_timeout(400)
        pv = await pg.locator("[data-testid=rotate-pace-value]").inner_text()
        print(tag, "pace now", pv)
        check(f"{tag} pace changed & panel open", (await st(pg))["modal"] == "open", await st(pg))
        # rotate toggle
        await hover_into(pg, "rotate-button")
        await pg.mouse.click(*(await center(pg, "rotate-button"))[:2]); await pg.wait_for_timeout(600)
        r1 = await pg.get_attribute("[data-testid=rotate-button]", "aria-pressed")
        check(f"{tag} rotate turns on", r1 == "true", r1)
        if (await st(pg))["modal"] != "open": await hover_into(pg, "rotate-button")
        await pg.mouse.click(*(await center(pg, "rotate-button"))[:2]); await pg.wait_for_timeout(600)
        check(f"{tag} rotate turns off", await pg.get_attribute("[data-testid=rotate-button]", "aria-pressed") == "false")
        # full screen
        await hover_into(pg, "keep-button")
        await pg.mouse.click(*(await center(pg, "keep-button"))[:2]); await pg.wait_for_timeout(800)
        fs = await pg.evaluate("!!document.fullscreenElement")
        print(tag, "fullscreen", fs, await pg.get_attribute("[data-testid=keep-button]", "aria-pressed"))
        check(f"{tag} full screen toggles", fs or await pg.get_attribute("[data-testid=keep-button]", "aria-pressed") == "true")
        if fs: await pg.evaluate("document.exitFullscreen()"); await pg.wait_for_timeout(600)
        # alarm
        await hover_into(pg, "awake-button")
        await pg.mouse.click(*(await center(pg, "awake-button"))[:2]); await pg.wait_for_timeout(400)
        check(f"{tag} alarm panel opens", await pg.locator("[data-testid=awake-alarm-panel]").is_visible())
        ix, iy, _ = await center(pg, "awake-alarm-input")
        await pg.mouse.move(ix, iy, steps=6); await pg.mouse.click(ix - 30, iy); await pg.wait_for_timeout(200)
        # move mouse out while typing
        await pg.mouse.move(ix, 60, steps=3)
        await pg.keyboard.type("0730"); await pg.keyboard.type("AM"); await pg.wait_for_timeout(1500)
        s = await st(pg); print(tag, "after typing with mouse outside", s)
        check(f"{tag} typing in alarm input w/ mouse outside keeps panel open", s["modal"] == "open", s)
        av = await pg.locator("[data-testid=awake-alarm-input]").input_value()
        print(tag, "alarm value", av)
        check(f"{tag} alarm set", av == "07:30", av)
        # blur and move out: does it close eventually?
        await pg.mouse.move(ix, iy, steps=4); await pg.wait_for_timeout(200)
        await pg.mouse.move(ix, 60, steps=3); await pg.evaluate("document.activeElement.blur()"); await pg.wait_for_timeout(1500)
        s = await st(pg); print(tag, "after blur & leave", s)
        await pg.wait_for_timeout(1000)
        s = await st(pg); print(tag, "after blur & leave+1s", s)
        # stuck-open check: focus input, leave, blur without re-entering
        await hover_into(pg, "awake-alarm-line")
        await pg.mouse.click(*(await center(pg, "awake-alarm-line"))[:2]); await pg.wait_for_timeout(300)
        if not await pg.locator("[data-testid=awake-alarm-input]").is_visible():
            await pg.mouse.click(*(await center(pg, "awake-alarm-line"))[:2]); await pg.wait_for_timeout(300)
        ix, iy, _ = await center(pg, "awake-alarm-input")
        await pg.mouse.click(ix - 30, iy); await pg.wait_for_timeout(100)
        await pg.mouse.move(ix, 60, steps=3); await pg.wait_for_timeout(800)
        await pg.evaluate("document.activeElement.blur()"); await pg.wait_for_timeout(2000)
        s = await st(pg); print(tag, "stuck check: focused->leave->blur (no re-enter) after 2s", s)
        check(f"{tag} [info] panel closes after blur without re-entering", s["modal"] == "closed", s)
        # clear alarm
        await hover_into(pg, "awake-alarm-line")
        if await pg.locator("[data-testid=awake-alarm-clear]").count() == 0:
            await pg.mouse.click(*(await center(pg, "awake-alarm-line"))[:2]); await pg.wait_for_timeout(300)
        if await pg.locator("[data-testid=awake-alarm-clear]").count():
            await pg.mouse.click(*(await center(pg, "awake-alarm-clear"))[:2]); await pg.wait_for_timeout(300)
        # override
        await park(pg)
        await hover_into(pg, "override-button")
        await pg.mouse.click(*(await center(pg, "override-button"))[:2]); await pg.wait_for_timeout(1500)
        check(f"{tag} override screen shows", await pg.locator("[data-testid=override-screen]").is_visible())
        await pg.screenshot(path="/app/tests/out_r312_override.jpg", quality=40)
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(1200)
        check(f"{tag} Esc exits override", await pg.locator("[data-testid=override-screen]").count() == 0)
        # Esc closes options
        await hover_into(pg, "wait-button")
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(600)
        s = await st(pg); print(tag, "after Esc with mouse in panel", s)
        check(f"{tag} Esc closes options", s["modal"] == "closed", s)
        await park(pg)
        # keyboard
        await pg.evaluate("document.querySelector('[data-testid=modal-options-link]').focus()")
        await pg.keyboard.press("Enter"); await pg.wait_for_timeout(400)
        k1 = (await st(pg))["modal"]
        await pg.keyboard.press("Enter"); await pg.wait_for_timeout(400)
        k2 = (await st(pg))["modal"]
        check(f"{tag} keyboard Enter toggles open/closed", k1 == "open" and k2 == "closed", (k1, k2))
        # Tab reachability
        await pg.evaluate("document.activeElement.blur()")
        found = False
        for i in range(40):
            await pg.keyboard.press("Tab")
            if await pg.evaluate("document.activeElement?.dataset?.testid") == "modal-options-link": found = True; break
        check(f"{tag} Tab reaches options link", found, i)
        # S shortcut / B
        await pg.keyboard.press("s"); await pg.wait_for_timeout(1500)
        print(tag, "after S: override?", await pg.locator("[data-testid=override-screen]").count(), "secret", await pg.evaluate("window.__secretHour"))
        await pg.keyboard.press("b"); await pg.wait_for_timeout(1500)
        b = await pg.evaluate("window.__beatOn === true")
        check(f"{tag} B turns beat on", b, b)
        await pg.keyboard.press("b")
        check(f"{tag} no page errors", not pg._errs, pg._errs)
    finally:
        await ctx.close()

async def touch_suite(br):
    tag = "[touch 390x844]"
    ctx, pg = await open_page(br, 390, 844, touch=True)
    try:
        await pg.tap("[data-testid=modal-options-link]"); await pg.wait_for_timeout(500)
        s1 = await st(pg); check(f"{tag} tap opens", s1["modal"] == "open", s1)
        check(f"{tag} about hidden on open", not s1["aboutVis"] or s1["aboutOp"] == "0", s1)
        await pg.wait_for_timeout(1500)
        s1b = await st(pg); check(f"{tag} stays open (no hover close)", s1b["modal"] == "open", s1b)
        await pg.screenshot(path="/app/tests/out_r312_390_open.jpg", quality=40)
        await pg.tap("[data-testid=modal-options-link]"); await pg.wait_for_timeout(500)
        s2 = await st(pg); check(f"{tag} tap again closes", s2["modal"] == "closed", s2)
        await pg.tap("[data-testid=modal-options-link]"); await pg.wait_for_timeout(500)
        await pg.tap("[data-testid=wait-button]"); await pg.wait_for_timeout(400)
        check(f"{tag} tap inside panel keeps open", (await st(pg))["modal"] == "open")
        await pg.tap("[data-testid=wait-button]"); await pg.wait_for_timeout(400)
        await pg.touchscreen.tap(195, 200); await pg.wait_for_timeout(600)
        s3 = await st(pg); check(f"{tag} tap outside closes", s3["modal"] == "closed", s3)
        check(f"{tag} no page errors", not pg._errs, pg._errs)
    finally:
        await ctx.close()

async def main():
    which = sys.argv[1] if len(sys.argv) > 1 else "all"
    async with async_playwright() as p:
        br = await p.chromium.launch()
        if which in ("all", "mouse"):
            await mouse_suite(br, 1920, 800); await mouse_suite(br, 1440, 900)
        if which in ("all", "inner"): await inner_suite(br)
        if which in ("all", "touch"): await touch_suite(br)
        await br.close()
    f = [n for n, ok in R if not ok]
    print(f"\n{len(R)-len(f)}/{len(R)} passed"); [print("  FAIL", n) for n in f]

asyncio.run(main())
