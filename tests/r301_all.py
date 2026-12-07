# Round 301: sunrise bloom, secret hour chime, faded list closes after picking Eigengrau
import asyncio, sys, time
sys.path.insert(0, "/app/tests")
from playwright.async_api import async_playwright
from r298_common import open_at, state, shift_to

R = []
def check(name, ok, info=""):
    R.append((name, ok)); print(("PASS " if ok else "FAIL ") + name, "" if ok else info, flush=True)

def now_ms(): return int(time.time() * 1000)

HID = "Object.defineProperty(document,'visibilityState',{get:()=>window.__hid?'hidden':'visible'});"

async def items_op(pg):
    return await pg.evaluate("""() => [...document.querySelectorAll('[data-testid=morning-list] .ml-item')].map(e=>+(+getComputedStyle(e).opacity).toFixed(3))""")

async def stage_cls(pg):
    return await pg.evaluate("document.querySelector('.stage').className")

async def bloom_run(b, sun, peekit):
    tag = "peek" if peekit else "nopeek"
    target = sun["rise"] - 3600000 - 12000
    pg = await open_at(b, 0, 0, shift=target - now_ms(), extra=HID)
    s = await state(pg)
    check(f"[{tag}] pre-unlock sunrise button", s["sunriseBtn"] and not s["sides"]["morning"], s)
    if peekit:
        await pg.click("[data-testid=sunrise-button]"); await pg.wait_for_timeout(1200)
        s = await state(pg); ops = await items_op(pg)
        check(f"[{tag}] faded wakened list", s["morningFaded"] == "true", s)
        print("faded ops", ops)
        check(f"[{tag}] faded items ~.32", any(abs(o - 0.32) < 0.03 for o in ops), ops)
    # wait for unlock
    for _ in range(60):
        if (await pg.evaluate("window.__sides")).get("morning"): break
        await pg.wait_for_timeout(250)
    t0 = time.time()
    samples = []; bloom_seen = False
    while time.time() - t0 < 11:
        cls = await stage_cls(pg); ops = await items_op(pg) if peekit else []
        samples.append((round(time.time() - t0, 2), "is-bloom" in cls, ops[1] if len(ops) > 1 else None))
        bloom_seen |= "is-bloom" in cls
        await pg.wait_for_timeout(300)
    print(f"[{tag}] samples", samples)
    check(f"[{tag}] is-bloom appeared", bloom_seen, samples[:3])
    on = [t for t, bl, _ in samples if bl]
    if on: check(f"[{tag}] is-bloom lasted ~9s then removed", 7.5 <= on[-1] - on[0] + 0.3 <= 10.5 and not samples[-1][1], (on[0], on[-1]))
    s = await state(pg)
    check(f"[{tag}] wakened button after unlock", s["wakenedBtn"] and not s["sunriseBtn"], s)
    if peekit:
        check(f"[{tag}] morning list not faded after unlock", s["morningList"] and not s["morningFaded"], s)
        vals = [o for _, _, o in samples if o is not None]
        drops = [(a, c) for a, c in zip(vals, vals[1:]) if c < a - 0.02]
        check(f"[{tag}] opacity rises monotonically (no flash)", vals and min(vals) < 0.6 and vals[-1] > 0.97 and not drops, (vals, drops))
        ramp = [t for t, _, o in samples if o is not None and o < 0.97]
        print(f"[{tag}] ramp duration ~", ramp[-1] - ramp[0] if ramp else None)
        await pg.screenshot(path="/app/tests/out_r301_bloom.jpg", quality=40, type="jpeg")
        await pg.click("[data-testid=mode-list-item-morning]"); await pg.wait_for_timeout(1500)
        s = await state(pg)
        check(f"[{tag}] pick good morning after unlock", s["flash"] == "morning", s)
    check(f"[{tag}] no page errors", not pg._errs, pg._errs)
    await pg.close()

async def faded_closes(b, sun):
    # night: rise-3h
    pg = await open_at(b, 0, 0, shift=sun["rise"] - 3 * 3600000 - now_ms())
    s = await state(pg); check("[night] arrival sleepless list", s["modeList"] and s["flash"] == "eigengrau", s)
    await pg.click("[data-testid=sunrise-button]"); await pg.wait_for_timeout(1200)
    s = await state(pg); check("[night] faded wakened peek", s["morningFaded"] == "true", s)
    await pg.click("[data-testid=morning-list-item-eigengrau]"); await pg.wait_for_timeout(1500)
    if await pg.locator("[data-testid=about-text]").count():
        await pg.click("[data-testid=about-text]", force=True); await pg.wait_for_timeout(800)
    s = await state(pg)
    check("[night] faded list closed, sleepless list shown, eig", (not s["morningList"]) and s["modeList"] and not s["modeFaded"] and s["flash"] == "eigengrau", s)
    await pg.screenshot(path="/app/tests/out_r301_night_close.jpg", quality=40, type="jpeg")
    await pg.close()
    # midday
    pg = await open_at(b, 0, 0, shift=sun["rise"] + 4 * 3600000 - now_ms())
    s = await state(pg); check("[midday] arrival morning list", s["morningList"] and not s["morningFaded"], s)
    await pg.click("[data-testid=mode-list-item-morning]"); await pg.wait_for_timeout(1500)
    await pg.click("[data-testid=sleepless-switch-button]"); await pg.wait_for_timeout(1200)
    s = await state(pg); check("[midday] faded sleepless peek", s["modeFaded"] == "true" and not s["morningList"], s)
    await pg.click("[data-testid=mode-list-item-eigengrau]"); await pg.wait_for_timeout(1500)
    if await pg.locator("[data-testid=about-text]").count():
        await pg.click("[data-testid=about-text]", force=True); await pg.wait_for_timeout(800)
    s = await state(pg)
    check("[midday] faded list closed, morning list shown, eig", (not s["modeList"]) and s["morningList"] and not s["morningFaded"] and s["flash"] == "eigengrau", s)
    # midday: picking eig from the open list while on eig keeps list open
    await pg.click("[data-testid=mode-list-item-morning]"); await pg.wait_for_timeout(1500)
    s = await state(pg); check("[midday] good morning still pickable after", s["flash"] == "morning", s)
    check("faded-close no page errors", not pg._errs, pg._errs)
    await pg.close()

async def chime_run(b, mode):
    n = now_ms(); target = (n // 3600000 + 1) * 3600000 - 15000
    extra = HID
    pg = await open_at(b, 0, 0, shift=target - n, extra=extra)
    await pg.mouse.click(960, 400); await pg.wait_for_timeout(300)
    if mode == "pause":
        await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(500)
        await pg.click("[data-testid=wait-button]"); await pg.wait_for_timeout(500)
        print("muted", await pg.evaluate("window.__muted"))
    elif mode == "alarm":
        await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(500)
        await pg.locator("[data-testid=awake-button]").last.click(force=True); await pg.wait_for_timeout(400)
        await pg.fill("[data-testid=awake-alarm-input]", "03:33"); await pg.wait_for_timeout(500)
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(500)
        print("alarmWaiting", await pg.evaluate("window.__alarmWaiting"))
    elif mode == "hidden":
        await pg.evaluate("window.__hid=true; document.dispatchEvent(new Event('visibilitychange'))")
    pre = await pg.evaluate("({s: window.__secretHour, c: window.__chimes||0, t: new Date(Date.now()+window.__sunShift).toISOString()})")
    print(mode, "pre", pre)
    check(f"[chime {mode}] secret off before hour", pre["s"] is False and pre["c"] == 0, pre)
    for _ in range(60):
        if await pg.evaluate("window.__secretHour"): break
        await pg.wait_for_timeout(500)
    await pg.wait_for_timeout(3000)
    st = await pg.evaluate("({s: window.__secretHour, c: window.__chimes||0})")
    exp = 1 if mode == "normal" else 0
    check(f"[chime {mode}] secret hour on, chimes == {exp}", st["s"] is True and st["c"] == exp, st)
    if mode == "normal":
        ml = await pg.evaluate("[...document.querySelectorAll('.ml-secret')].map(e=>e.dataset.testid)")
        check("[chime normal] secret modes in list during hour", len(ml) > 0, ml)
        await pg.wait_for_timeout(5000)
        c = await pg.evaluate("window.__chimes")
        check("[chime normal] still exactly 1 after 8s", c == 1, c)
    check(f"[chime {mode}] no page errors", not pg._errs, pg._errs)
    await pg.close()

async def main():
    which = sys.argv[1] if len(sys.argv) > 1 else "all"
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await open_at(b, 12, 10)
        sun = await pg.evaluate("window.__sun"); print("sun", sun, "shift", await pg.evaluate("window.__sunShift"))
        await pg.close()
        if which in ("all", "bloom"):
            await bloom_run(b, sun, True)
            await bloom_run(b, sun, False)
        if which in ("all", "close"):
            await faded_closes(b, sun)
        if which in ("all", "chime"):
            for m in (sys.argv[2:] or ("normal", "pause", "alarm", "hidden")):
                await chime_run(b, m)
        await b.close()
    print(f"\n{sum(ok for _, ok in R)}/{len(R)} passed")

asyncio.run(main())
