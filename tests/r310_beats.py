# Round 309/310: B beat (audible ramp, works day/night/after about/morning side) + secret modes any time (S, override, hourly)
import asyncio, sys, time
sys.path.insert(0, "/app/tests")
from playwright.async_api import async_playwright
from r298_common import open_at, state, URL

R = []
def check(name, ok, info=""):
    R.append((name, ok)); print(("PASS " if ok else "FAIL ") + name, "" if ok else info, flush=True)

def now_ms(): return int(time.time() * 1000)
def at_hour(base, sec):
    n = now_ms() + base
    return (n // 3600000) * 3600000 + sec * 1000 - now_ms()
def mid(base): return at_hour(base, 20 * 60)

async def gain(pg): return await pg.evaluate("window.__beatGain ? window.__beatGain() : -1")
async def on(pg): return await pg.evaluate("window.__beatOn === true")

async def beat_ramp(pg, tag):
    await pg.keyboard.press("b")
    t0 = time.time()
    samples = {}
    for target in (2, 5, 10):
        await asyncio.sleep(max(0, target - (time.time() - t0)))
        samples[target] = round(await gain(pg), 4)
    ctxst = await pg.evaluate("(window.__audioCtxState||null)")
    print(tag, "gain samples", samples, "beatOn", await on(pg))
    check(f"{tag} __beatOn true after B", await on(pg))
    check(f"{tag} gain@2s 0.015-0.05", 0.015 <= samples[2] <= 0.05, samples)
    check(f"{tag} gain@5s ~0.08", 0.065 <= samples[5] <= 0.1, samples)
    check(f"{tag} gain@10s ~0.11", 0.095 <= samples[10] <= 0.13, samples)
    return samples

async def beat_off(pg, tag):
    g0 = await gain(pg)
    await pg.keyboard.press("b"); await pg.wait_for_timeout(1000)
    check(f"{tag} B again -> __beatOn false", not await on(pg))
    await pg.wait_for_timeout(4500)
    print(tag, "gain after fade", g0, "->", await gain(pg))

async def sun_of(b):
    pg = await open_at(b, 12, 10); s = await pg.evaluate("window.__sun"); await pg.close(); return s

def base_for(sun, tod): return (sun["rise"] + 4 * 3600000 if tod == "day" else sun["rise"] - 3 * 3600000) - now_ms()

async def t_beats(b, sun):
    # night Eigengrau
    pg = await open_at(b, 0, 0, shift=mid(base_for(sun, "night")))
    print("[night] ctx", await pg.evaluate("window.__sides"), (await state(pg))["flash"])
    await beat_ramp(pg, "[night eig]"); await beat_off(pg, "[night eig]")
    check("[night eig] no page errors", not pg._errs, pg._errs); await pg.close()
    # night after about fades (do not dismiss it; click empty edge)
    pg = await b.new_page(viewport={"width": 1440, "height": 900}); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.add_init_script(f"window.__sunShift={mid(base_for(sun, 'night'))};window.__sunTick=500;")
    await pg.goto(URL); await pg.wait_for_selector("[data-testid=about-text]", timeout=20000)
    await pg.mouse.click(8, 450); await pg.wait_for_timeout(22000)
    vis = await pg.evaluate("(()=>{const e=document.querySelector('[data-testid=about-text]'); if(!e) return 'gone'; let o=1,n=e; while(n&&n!==document.body){o*=+getComputedStyle(n).opacity;n=n.parentElement;} return o;})()")
    print("[night after about] about opacity", vis)
    await beat_ramp(pg, "[night after about]"); await beat_off(pg, "[night after about]")
    check("[night after about] no page errors", not errs, errs); await pg.close()
    # day Eigengrau, then switch to good morning while playing
    pg = await open_at(b, 0, 0, shift=mid(base_for(sun, "day")))
    print("[day] sides", await pg.evaluate("window.__sides"), (await state(pg))["flash"])
    await beat_ramp(pg, "[day eig]")
    await pg.click("[data-testid=mode-list-item-morning]"); await pg.wait_for_timeout(6000)
    st = await state(pg); g = await gain(pg)
    print("[day] after switch to morning", st["flash"], "gain", g)
    check("[day eig->morning] now on good morning", st["flash"] == "morning", st["flash"])
    check("[day eig->morning] beat keeps playing", await on(pg) and g > 0.1, g)
    await beat_off(pg, "[day morning]")
    # start fresh on good morning
    await pg.wait_for_timeout(500)
    await beat_ramp(pg, "[day on morning]"); await beat_off(pg, "[day on morning]")
    check("[day] no page errors", not pg._errs, pg._errs); await pg.close()

async def opacity(pg, sel):
    return await pg.evaluate("""(s)=>{const e=document.querySelector(s); if(!e) return null; let o=1,n=e; while(n&&n!==document.body){o*=+getComputedStyle(n).opacity;n=n.parentElement;} return o;}""", sel)

async def t_peek(b, sun, tod):
    tag = f"[S {tod}]"; beat = "night-beat-item" if tod == "night" else "morning-beat-item"
    pg = await open_at(b, 0, 0, shift=mid(base_for(sun, tod)))
    check(f"{tag} not secret hour", await pg.evaluate("window.__secretHour") is False)
    check(f"{tag} mayday hidden before S", await pg.locator("[data-testid=mode-list-item-mayday]").count() == 0)
    await pg.keyboard.press("s"); await pg.wait_for_timeout(4500)  # ml-secret-in fade-in settles
    m = pg.locator("[data-testid=mode-list-item-mayday]")
    cnt = await m.count()
    check(f"{tag} mayday appears", cnt == 1, cnt)
    if cnt:
        ad = await m.get_attribute("aria-disabled"); op = await opacity(pg, "[data-testid=mode-list-item-mayday]")
        body = await pg.evaluate("document.body.innerText")
        check(f"{tag} mayday not faded (no aria-disabled, opacity 1)", ad is None and op is not None and op > 0.98, (ad, op))
        check(f"{tag} no '30 seconds' note", "30 seconds" not in body)
        check(f"{tag} mayday visible", await m.is_visible())
    bi = pg.locator(f"[data-testid={beat}]")
    check(f"{tag} {beat} appears", await bi.count() == 1)
    if await bi.count():
        check(f"{tag} beat item visible", await bi.is_visible())
        await bi.click(); await pg.wait_for_timeout(1500)
        ap = await bi.get_attribute("aria-pressed"); g = await gain(pg)
        check(f"{tag} beat item on -> aria-pressed true, __beatOn", ap == "true" and await on(pg), (ap, g))
        await bi.click(); await pg.wait_for_timeout(800)
        ap = await bi.get_attribute("aria-pressed")
        check(f"{tag} beat item off -> aria-pressed false", ap == "false" and not await on(pg), ap)
    await pg.screenshot(path=f"/app/tests/out_r310_S_{tod}.jpg", quality=40, type="jpeg")
    # S again hides
    await pg.keyboard.press("s"); await pg.wait_for_timeout(1200)
    check(f"{tag} S again hides mayday + beats", await m.count() == 0 and await bi.count() == 0, (await m.count(), await bi.count()))
    # S then Esc hides
    await pg.keyboard.press("s"); await pg.wait_for_timeout(1200)
    shown = await m.count()
    await pg.keyboard.press("Escape"); await pg.wait_for_timeout(1200)
    check(f"{tag} Esc hides", shown == 1 and await pg.locator("[data-testid=mode-list-item-mayday]:visible").count() == 0, shown)
    # reopen list if Esc closed it, then S and pick mayday
    if await pg.locator(f"[data-testid={'mode-list' if tod=='night' else 'morning-list'}]:visible").count() == 0:
        await pg.click(f"[data-testid={'sleepless-switch-button' if tod=='night' else 'morning-switch-button'}]"); await pg.wait_for_timeout(1000)
    await pg.keyboard.press("s"); await pg.wait_for_timeout(1200)
    await pg.click("[data-testid=mode-list-item-mayday]"); await pg.wait_for_timeout(1500)
    f = (await state(pg))["flash"]
    check(f"{tag} mayday picked off the hour", f == "mayday", f)
    await pg.keyboard.press("s"); await pg.wait_for_timeout(1200)
    st = await state(pg)
    print(tag, "after S off with mayday", st["flash"], st["sides"])
    check(f"{tag} mayday stays in list after pick (S off)", await pg.locator("[data-testid=mode-list-item-mayday]").count() == 1)
    check(f"{tag} beats item still there after pick", await bi.count() == 1)
    if tod == "day":
        # by day the list vanishes after picking mayday (wakeUi false, night closed); tap wakened to get it back
        print(tag, "lists after pick:", await pg.evaluate("[...document.querySelectorAll('.hud-modes,.hud-morning')].length"))
        await pg.click("[data-testid=morning-switch-button]"); await pg.wait_for_timeout(2000)
        print(tag, "after wakened tap flash", (await state(pg))["flash"])
        check(f"{tag} after moving to good morning mayday still listed", await pg.locator("[data-testid=mode-list-item-mayday]").count() == 1, (await state(pg))["flash"])
    check(f"{tag} no page errors", not pg._errs, pg._errs); await pg.close()

async def t_override(b, sun, tod):
    tag = f"[override {tod}]"
    pg = await open_at(b, 0, 0, shift=mid(base_for(sun, tod)))
    await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(700)
    await pg.click("[data-testid=override-button]"); await pg.wait_for_timeout(1500)
    items = await pg.evaluate("[...document.querySelectorAll('[data-testid=override-list] button')].map(b=>b.dataset.testid)")
    print(tag, items)
    check(f"{tag} mayday + beat item", "override-item-mayday" in items and "override-beat-item" in items, items)
    await pg.screenshot(path=f"/app/tests/out_r310_override_{tod}.jpg", quality=40, type="jpeg")
    bi = pg.locator("[data-testid=override-beat-item]")
    await bi.click(); await pg.wait_for_timeout(1500)
    check(f"{tag} beat on", await bi.get_attribute("aria-pressed") == "true" and await on(pg))
    check(f"{tag} override stays open after beat tap", await pg.locator("[data-testid=override-screen]").count() == 1)
    await pg.click("[data-testid=override-item-mayday]"); await pg.wait_for_timeout(1500)
    check(f"{tag} mayday picks", (await state(pg))["flash"] == "mayday")
    await bi.click(); await pg.wait_for_timeout(800)
    check(f"{tag} beat off", await bi.get_attribute("aria-pressed") == "false" and not await on(pg))
    await pg.keyboard.press("Escape"); await pg.wait_for_timeout(1200)
    check(f"{tag} Esc exits", await pg.locator("[data-testid=override-screen]").count() == 0)
    await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(700)
    await pg.click("[data-testid=override-button]"); await pg.wait_for_timeout(1200)
    await pg.mouse.click(8, 450); await pg.wait_for_timeout(1200)
    check(f"{tag} tap outside exits", await pg.locator("[data-testid=override-screen]").count() == 0)
    await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(700)
    await pg.click("[data-testid=override-button]"); await pg.wait_for_timeout(1200)
    await pg.click("[data-testid=override-off-button]"); await pg.wait_for_timeout(1200)
    check(f"{tag} off button exits", await pg.locator("[data-testid=override-screen]").count() == 0)
    check(f"{tag} no page errors", not pg._errs, pg._errs); await pg.close()

async def t_hourly(b, sun, tod):
    tag = f"[hourly {tod}]"; beat = "night-beat-item" if tod == "night" else "morning-beat-item"
    base = base_for(sun, tod)
    pg = await open_at(b, 0, 0, shift=at_hour(base, 3600 - 8))  # open_at waits ~2.5s after click
    s0 = await pg.evaluate("window.__secretHour"); c0 = await pg.evaluate("window.__chimes || 0")
    await pg.wait_for_timeout(9000)
    s1 = await pg.evaluate("window.__secretHour"); c1 = await pg.evaluate("window.__chimes || 0")
    print(tag, "secret", s0, "->", s1, "chimes", c0, "->", c1)
    check(f"{tag} secret hour turns on", s0 is False and s1 is True, (s0, s1))
    check(f"{tag} mayday + beats appear", await pg.locator("[data-testid=mode-list-item-mayday]").count() == 1 and await pg.locator(f"[data-testid={beat}]").count() == 1)
    check(f"{tag} chime once", c1 - c0 == 1, (c0, c1))
    await pg.wait_for_timeout(5000)
    check(f"{tag} still one chime", (await pg.evaluate("window.__chimes || 0")) - c0 == 1)
    check(f"{tag} no page errors", not pg._errs, pg._errs); await pg.close()
    # loaded at ~3s after the hour
    pg = await open_at(b, 0, 0, shift=at_hour(base, 3600 + 0))
    s = await pg.evaluate("window.__secretHour")
    check(f"{tag} load ~3s after hour: mayday + beats shown", s is True and await pg.locator("[data-testid=mode-list-item-mayday]").count() == 1 and await pg.locator(f"[data-testid={beat}]").count() == 1, s)
    await pg.close()

async def t_regress(b, sun):
    tag = "[regress]"
    pg = await open_at(b, 0, 0, shift=mid(base_for(sun, "night")))
    m0 = await pg.evaluate("!!window.__muted")
    await pg.keyboard.press("m"); await pg.wait_for_timeout(1000)
    m1 = await pg.evaluate("!!window.__muted")
    await pg.keyboard.press("m"); await pg.wait_for_timeout(1000)
    check(f"{tag} M toggles mute", m0 is False and m1 is True and await pg.evaluate("!!window.__muted") is False, (m0, m1))
    about0 = await pg.locator("[data-testid=about-text]:visible").count()
    await pg.keyboard.press("a"); await pg.wait_for_timeout(2500)
    about1 = await opacity(pg, "[data-testid=about-text]")
    check(f"{tag} A shows about", about1 is not None and about1 > 0.3, (about0, about1))
    await pg.click("[data-testid=about-text]", force=True); await pg.wait_for_timeout(2000)
    await pg.keyboard.type("acid", delay=80); await pg.wait_for_timeout(1500)
    ab = await opacity(pg, "[data-testid=about-text]")
    print(tag, "after typing acid: muted", await pg.evaluate("!!window.__muted"), "beat", await on(pg), "about", ab, "flash", (await state(pg))["flash"])
    check(f"{tag} typing 'acid' no mute/about/beat", not await pg.evaluate("!!window.__muted") and not await on(pg) and (ab is None or ab < 0.3), ab)
    check(f"{tag} no page errors", not pg._errs, pg._errs); await pg.close()

async def main():
    which = sys.argv[1:] or ["beats", "peek", "override", "hourly", "regress"]
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
        sun = await sun_of(b)
        if "beats" in which: await t_beats(b, sun)
        if "peek" in which:
            for tod in ("night", "day"): await t_peek(b, sun, tod)
        if "override" in which:
            for tod in ("night", "day"): await t_override(b, sun, tod)
        if "hourly" in which:
            for tod in ("night", "day"): await t_hourly(b, sun, tod)
        if "regress" in which: await t_regress(b, sun)
        await b.close()
    print(f"\n{sum(ok for _, ok in R)}/{len(R)} passed")

asyncio.run(main())
