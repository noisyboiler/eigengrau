# Round 304: "override" in the options panel opens every mode on both sides + secret modes (visit only)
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

async def toggle_override(pg):
    await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(600)
    await pg.click("[data-testid=override-button]"); await pg.wait_for_timeout(500)
    v = await pg.get_attribute("[data-testid=override-button]", "aria-pressed")
    await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(1500)
    return v

async def faded(pg):
    return await pg.evaluate("[...document.querySelectorAll('[data-faded=true],[aria-disabled=true]')].filter(e=>e.offsetParent).map(e=>e.dataset.testid)")

async def list_vis(pg, lst):
    return await pg.evaluate(f"""(()=>{{const e=document.querySelector('[data-testid={lst}] li button'); if(!e) return false; const r=e.getBoundingClientRect(); const s=getComputedStyle(e.closest('nav')); return r.width>0 && s.visibility!=='hidden' && +s.opacity>0.5 && getComputedStyle(e).pointerEvents!=='none';}})()""")

async def ensure_list(pg, btn, lst):
    for _ in range(2):
        if await list_vis(pg, lst): return True
        await pg.click(f"[data-testid={btn}]"); await pg.wait_for_timeout(1200)
    return await list_vis(pg, lst)

async def pick(pg, tid):
    loc = pg.locator(f"[data-testid={tid}]")
    if not await loc.count(): return None
    await loc.first.click(); await pg.wait_for_timeout(1500)
    return (await state(pg))["flash"]

async def layout(b):
    for w, h in [(320, 568), (390, 844), (568, 320), (844, 390), (1024, 768), (1920, 800)]:
        pg = await open_at(b, 0, 0, shift=0, w=w, h=h)
        await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(900)
        r = await pg.evaluate("""() => {
          const bx=e=>e.getBoundingClientRect();
          const o=document.querySelector('[data-testid=override-button]'); const a=bx(o);
          const p=document.querySelector('[data-testid=modal-options-panel]');
          const vis = getComputedStyle(o).visibility!=='hidden' && +getComputedStyle(o).opacity>0.5 && a.width>0;
          const out = a.left<-1||a.right>innerWidth+1||a.top<-1||a.bottom>innerHeight+1;
          const ov=[]; for(const e of p.querySelectorAll('[data-testid], button')){ if(e===o||o.contains(e)||e.contains(o)||!e.offsetParent) continue; const c=bx(e); if(!c.width) continue;
            const x=Math.min(a.right,c.right)-Math.max(a.left,c.left), y=Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top); if(x>1&&y>1) ov.push(e.dataset.testid||e.className);}
          const t=o.querySelector('.ns-sleep'); const lh=parseFloat(getComputedStyle(t).lineHeight)||16;
          return {vis, out, ov, pressed:o.getAttribute('aria-pressed'), lines:Math.round(bx(t).height/lh), r:[a.left,a.top,a.right,a.bottom].map(Math.round), text:o.textContent};
        }""")
        print(w, h, r)
        check(f"[{w}x{h}] override visible, aria-pressed=false", r["vis"] and r["pressed"] == "false" and r["text"] == "override", r)
        check(f"[{w}x{h}] override on-screen", not r["out"], r)
        check(f"[{w}x{h}] override no overlap", not r["ov"], r["ov"])
        check(f"[{w}x{h}] override one line", r["lines"] == 1, r["lines"])
        await pg.screenshot(path=f"/app/tests/out_r304_opts_{w}x{h}.jpg", quality=40, type="jpeg")
        await pg.close()

async def day(b, sun):
    sh = mid_hour_shift(sun["rise"] + 4 * 3600000 - now_ms())
    pg = await open_at(b, 0, 0, shift=sh)
    s = await state(pg); print("day before", s)
    check("[day] before: sides night false", s["sides"] == {"night": False, "morning": True}, s["sides"])
    check("[day] before: sleepless faded", s["sleeplessFaded"] == "true", s["sleeplessFaded"])
    check("[day] override on", await toggle_override(pg) == "true")
    s = await state(pg); print("day after", s)
    check("[day] __sides both true", s["sides"] == {"night": True, "morning": True}, s["sides"])
    f = await faded(pg); check("[day] no faded items", not f, f)
    check("[day] __override true", await pg.evaluate("window.__override") is True)
    print("INFO [day] list visible right after override on: wake", await list_vis(pg, "morning-list"), "night", await list_vis(pg, "mode-list"))
    check("[day] sleepless list opens", await ensure_list(pg, "sleepless-switch-button", "mode-list"))
    f = await faded(pg); check("[day] sleepless list not faded", not f, f)
    check("[day] mayday shows in sleepless list", await pg.locator("[data-testid=mode-list] [data-testid=mode-list-item-mayday]").count() == 1)
    fl = await pick(pg, "mode-list-item-dream"); check("[day] dream picked", fl == "dream", fl)
    await pg.screenshot(path="/app/tests/out_r304_day_dream.jpg", quality=40, type="jpeg")
    await ensure_list(pg, "sleepless-switch-button", "mode-list")
    fl = await pick(pg, "mode-list-item-mayday"); check("[day] mayday picked (sleepless list)", fl == "mayday", fl)
    await pg.wait_for_timeout(1500); fl = (await state(pg))["flash"]; check("[day] mayday stays", fl == "mayday", fl)
    # wakened side
    await pg.click("[data-testid=morning-switch-button]"); await pg.wait_for_timeout(1500)
    ok = await ensure_list(pg, "morning-switch-button", "morning-list")
    s = await state(pg); print("after wakened", s["flash"], s["morningList"])
    check("[day] wakened switch works", ok and s["morningList"], s)
    fl = await pick(pg, "mode-list-item-stillwater"); check("[day] stillwater picked", fl == "stillwater", fl)
    await ensure_list(pg, "morning-switch-button", "morning-list")
    m = await pg.locator("[data-testid=morning-list] [data-testid=mode-list-item-mayday]").count()
    check("[day] mayday shows in wakened list", m == 1, m)
    # sleepless switch from morning mode
    await pg.click("[data-testid=sleepless-switch-button]"); await pg.wait_for_timeout(1500)
    s = await state(pg); print("sleepless from morning", s["flash"], s["modeList"])
    check("[day] sleepless switch from wakened goes to night side", s["modeList"] and s["modeFaded"] is None, s)
    fl = await pick(pg, "mode-list-item-dream"); check("[day] dream picked again", fl == "dream", fl)
    # override off while on dream -> gentle move to the wakened side
    check("[day] override off", await toggle_override(pg) == "false")
    await pg.wait_for_timeout(1000)
    s = await state(pg); print("day off", s)
    check("[day] off: sides back to sky", s["sides"] == {"night": False, "morning": True}, s["sides"])
    check("[day] off: moved off dream to morning", s["flash"] == "morning", s["flash"])
    check("[day] off: sleepless faded again", s["sleeplessFaded"] == "true", s["sleeplessFaded"])
    check("[day] off: mayday hidden", await pg.locator("[data-testid=mode-list-item-mayday]").count() == 0)
    check("[day] no page errors", not pg._errs, pg._errs)
    # reload: visit only
    await pg.reload(); await pg.wait_for_selector("[data-testid=about-text]", timeout=20000)
    await pg.click("[data-testid=about-text]", force=True); await pg.wait_for_timeout(2500)
    s = await state(pg)
    await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(600)
    ap = await pg.get_attribute("[data-testid=override-button]", "aria-pressed")
    check("[day] reload: override off", ap == "false" and await pg.evaluate("window.__override") is False and s["sides"]["night"] is False, (ap, s["sides"]))
    ls = await pg.evaluate("JSON.stringify(localStorage)+JSON.stringify(sessionStorage)")
    check("[day] override not in storage", "override" not in ls.lower(), ls)
    await pg.close()

async def night(b, sun):
    sh = mid_hour_shift(sun["rise"] - 3 * 3600000 - now_ms())
    pg = await open_at(b, 0, 0, shift=sh)
    s = await state(pg); print("night before", s)
    check("[night] before: sunrise-button", s["sunriseBtn"] and not s["wakenedBtn"], s)
    check("[night] override on", await toggle_override(pg) == "true")
    s = await state(pg); print("night after", s)
    check("[night] after: morning-switch-button 'wakened'", s["wakenedBtn"] and not s["sunriseBtn"] and (await pg.text_content("[data-testid=morning-switch-button]")).strip() == "wakened", s)
    check("[night] __sides both", s["sides"] == {"night": True, "morning": True}, s["sides"])
    f = await faded(pg); check("[night] no faded", not f, f)
    await ensure_list(pg, "sleepless-switch-button", "mode-list")
    fl = await pick(pg, "mode-list-item-mayday"); check("[night] mayday picked", fl == "mayday", fl)
    await pg.click("[data-testid=morning-switch-button]"); await pg.wait_for_timeout(1500)
    ok = await ensure_list(pg, "morning-switch-button", "morning-list")
    check("[night] wakened list opens", ok)
    fl = await pick(pg, "mode-list-item-morning"); check("[night] morning picked", fl == "morning", fl)
    await ensure_list(pg, "morning-switch-button", "morning-list")
    fl = await pick(pg, "mode-list-item-mayday"); check("[night] mayday picked from wakened list", fl == "mayday", fl)
    await pg.click("[data-testid=morning-switch-button]"); await pg.wait_for_timeout(1500)
    await ensure_list(pg, "morning-switch-button", "morning-list")
    fl = await pick(pg, "mode-list-item-stillwater"); check("[night] stillwater picked", fl == "stillwater", fl)
    check("[night] override off", await toggle_override(pg) == "false")
    await pg.wait_for_timeout(1000)
    s = await state(pg); print("night off", s)
    check("[night] off: sunrise-button back", s["sunriseBtn"] and s["sides"] == {"night": True, "morning": False}, s)
    check("[night] off: moved to eigengrau", s["flash"] == "eigengrau", s["flash"])
    check("[night] no page errors", not pg._errs, pg._errs)
    await pg.close()

async def cycle(b, sun, side):
    base = sun["rise"] + 4 * 3600000 if side == "day" else sun["rise"] - 3 * 3600000
    sh = mid_hour_shift(base - now_ms())
    pg = await open_at(b, 0, 0, shift=sh, extra="window.__journeyMs=1200;")
    await toggle_override(pg)
    seen = []
    await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(500)
    await pg.click("[data-testid=rotate-button]")
    await pg.click("[data-testid=modal-options-link]")
    for _ in range(60):
        f = (await state(pg))["flash"]
        if not seen or seen[-1] != f: seen.append(f)
        if await pg.evaluate("window.__journey") is None and len(seen) > 2: break
        await pg.wait_for_timeout(300)
    print(side, "cycle", seen)
    check(f"[cycle {side}] visits dream (sleepless)", "dream" in seen, seen)
    check(f"[cycle {side}] visits morning (wakened)", "morning" in seen, seen)
    check(f"[cycle {side}] no mayday/milkyway", "mayday" not in seen and "milkyway" not in seen, seen)
    check(f"[cycle {side}] no page errors", not pg._errs, pg._errs)
    await pg.close()

async def regress(b, sun):
    # alarm vs cycle exclusivity with override on, S peek suppressed when override (secret open)
    sh = mid_hour_shift(sun["rise"] + 4 * 3600000 - now_ms())
    pg = await open_at(b, 0, 0, shift=sh)
    await toggle_override(pg)
    await pg.keyboard.press("s"); await pg.wait_for_timeout(1100)
    m = await pg.evaluate("(()=>{const e=document.querySelector('[data-testid=mode-list-item-mayday]'); return e && {dis:e.getAttribute('aria-disabled'), note:!!document.querySelector('[data-testid=secret-faded-note]')}})()")
    check("[regress] S with override: mayday not faded, no note", m and m["dis"] is None and not m["note"], m)
    await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(500)
    await pg.click("[data-testid=rotate-button]"); await pg.wait_for_timeout(600)
    check("[regress] cycle on", await pg.get_attribute("[data-testid=rotate-button]", "aria-pressed") == "true")
    await pg.locator("[data-testid=awake-button]").last.click(force=True); await pg.wait_for_timeout(400)
    await pg.fill("[data-testid=awake-alarm-input]", "03:33"); await pg.wait_for_timeout(800)
    await pg.keyboard.press("Escape"); await pg.wait_for_timeout(1000)
    if not await pg.locator("[data-testid=rotate-button]").is_visible():
        await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(500)
    check("[regress] alarm stops cycle", await pg.get_attribute("[data-testid=rotate-button]", "aria-pressed") == "false")
    check("[regress] override still on", await pg.evaluate("window.__override") is True)
    check("[regress] no page errors", not pg._errs, pg._errs)
    await pg.close()

async def main():
    which = sys.argv[1:] or ["layout", "day", "night", "cycle", "regress"]
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await open_at(b, 12, 10)
        sun = await pg.evaluate("window.__sun"); await pg.close()
        if "layout" in which: await layout(b)
        if "day" in which: await day(b, sun)
        if "night" in which: await night(b, sun)
        if "cycle" in which: await cycle(b, sun, "day"); await cycle(b, sun, "night")
        if "regress" in which: await regress(b, sun)
        await b.close()
    print(f"\n{sum(ok for _, ok in R)}/{len(R)} passed")

asyncio.run(main())
