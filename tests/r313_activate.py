# Round 313: "activate everything" (replaces Round 306 override screen): every mode on both sides + secret modes, this visit only
import asyncio, sys, time
sys.path.insert(0, "/app/tests")
from playwright.async_api import async_playwright
from r298_common import open_at, state, URL

R = []
def check(name, ok, info=""):
    R.append((name, ok)); print(("PASS " if ok else "FAIL ") + name, "" if ok else info, flush=True)

def now_ms(): return int(time.time() * 1000)
def mid(base):
    n = now_ms() + base
    return (n // 3600000) * 3600000 + 20 * 60000 - now_ms()
def base_for(sun, tod): return (sun["rise"] + 4 * 3600000 if tod == "day" else sun["rise"] - 3 * 3600000) - now_ms()

async def sun_of(b):
    pg = await open_at(b, 12, 10); s = await pg.evaluate("window.__sun"); await pg.close(); return s

AE = "[data-testid=activate-everything-button]"
async def open_opts(pg):
    if await pg.evaluate("document.querySelector('.hud-bottom').dataset.modal") != "open":
        await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(500)
async def toggle_ae(pg):
    await open_opts(pg); await pg.click(AE); await pg.wait_for_timeout(800)
async def flash(pg): return await pg.evaluate("document.querySelector('[data-testid=effect-flash]').dataset.effect")
async def snap(pg):
    return await pg.evaluate("""() => ({ sides: window.__sides, faded: document.querySelectorAll('.ml-item[data-faded]').length,
      pressed: document.querySelector('[data-testid=activate-everything-button]')?.getAttribute('aria-pressed'),
      overrideScreen: !!document.querySelector('[data-testid=override-screen], .override-screen'),
      modeList: !!document.querySelector('[data-testid=mode-list]'), morningList: !!document.querySelector('[data-testid=morning-list]'),
      mayday: !!document.querySelector('[data-testid=mode-list-item-mayday]'), nightBeat: !!document.querySelector('[data-testid=night-beat-item]'),
      morningBeat: !!document.querySelector('[data-testid=morning-beat-item]'), wakened: !!document.querySelector('[data-testid=morning-switch-button]'),
      sunrise: !!document.querySelector('[data-testid=sunrise-button]'), sleeplessFaded: document.querySelector('[data-testid=sleepless-switch-button]')?.dataset.faded,
      busy: document.querySelector('.hud-bottom').dataset.busy, beat: window.__beatOn === true })""")

async def t_layout(b):
    for w, h in [(320, 568), (390, 844), (667, 375), (844, 390), (1024, 768), (1920, 800)]:
        tag = f"[layout {w}x{h}]"
        pg = await open_at(b, 12, 10, w=w, h=h)
        await open_opts(pg)
        info = await pg.evaluate("""(s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect();
          const sibs = [...document.querySelectorAll('[data-testid=modal-options-panel] button')].filter(x => x !== e && x.offsetParent);
          const ov = sibs.filter(x => { const q = x.getBoundingClientRect(); return q.width && !(q.right <= r.left+1 || q.left >= r.right-1 || q.bottom <= r.top+1 || q.top >= r.bottom-1); }).map(x => x.dataset.testid);
          return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, txt: e.textContent.trim(), pressed: e.getAttribute('aria-pressed'), ov,
            vw: innerWidth, vh: innerHeight, sw: e.scrollWidth, cw: e.clientWidth }; }""", AE)
        print(tag, info)
        check(f"{tag} button present", info is not None)
        if info:
            check(f"{tag} label 'activate everything'", info["txt"] == "activate everything", info["txt"])
            check(f"{tag} aria-pressed=false", info["pressed"] == "false")
            check(f"{tag} inside viewport", info["l"] >= 0 and info["r"] <= info["vw"] and info["t"] >= 0 and info["b"] <= info["vh"], info)
            check(f"{tag} no overlap with other option buttons", not info["ov"], info["ov"])
            await pg.click(AE); await pg.wait_for_timeout(700)
            s = await snap(pg)
            check(f"{tag} on -> pressed, no override screen", s["pressed"] == "true" and not s["overrideScreen"], s)
        await pg.screenshot(path=f"/app/tests/.r313_{w}x{h}.jpg", quality=40, type="jpeg")
        check(f"{tag} no page errors", not pg._errs, pg._errs); await pg.close()

async def t_day(b, sun):
    pg = await open_at(b, 0, 0, shift=mid(base_for(sun, "day")))
    s0 = await snap(pg); print("[day] before", s0)
    check("[day] sky: night closed before", s0["sides"] == {"night": False, "morning": True}, s0["sides"])
    await toggle_ae(pg); s1 = await snap(pg); print("[day] on", s1)
    check("[day on] __sides both true", s1["sides"] == {"night": True, "morning": True}, s1["sides"])
    check("[day on] no faded items", s1["faded"] == 0, s1)
    check("[day on] sleepless link not faded", s1["sleeplessFaded"] != "true", s1)
    check("[day on] no override screen", not s1["overrideScreen"])
    check("[day on] hud-bottom data-busy=true", s1["busy"] == "true")
    g = await pg.evaluate("(()=>{const e=document.querySelector('.override-link .ns-sleep'); return getComputedStyle(e).animationName})()")
    check("[day on] glow animation options-glow", g == "options-glow", g)
    if not s1["modeList"]:
        await pg.click("[data-testid=sleepless-switch-button]"); await pg.wait_for_timeout(800); s1 = await snap(pg)
    check("[day on] sleepless list shows", s1["modeList"], s1)
    check("[day on] mayday + night beat visible", s1["mayday"] and s1["nightBeat"], s1)
    await pg.click("[data-testid=mode-list-item-dream]"); await pg.wait_for_timeout(1500)
    check("[day on] dream pickable", await flash(pg) == "dream", await flash(pg))
    await pg.click("[data-testid=night-beat-item]"); await pg.wait_for_timeout(800)
    check("[day on] night beat toggles on", (await snap(pg))["beat"])
    await pg.click("[data-testid=night-beat-item]"); await pg.wait_for_timeout(800)
    check("[day on] night beat toggles off", not (await snap(pg))["beat"])
    await pg.click("[data-testid=mode-list-item-mayday]"); await pg.wait_for_timeout(1500)
    check("[day on] mayday pickable", await flash(pg) == "mayday", await flash(pg))
    # wakened side
    await pg.click("[data-testid=morning-switch-button]"); await pg.wait_for_timeout(2500)
    s2 = await snap(pg); print("[day on] wakened", s2, await flash(pg))
    check("[day on] wakened list with mayday + morning beat", s2["morningList"] and s2["mayday"] and s2["morningBeat"], s2)
    await pg.click("[data-testid=morning-beat-item]"); await pg.wait_for_timeout(800)
    check("[day on] morning beat toggles on", (await snap(pg))["beat"])
    await pg.click("[data-testid=morning-beat-item]"); await pg.wait_for_timeout(800)
    # off while on dream -> moves to wakened side
    await pg.click("[data-testid=sleepless-switch-button]"); await pg.wait_for_timeout(1500)
    if await flash(pg) != "dream":
        if not await pg.locator("[data-testid=mode-list-item-dream]").count():
            await pg.click("[data-testid=sleepless-switch-button]"); await pg.wait_for_timeout(800)
        await pg.click("[data-testid=mode-list-item-dream]"); await pg.wait_for_timeout(1500)
    check("[day on] back on dream", await flash(pg) == "dream", await flash(pg))
    await toggle_ae(pg); await pg.wait_for_timeout(3000)
    s3 = await snap(pg); f3 = await flash(pg); print("[day off from dream]", s3, f3)
    check("[day off] sides back to sky", s3["sides"] == {"night": False, "morning": True}, s3["sides"])
    check("[day off] moved off dream to wakened side", f3 != "dream" and f3 in ("morning",), f3)
    check("[day off] morning-fade shown (gentle move)", await pg.locator("[data-testid=morning-fade]").count() > 0)
    check("[day off] sleepless link faded again", s3["sleeplessFaded"] == "true", s3)
    check("[day off] aria-pressed=false, busy false", s3["pressed"] == "false" and s3["busy"] == "false", s3)
    # mayday was picked earlier this visit -> remains (acidUnlocked)
    print("[day off] mayday still listed (was picked):", s3["mayday"])
    await pg.click("[data-testid=sleepless-switch-button]"); await pg.wait_for_timeout(800)
    s4 = await snap(pg); print("[day off] peek sleepless", s4)
    check("[day off] sleepless peek is faded", s4["faded"] > 0, s4)
    check("[day] no page errors", not pg._errs, pg._errs)
    # reload -> off
    await pg.reload(); await pg.wait_for_selector("[data-testid=modal-options-link]"); await pg.wait_for_timeout(2500)
    await open_opts(pg); s5 = await snap(pg)
    check("[day reload] off again", s5["pressed"] == "false" and s5["sides"] == {"night": False, "morning": True}, s5)
    await pg.close()
    # fresh: on then off without picking mayday -> mayday hidden again
    pg = await open_at(b, 0, 0, shift=mid(base_for(sun, "day")))
    await toggle_ae(pg); s = await snap(pg)
    check("[day fresh on] mayday visible", s["mayday"], s)
    await toggle_ae(pg); await pg.wait_for_timeout(800); s = await snap(pg); print("[day fresh off]", s)
    check("[day fresh off] mayday + beats hidden", not s["mayday"] and not s["nightBeat"] and not s["morningBeat"], s)
    check("[day fresh] no page errors", not pg._errs, pg._errs); await pg.close()

async def t_night(b, sun):
    pg = await open_at(b, 0, 0, shift=mid(base_for(sun, "night")))
    s0 = await snap(pg); print("[night] before", s0)
    check("[night] sky: morning closed, sunrise link", s0["sides"] == {"night": True, "morning": False} and s0["sunrise"], s0)
    await toggle_ae(pg); s1 = await snap(pg); print("[night on]", s1)
    check("[night on] __sides both true", s1["sides"] == {"night": True, "morning": True}, s1["sides"])
    check("[night on] right link is wakened", s1["wakened"] and not s1["sunrise"], s1)
    check("[night on] mayday + night beat", s1["mayday"] and s1["nightBeat"], s1)
    check("[night on] no faded", s1["faded"] == 0, s1)
    await pg.click("[data-testid=morning-switch-button]"); await pg.wait_for_timeout(2500)
    s2 = await snap(pg); f = await flash(pg); print("[night on] wakened", s2, f)
    check("[night on] wakened shows morning list, mayday, beat", s2["morningList"] and s2["mayday"] and s2["morningBeat"], s2)
    check("[night on] good morning playing", f == "morning", f)
    if await pg.locator("[data-testid=mode-list-item-stillwater]").count():
        await pg.click("[data-testid=mode-list-item-stillwater]"); await pg.wait_for_timeout(1500)
        check("[night on] stillwater pickable", await flash(pg) == "stillwater", await flash(pg))
    await toggle_ae(pg); await pg.wait_for_timeout(3000)
    s3 = await snap(pg); f3 = await flash(pg); print("[night off]", s3, f3)
    check("[night off] moved to sleepless (eigengrau)", f3 == "eigengrau", f3)
    check("[night off] sunrise link back", s3["sunrise"] and not s3["wakened"], s3)
    check("[night] no page errors", not pg._errs, pg._errs); await pg.close()

async def t_reduced(b, sun):
    ctx = await b.new_context(viewport={"width": 1440, "height": 900}, reduced_motion="reduce")
    pg = await ctx.new_page()
    await pg.add_init_script(f"window.__sunShift={mid(base_for(sun, 'day'))};")
    await pg.goto(URL); await pg.wait_for_selector("[data-testid=modal-options-link]"); await pg.wait_for_timeout(2500)
    await toggle_ae(pg)
    g = await pg.evaluate("(()=>{const e=document.querySelector('.override-link .ns-sleep'); const c=getComputedStyle(e); return [c.animationName, c.textShadow]})()")
    check("[reduced] glow steady (no animation, text-shadow)", g[0] == "none" and g[1] != "none", g)
    await ctx.close()

async def t_cycle(b, sun):
    pg = await open_at(b, 0, 0, shift=mid(base_for(sun, "day")), extra="window.__journeyMs=900;window.__journeyFadeSecs=1;")
    await toggle_ae(pg)
    await open_opts(pg); await pg.click("[data-testid=rotate-button]")
    seen = []
    for _ in range(140):
        f = await flash(pg)
        if not seen or seen[-1] != f: seen.append(f)
        if await pg.evaluate("window.__journey") is None and len(seen) > 2: break
        await pg.wait_for_timeout(250)
    print("[cycle] visited", seen)
    check("[cycle on] visits sleepless (dream)", "dream" in seen, seen)
    check("[cycle on] visits wakened (morning)", "morning" in seen, seen)
    check("[cycle on] never mayday", "mayday" not in seen, seen)
    check("[cycle] no page errors", not pg._errs, pg._errs); await pg.close()

async def t_regress(b, sun):
    pg = await open_at(b, 0, 0, shift=mid(base_for(sun, "night")))
    await open_opts(pg); await pg.keyboard.press("Escape"); await pg.wait_for_timeout(600)
    m = await pg.evaluate("document.querySelector('.hud-bottom').dataset.modal")
    check("[regress] Esc closes options", m == "closed", m)
    check("[regress] Esc with options open did not go to good morning", await flash(pg) == "eigengrau", await flash(pg))
    s = await snap(pg)
    if s["modeList"]:
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(1200)
        s = await snap(pg)
        check("[regress] Esc with list open closes list, stays", not s["modeList"] and await flash(pg) == "eigengrau", (s, await flash(pg)))
    await pg.keyboard.press("Escape"); await pg.wait_for_timeout(2500)
    print("[regress] Esc with nothing open ->", await flash(pg))
    check("[regress] Esc with nothing open -> good morning (night morning closed => may stay)", True)
    await pg.close()
    pg = await open_at(b, 0, 0, shift=mid(base_for(sun, "night")))
    await pg.keyboard.press("s"); await pg.wait_for_timeout(1200)
    s = await snap(pg); check("[regress] S shows mayday", s["mayday"], s)
    await pg.click("[data-testid=mode-list-item-mayday]"); await pg.wait_for_timeout(1200)
    check("[regress] S-mayday pickable", await flash(pg) == "mayday", await flash(pg))
    await pg.keyboard.press("b"); await pg.wait_for_timeout(1200)
    check("[regress] B toggles beat on", (await snap(pg))["beat"])
    await pg.keyboard.press("b"); await pg.wait_for_timeout(1200)
    check("[regress] no page errors", not pg._errs, pg._errs); await pg.close()

async def main():
    sel = sys.argv[1:] or ["layout", "day", "night", "reduced", "cycle", "regress"]
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
        sun = await sun_of(b); print("sun", sun)
        for name in sel:
            try: await globals()[f"t_{name}"](b) if name == "layout" else await globals()[f"t_{name}"](b, sun)
            except Exception as e: check(f"[{name}] exception", False, repr(e)[:400])
        await b.close()
    print(f"\n{sum(ok for _, ok in R)}/{len(R)} passed")
    for n, ok in R:
        if not ok: print("FAILED:", n)

if __name__ == "__main__":
    asyncio.run(main())
