# Round 324: braindance secret mode, acid squelch, alarm birds, active secret pill contrast
import asyncio, sys, time
sys.path.insert(0, "/app/tests")
from playwright.async_api import async_playwright
from r298_common import open_at, URL

R = []
def check(name, ok, info=""):
    ok = bool(ok); R.append((name, ok)); print(("PASS " if ok else "FAIL ") + name, "" if ok else info, flush=True)

def now_ms(): return int(time.time() * 1000)
def mid(base):
    n = now_ms() + base
    return (n // 3600000) * 3600000 + 20 * 60000 - now_ms()
def base_for(sun, tod): return (sun["rise"] + 4 * 3600000 if tod == "day" else sun["rise"] - 3 * 3600000) - now_ms()

async def sun_of(b):
    pg = await open_at(b, 12, 10); s = await pg.evaluate("window.__sun"); await pg.close(); return s

AE = "[data-testid=activate-everything-button]"
async def flash(pg): return await pg.evaluate("document.querySelector('[data-testid=effect-flash]')?.dataset.effect")
async def beat(pg): return await pg.evaluate("window.__beatOn === true")
async def items(pg):
    return await pg.evaluate("""() => { const q = (s) => !!document.querySelector(s);
      return { bd: q('.side [data-testid=mode-list-item-braindance]'), bdAny: [...document.querySelectorAll('[data-testid=mode-list-item-braindance]')].map(e=>e.closest('nav')?.dataset.testid),
        mayday: q('[data-testid=mode-list-item-mayday]'), nb: q('[data-testid=night-beat-item]'), mb: q('[data-testid=morning-beat-item]'),
        na: q('[data-testid=night-acid-item]'), ma: q('[data-testid=morning-acid-item]') }; }""")

async def show_list(pg, tod):
    # make sure the list for this side is visible
    sel = "[data-testid=mode-list]" if tod == "night" else "[data-testid=morning-list]"
    if not await pg.evaluate(f"!!document.querySelector('{sel}')"):
        btn = "[data-testid=sleepless-switch-button]" if tod == "night" else "[data-testid=morning-switch-button]"
        await pg.click(btn); await pg.wait_for_timeout(900)

async def t_lists(b, sun):
    for tod in ("night", "day"):
        for how in ("S", "activate"):
            tag = f"[{tod} {how}]"
            pg = await open_at(b, 0, 0, shift=mid(base_for(sun, tod)))
            if how == "S":
                await pg.keyboard.press("s"); await pg.wait_for_timeout(1300)
            else:
                await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(500)
                lbl = (await pg.text_content(AE) or "").strip()
                check(f"{tag} label 'activate secrets'", lbl == "activate secrets", lbl)
                await pg.click(AE); await pg.wait_for_timeout(900)
                await pg.keyboard.press("Escape"); await pg.wait_for_timeout(600)
            await show_list(pg, tod)
            it = await items(pg); print(tag, it)
            check(f"{tag} braindance in .side", it["bd"], it)
            check(f"{tag} mayday shows", it["mayday"], it)
            beatok = it["nb"] if tod == "night" else (it["mb"] or it["nb"])
            acidok = it["na"] if tod == "night" else (it["ma"] or it["na"])
            check(f"{tag} beat + acid items show", beatok and acidok, it)
            await pg.screenshot(path=f"/app/tests/out_r324_{tod}_{how}.jpg", quality=40, type="jpeg")
            if tod == "night" and how == "S":
                await pg.click("[data-testid=mode-list-item-braindance]"); await pg.wait_for_timeout(1500)
                f = await flash(pg); check(f"{tag} pick braindance -> flash braindance", f == "braindance", f)
                check(f"{tag} picking braindance turns on the beat", await beat(pg))
                await show_list(pg, tod)
                await pg.click("[data-testid=mode-list-item-dream]"); await pg.wait_for_timeout(1500)
                check(f"{tag} picking dream -> beat off", not await beat(pg), await flash(pg))
                # B was on already: keeps playing
                await pg.keyboard.press("b"); await pg.wait_for_timeout(1200)
                check(f"{tag} B on", await beat(pg))
                await show_list(pg, tod)
                await pg.click("[data-testid=mode-list-item-braindance]"); await pg.wait_for_timeout(1500)
                await show_list(pg, tod)
                await pg.click("[data-testid=mode-list-item-dream]"); await pg.wait_for_timeout(1500)
                check(f"{tag} B-started beat keeps playing after leaving braindance", await beat(pg))
                # mayday regression
                await show_list(pg, tod)
                await pg.click("[data-testid=mode-list-item-mayday]"); await pg.wait_for_timeout(1500)
                f = await flash(pg); check(f"{tag} mayday pickable", f == "mayday", f)
            if tod == "day" and how == "S":
                await show_list(pg, tod)
                el = await pg.query_selector(".side [data-testid=mode-list-item-braindance]")
                if el:
                    await el.click(); await pg.wait_for_timeout(1500)
                    f = await flash(pg); check(f"{tag} pick braindance by day", f == "braindance" and await beat(pg), f)
            check(f"{tag} no page errors", not pg._errs, pg._errs); await pg.close()

LUM_JS = """async (secs) => {
  const c = document.querySelector('[data-testid=canvas-experience]');
  const o = document.createElement('canvas'); o.width = 64; o.height = 36; const x = o.getContext('2d', {willReadFrequently: true});
  const out = []; const t0 = performance.now(); let prev = null;
  while (performance.now() - t0 < secs * 1000) {
    await new Promise(r => requestAnimationFrame(r));
    x.drawImage(c, 0, 0, 64, 36); const d = x.getImageData(0, 0, 64, 36).data;
    let s = 0, diff = 0; const cur = new Float32Array(64*36);
    for (let i = 0, j = 0; i < d.length; i += 4, j++) { const l = (0.2126*d[i] + 0.7152*d[i+1] + 0.0722*d[i+2]) / 255; s += l; cur[j] = l; if (prev) diff += Math.abs(l - prev[j]); }
    prev = cur;
    out.push([performance.now() - t0, s / cur.length, diff / cur.length]);
  }
  return out;
}"""

def analyse(samples):
    # opposing transitions of >=10% relative luminance (WCAG-ish general flash) per any 1 s window
    lums = [s[1] for s in samples]; ts = [s[0] for s in samples]
    mean = sum(lums) / len(lums)
    ext = []  # turning points
    lo = hi = lums[0]; lo_t = hi_t = ts[0]; dirn = 0; events = []
    for t, l in zip(ts, lums):
        if dirn >= 0:
            if l > hi: hi, hi_t = l, t
            if hi - l >= 0.1 * max(hi, 1e-3) and hi - l > 0.004: events.append(hi_t); dirn = -1; lo, lo_t = l, t
        if dirn < 0:
            if l < lo: lo, lo_t = l, t
            if l - lo >= 0.1 * max(lo, 1e-3) and l - lo > 0.004: events.append(lo_t); dirn = 1; hi, hi_t = l, t
    worst = max([sum(1 for e in events if s <= e < s + 1000) for s in events] or [0])
    return mean, min(lums), max(lums), len(events), worst

def spikes(samples):
    diffs = [s[2] for s in samples[1:]]
    srt = sorted(diffs); med = srt[len(srt)//2]
    thr = max(med * 3, med + 0.004)
    n = 0; last = -1
    for i, dv in enumerate(diffs):
        if dv > thr and i - last > 2: n += 1; last = i
    return n, med, max(diffs)

async def t_flash(b, sun):
    for rm in ("no-preference", "reduce"):
        tag = f"[flash {rm}]"
        pg = await open_at(b, 0, 0, shift=mid(base_for(sun, "night")))
        await pg.emulate_media(reduced_motion=rm)
        await pg.keyboard.press("s"); await pg.wait_for_timeout(1300)
        await show_list(pg, "night")
        await pg.click("[data-testid=mode-list-item-braindance]"); await pg.wait_for_timeout(1500)
        await pg.keyboard.press("Escape"); await pg.mouse.move(700, 450); await pg.wait_for_timeout(4000)
        f = await flash(pg); check(f"{tag} braindance on", f == "braindance", f)
        sm = await pg.evaluate(LUM_JS, 8)
        fps = len(sm) / 8
        mean, mn, mx, ev, worst = analyse(sm)
        n, med, mxd = spikes(sm)
        print(tag, f"fps={fps:.1f} mean={mean:.4f} min={mn:.4f} max={mx:.4f} swing={(mx-mn)/mean*100:.1f}% events={ev} worst/1s={worst} rearrange-spikes={n} ({n/8:.2f}/s) diff med={med:.4f} max={mxd:.4f}")
        check(f"{tag} <=3 opposing >=10% luminance swings in any second", worst <= 3, worst)
        await pg.screenshot(path=f"/app/tests/out_r324_braindance_{rm}.jpg", quality=40, type="jpeg")
        pg._stats = (n / 8, mxd)
        R.append((f"{tag} stats", True)); globals().setdefault("STATS", {})[rm] = (n / 8, mxd, (mx - mn) / mean)
        check(f"{tag} no page errors", not pg._errs, pg._errs); await pg.close()
    S = globals().get("STATS", {})
    if len(S) == 2:
        check("[flash] reduced motion re-arranges less often", S["reduce"][0] < S["no-preference"][0], S)
        check("[flash] reduced motion smaller jumps", S["reduce"][1] < S["no-preference"][1], S)

async def t_acid(b, sun):
    pg = await open_at(b, 0, 0, shift=mid(base_for(sun, "night")))
    await pg.keyboard.type("acid", delay=60); await pg.wait_for_timeout(800)
    s = await pg.evaluate("({sq: window.__squelchOn===true, rave: !!document.querySelector('[data-testid=rave-overlay]')})")
    check("[acid typed] squelch on with rave", s["sq"] and s["rave"], s)
    t0 = time.time(); ended = None
    while time.time() - t0 < 14:
        await asyncio.sleep(0.5)
        s = await pg.evaluate("({sq: window.__squelchOn===true, rave: !!document.querySelector('[data-testid=rave-overlay]')})")
        if not s["rave"]: ended = (time.time() - t0, s["sq"]); break
    print("[acid typed] rave ended at", ended)
    check("[acid typed] rave ends ~8s and squelch off", ended and 5 < ended[0] + 0.8 < 11 and not ended[1], ended)
    # click acid item twice
    await pg.keyboard.press("s"); await pg.wait_for_timeout(1300); await show_list(pg, "night")
    await pg.click("[data-testid=night-acid-item]"); await pg.wait_for_timeout(800)
    on = await pg.evaluate("window.__squelchOn===true")
    st = await pg.evaluate("""() => { const e = document.querySelector('[data-testid=night-acid-item]'); const c = getComputedStyle(e);
      return {pressed: e.getAttribute('aria-pressed'), color: c.color, bg: c.backgroundColor}; }""")
    print("[acid item] pressed style", st)
    check("[acid item] click -> squelch on", on)
    await pg.screenshot(path="/app/tests/out_r324_acid_pressed.jpg", quality=40, type="jpeg")
    await pg.click("[data-testid=night-acid-item]"); await pg.wait_for_timeout(800)
    s = await pg.evaluate("({sq: window.__squelchOn===true, rave: !!document.querySelector('[data-testid=rave-overlay]')})")
    check("[acid item] click again -> rave + squelch off", not s["sq"] and not s["rave"], s)
    # beat pill contrast
    await pg.click("[data-testid=night-beat-item]"); await pg.wait_for_timeout(1500)
    st2 = await pg.evaluate("""() => { const e = document.querySelector('[data-testid=night-beat-item]'); const c = getComputedStyle(e);
      return {pressed: e.getAttribute('aria-pressed'), color: c.color, bg: c.backgroundColor, op: c.opacity}; }""")
    print("[beat item] pressed style", st2)
    def lum(c):
        v = [float(x) for x in c[c.index("(")+1:c.index(")")].split(",")[:3]]
        v = [(x/255)/12.92 if x/255 <= 0.03928 else ((x/255+0.055)/1.055)**2.4 for x in v]
        return 0.2126*v[0]+0.7152*v[1]+0.0722*v[2]
    for nm, x in (("acid", st), ("beat", st2)):
        try:
            L1, L2 = sorted([lum(x["color"]), lum(x["bg"])], reverse=True); cr = (L1+0.05)/(L2+0.05)
        except Exception: cr = 0
        check(f"[{nm} item pressed] dark text on gold pill (contrast >=4.5)", x["pressed"] == "true" and cr >= 4.5, (x, round(cr, 2)))
    await pg.click("[data-testid=night-beat-item]"); await pg.wait_for_timeout(600)
    # pause effects and noise on -> squelch stays off
    await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(500)
    await pg.click("[data-testid=wait-button]"); await pg.wait_for_timeout(600)
    await pg.keyboard.press("Escape"); await pg.wait_for_timeout(600)
    await pg.keyboard.type("acid", delay=60); await pg.wait_for_timeout(900)
    s = await pg.evaluate("({sq: window.__squelchOn===true, rave: !!document.querySelector('[data-testid=rave-overlay]')})")
    check("[acid muted] squelch stays off", not s["sq"], s); print("[acid muted]", s)
    check("[acid] no page errors", not pg._errs, pg._errs); await pg.close()

ALARM_INIT = """(() => { const d = new Date(); const p = (n) => String(n).padStart(2, '0');
  localStorage.setItem('sleep-site-awake-alarm', p(d.getHours()) + ':' + p(d.getMinutes())); window.__awakeScale = 0.05; })();"""

async def wait_minute_safe():
    s = time.localtime().tm_sec
    if s > 35: await asyncio.sleep(62 - s)

async def t_alarm(b, sun):
    for case in ("eig", "chorus"):
        tag = f"[alarm {case}]"
        await wait_minute_safe()
        pg = await open_at(b, 0, 0, shift=mid(base_for(sun, "day")), extra=ALARM_INIT)
        if case == "chorus":
            await show_list(pg, "day")
            el = await pg.query_selector("[data-testid=mode-list-item-chorus]")
            if el: await el.click(); await pg.wait_for_timeout(1500)
            f = await flash(pg); check(f"{tag} on chorus mode", f == "chorus", f)
        await pg.evaluate("window.__alarmNow=true; window.__alarmCheck && window.__alarmCheck()")
        got = None
        for _ in range(20):
            await asyncio.sleep(0.5)
            got = await pg.evaluate("({birds: window.__alarmBirds===true, voices: (window.__alarmBirdVoices ?? window.__chorusVoices)||0, ends: window.__awakeEndsAt||null, fired: window.__alarmFiredAt||null, flash: document.querySelector('[data-testid=effect-flash]')?.dataset.effect})")
            if case == "eig" and got["birds"] and got["voices"] >= 1: break
        print(tag, got)
        if case == "eig":
            check(f"{tag} alarm fired, rise running", got["fired"] and got["ends"], got)
            check(f"{tag} birds on with >=1 chorus voice", got["birds"] and got["voices"] >= 1, got)
            # wait for rise end (scaled) -> birds off
            ends = got["ends"] or 0
            wait = max(0, (ends - now_ms()) / 1000) + 3
            print(tag, "waiting for rise end", round(wait, 1))
            if wait < 60:
                await asyncio.sleep(wait)
                g2 = await pg.evaluate("({birds: window.__alarmBirds===true, ends: window.__awakeEndsAt||null})")
                check(f"{tag} birds stop after rise ends", not g2["birds"] and not g2["ends"], g2)
        else:
            check(f"{tag} alarm fired", got["fired"] and got["ends"], got)
            check(f"{tag} no alarm birds on chorus mode", not got["birds"], got)
        check(f"{tag} no page errors", not pg._errs, pg._errs); await pg.close()

async def t_hourly(b, sun):
    # the secret first 30s of an hour: braindance shows in the hourly reveal
    for tod in ("night", "day"):
        tag = f"[hourly {tod}]"
        n = now_ms() + base_for(sun, tod)
        sh = (n // 3600000 + 1) * 3600000 + 2000 - now_ms() - 7000  # page reaches :00:02 about 7s after load starts
        pg = await open_at(b, 0, 0, shift=sh)
        await pg.wait_for_timeout(4000)
        sec = await pg.evaluate("window.__secretHour")
        await show_list(pg, tod)
        it = await items(pg); print(tag, "secretHour", sec, it)
        check(f"{tag} braindance in hourly reveal", sec and it["bd"], (sec, it))
        check(f"{tag} no page errors", not pg._errs, pg._errs); await pg.close()

async def t_cycle(b, sun):
    pg = await open_at(b, 0, 0, shift=mid(base_for(sun, "night")), extra="window.__journeyMs=1200;")
    await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(500)
    await pg.click(AE); await pg.wait_for_timeout(900)
    await pg.click("[data-testid=rotate-button]")
    seen = []
    for _ in range(80):
        await asyncio.sleep(0.4)
        f = await flash(pg)
        if not seen or seen[-1] != f: seen.append(f)
        if await pg.evaluate("window.__journey === null") and len(seen) > 3: break
    print("[cycle] visited", seen)
    check("[cycle] visits several modes", len(seen) > 8, seen)
    check("[cycle] never visits braindance/mayday", "braindance" not in seen and "mayday" not in seen, seen)
    check("[cycle] no page errors", not pg._errs, pg._errs); await pg.close()

async def t_mutedalarm(b, sun):
    await wait_minute_safe()
    pg = await open_at(b, 0, 0, shift=mid(base_for(sun, "day")), extra=ALARM_INIT)
    await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(500)
    await pg.click("[data-testid=wait-button]"); await pg.wait_for_timeout(600)
    await pg.keyboard.press("Escape"); await pg.wait_for_timeout(500)
    await pg.evaluate("window.__alarmNow=true; window.__alarmCheck && window.__alarmCheck()")
    await pg.wait_for_timeout(3000)
    g = await pg.evaluate("({birds: window.__alarmBirds===true, ends: window.__awakeEndsAt||null})")
    print("[alarm muted]", g)
    check("[alarm muted] no birds while paused", not g["birds"], g)
    await pg.close()

async def t_hover(b, sun):
    # Round 319 hover lists + options rollover regression, with braindance picked from a hovered list
    pg = await open_at(b, 0, 0, shift=mid(base_for(sun, "night")))
    await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(500)
    await pg.click(AE); await pg.wait_for_timeout(900)
    await pg.keyboard.press("Escape"); await pg.wait_for_timeout(500)
    await pg.mouse.move(960, 500, steps=5); await pg.wait_for_timeout(2000)
    vis = lambda s: pg.evaluate("(s) => { const e = document.querySelector(s); if (!e || e.offsetParent === null) return false; for (let x = e.querySelector('ul') || e; x; x = x.parentElement) { const c = getComputedStyle(x); if (c.visibility === 'hidden' || c.opacity === '0') return false; } return true; }", s)
    print("[hover] night list visible at rest after activate (by design r313):", await vis("[data-testid=mode-list]"))
    bb = await pg.locator("[data-testid=sleepless-switch-button]").bounding_box()
    await pg.mouse.move(bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2, steps=4); await pg.wait_for_timeout(600)
    check("[hover] hovering sleepless opens list", await vis("[data-testid=mode-list]"))
    it = await pg.locator("[data-testid=mode-list-item-braindance]").bounding_box()
    check("[hover] braindance in hovered list", it is not None)
    if it:
        await pg.mouse.move(it["x"] + 10, it["y"] + it["height"] / 2, steps=8); await pg.wait_for_timeout(1200)
        check("[hover] list stays open while over the list", await vis("[data-testid=mode-list]"))
        await pg.mouse.click(it["x"] + 10, it["y"] + it["height"] / 2); await pg.wait_for_timeout(1500)
        f = await flash(pg); check("[hover] braindance picked from hover list", f == "braindance" and await beat(pg), f)
    await pg.mouse.move(960, 500, steps=6); await pg.wait_for_timeout(1500)
    check("[hover] list closes after mouse leaves (Round 319)", not await vis("[data-testid=mode-list]"))
    ob = await pg.locator("[data-testid=modal-options-link]").bounding_box()
    await pg.mouse.move(ob["x"] + ob["width"] / 2, ob["y"] + ob["height"] / 2, steps=4); await pg.wait_for_timeout(800)
    m = await pg.evaluate("document.querySelector('.hud-bottom').dataset.modal")
    check("[hover] options opens on rollover", m == "open", m)
    await pg.mouse.move(960, 300, steps=6); await pg.wait_for_timeout(1800)
    m = await pg.evaluate("document.querySelector('.hud-bottom').dataset.modal")
    check("[hover] options closes after leaving", m == "closed", m)
    check("[hover] no page errors", not pg._errs, pg._errs); await pg.close()

async def main():
    sel = sys.argv[1:] or ["lists", "flash", "acid", "alarm"]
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
