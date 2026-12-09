# Round 318: sleepless / sunrise / wakened side lists open on mouse hover (160ms intent), stay open; tap still toggles
import asyncio, sys, time
sys.path.insert(0, "/app/tests")
from playwright.async_api import async_playwright
from r298_common import URL
from r313_activate import sun_of, mid, base_for, check, R

def now_ms(): return int(time.time() * 1000)

async def open_pg(b, shift, w=1440, h=900, touch=False, dismiss=True):
    ctx = await b.new_context(viewport={"width": w, "height": h}, has_touch=touch, is_mobile=touch)
    pg = await ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.add_init_script(f"window.__sunShift={shift};window.__sunTick=500;")
    await pg.goto(URL); await pg.wait_for_selector("[data-testid=about-text]", timeout=20000)
    if dismiss:
        if touch: await pg.tap("[data-testid=about-text]")
        else: await pg.click("[data-testid=about-text]", force=True)
    await pg.wait_for_timeout(3200); pg._errs = errs; pg._ctx = ctx
    return pg

async def st(pg):
    return await pg.evaluate("""() => { const v = (s) => { const e = document.querySelector(s); if (!e || e.offsetParent === null) return false; for (let x = e.querySelector('ul') || e; x; x = x.parentElement) { const c = getComputedStyle(x); if (c.visibility === 'hidden' || c.opacity === '0') return false; } return true; };
      const ae = (t) => document.querySelector(`[data-testid=${t}]`)?.getAttribute('aria-expanded');
      return { night: v('[data-testid=side-night] [data-testid=mode-list]'), morning: v('[data-testid=morning-list]'), opts: document.querySelector('.stage').classList.contains('is-opts'),
        faded: [...document.querySelectorAll('.ml-item[data-faded]')].filter(e => e.offsetParent).length,
        notes: [...document.querySelectorAll('.ml-faded-note')].filter(e => e.offsetParent).map(e => e.textContent),
        sl: ae('sleepless-switch-button'), sr: ae('sunrise-button'), wk: ae('morning-switch-button'),
        hasSunrise: !!document.querySelector('[data-testid=sunrise-button]'), hasWakened: !!document.querySelector('[data-testid=morning-switch-button]'),
        flash: document.querySelector('[data-testid=effect-flash]').dataset.effect, sides: window.__sides,
        mayday: v('[data-testid=mode-list-item-mayday]') }; }""")

async def ctr(pg, tid):
    b = await pg.locator(f"[data-testid={tid}]").first.bounding_box()
    return b["x"] + b["width"] / 2, b["y"] + b["height"] / 2

PARK = (700, 600)
async def park(pg, ms=300): await pg.mouse.move(*PARK, steps=3); await pg.wait_for_timeout(ms)

async def close_all(pg):
    await park(pg, 100)
    for _ in range(2):
        if (await st(pg))["opts"]: await pg.keyboard.press("Escape"); await pg.wait_for_timeout(500)

async def hover(pg, tid, poll=True):
    x, y = await ctr(pg, tid)
    await pg.mouse.move(x, y, steps=4); t0 = time.time()
    return x, y, t0

async def wait_open(pg, key, limit=1200):
    t0 = time.time()
    while (time.time() - t0) * 1000 < limit:
        s = await st(pg)
        if s[key] and s["opts"]: return int((time.time() - t0) * 1000), s
        await pg.wait_for_timeout(40)
    return None, await st(pg)

async def t_night(b, sun):
    tag = "[night rise-4h]"
    pg = await open_pg(b, mid(sun["rise"] - 4 * 3600000 - now_ms()))
    s = await st(pg); print(tag, "start", s)
    check(f"{tag} sky night open, morning closed (sunrise link)", s["sides"] == {"night": True, "morning": False} and s["hasSunrise"], s)
    await close_all(pg); s = await st(pg); check(f"{tag} closed after Esc", not s["opts"], s)
    # hover sleepless opens own list
    await hover(pg, "sleepless-switch-button"); t, s = await wait_open(pg, "night")
    print(tag, "sleepless hover opened in ms", t, s)
    check(f"{tag} hover sleepless opens night list <=0.5s", t is not None and t <= 600 and not s["morning"], (t, s))
    check(f"{tag} sleepless aria-expanded true", s["sl"] == "true", s)
    await park(pg, 1500); s = await st(pg)
    check(f"{tag} night list stays open after mouse leaves", s["night"] and s["opts"], s)
    # hover sunrise: faded wakened + note
    await hover(pg, "sunrise-button"); t, s = await wait_open(pg, "morning")
    print(tag, "sunrise hover", t, s)
    check(f"{tag} hover sunrise switches to faded wakened list", t is not None and s["morning"] and not s["night"], (t, s))
    check(f"{tag} faded items + note 'opens an hour before sunrise'", s["faded"] > 0 and any("sunrise" in n for n in s["notes"]), s)
    check(f"{tag} sunrise aria-expanded true, sleepless false", s["sr"] == "true" and s["sl"] == "false", s)
    await park(pg, 1500); s = await st(pg); check(f"{tag} faded list stays after leave", s["morning"], s)
    # faded item cannot be picked
    fi = pg.locator("[data-testid=morning-list] .ml-item[data-faded]").first
    await fi.click(force=True); await pg.wait_for_timeout(1200); s = await st(pg)
    check(f"{tag} faded item not pickable", s["flash"] == "eigengrau", s)
    # hover back to sleepless switches
    await hover(pg, "sleepless-switch-button"); t, s = await wait_open(pg, "night")
    check(f"{tag} hover sleepless switches back", t is not None and not s["morning"], (t, s))
    # click right after hover keeps open
    x, y = await ctr(pg, "sleepless-switch-button"); await pg.mouse.click(x, y); await pg.wait_for_timeout(400)
    s = await st(pg); check(f"{tag} click right after hover keeps open", s["night"] and s["opts"], s)
    await pg.wait_for_timeout(2300); await pg.mouse.click(x, y); await pg.wait_for_timeout(400)
    s = await st(pg); check(f"{tag} later click toggles own list closed", not s["opts"], s)
    await pg.mouse.click(x, y); await pg.wait_for_timeout(400)
    s = await st(pg); check(f"{tag} click again reopens", s["night"] and s["opts"], s)
    # sunrise: click within 2s after hover keeps, later toggles
    await park(pg, 200); await hover(pg, "sunrise-button"); await wait_open(pg, "morning")
    x, y = await ctr(pg, "sunrise-button"); await pg.mouse.click(x, y); await pg.wait_for_timeout(300)
    s = await st(pg); check(f"{tag} sunrise click right after hover keeps faded list", s["morning"], s)
    await pg.wait_for_timeout(2300); await pg.mouse.click(x, y); await pg.wait_for_timeout(400)
    s = await st(pg); check(f"{tag} sunrise later click closes peek", not s["morning"], s)
    # quick pass (<150ms) doesn't open
    await close_all(pg)
    x, y = await ctr(pg, "sunrise-button")
    await pg.mouse.move(x, y, steps=2); await pg.wait_for_timeout(60); await pg.mouse.move(x - 250, y + 200, steps=2)
    await pg.wait_for_timeout(600); s = await st(pg)
    check(f"{tag} quick pass over sunrise (<150ms) does not open", not s["opts"], s)
    x, y = await ctr(pg, "sleepless-switch-button")
    await pg.mouse.move(x, y, steps=2); await pg.wait_for_timeout(60); await pg.mouse.move(x + 250, y + 200, steps=2)
    await pg.wait_for_timeout(600); s = await st(pg)
    check(f"{tag} quick pass over sleepless does not open", not s["opts"], s)
    check(f"{tag} no page errors", not pg._errs, pg._errs); await pg._ctx.close()

async def t_day(b, sun):
    tag = "[day midday]"
    pg = await open_pg(b, mid(base_for(sun, "day")))
    s = await st(pg); print(tag, "start", s)
    check(f"{tag} sky night closed", s["sides"] == {"night": False, "morning": True}, s)
    await close_all(pg)
    await hover(pg, "sleepless-switch-button"); t, s = await wait_open(pg, "night"); print(tag, "sleepless", t, s)
    check(f"{tag} hover faded sleepless opens faded list", t is not None and t <= 600 and s["faded"] > 0 and not s["morning"], (t, s))
    check(f"{tag} note 'opens an hour before sunset'", any("sunset" in n for n in s["notes"]), s)
    check(f"{tag} sleepless aria-expanded true", s["sl"] == "true", s)
    await park(pg, 1500); s = await st(pg); check(f"{tag} stays open after leave", s["night"], s)
    await pg.locator("[data-testid=side-night] .ml-item[data-faded]").first.click(force=True); await pg.wait_for_timeout(1200)
    s = await st(pg); check(f"{tag} faded item not pickable", s["flash"] == "eigengrau", s)
    # hover wakened switches
    await hover(pg, "morning-switch-button"); t, s = await wait_open(pg, "morning"); print(tag, "wakened", t, s)
    check(f"{tag} hover wakened switches to morning list", t is not None and not s["night"] and s["wk"] == "true", (t, s))
    await park(pg, 1500); s = await st(pg); check(f"{tag} wakened list stays", s["morning"] and s["opts"], s)
    # Eigengrau pickable from faded list
    await hover(pg, "sleepless-switch-button"); await wait_open(pg, "night"); await park(pg, 300)
    eig = pg.locator("[data-testid=side-night] [data-testid=mode-list-item-eigengrau]")
    if await eig.count():
        fd = await eig.get_attribute("data-faded")
        check(f"{tag} Eigengrau in faded list not faded", fd is None, fd)
        await eig.click(); await pg.wait_for_timeout(1200); s = await st(pg)
        check(f"{tag} Eigengrau pick closes faded list", not s["night"] or s["faded"] == 0, s)
    else: check(f"{tag} Eigengrau item in faded sleepless list", False)
    # activate secrets with hover
    await close_all(pg)
    x, y = await ctr(pg, "modal-options-link"); await pg.mouse.move(x, y, steps=4); await pg.wait_for_timeout(500)
    ax, ay = await ctr(pg, "activate-everything-button"); await pg.mouse.move(ax, ay, steps=8); await pg.mouse.click(ax, ay); await pg.wait_for_timeout(900)
    await park(pg, 1400)
    await hover(pg, "sleepless-switch-button"); t, s = await wait_open(pg, "night"); print(tag, "AE sleepless", t, s)
    check(f"{tag} AE: hover sleepless shows unfaded list with Mayday", t is not None and s["faded"] == 0 and s["mayday"], (t, s))
    await hover(pg, "morning-switch-button"); t, s = await wait_open(pg, "morning"); print(tag, "AE wakened", t, s)
    check(f"{tag} AE: hover wakened shows unfaded morning list with Mayday", t is not None and s["faded"] == 0 and s["mayday"], (t, s))
    check(f"{tag} no page errors", not pg._errs, pg._errs); await pg._ctx.close()

async def t_both(b, sun):
    tag = "[both rise-30m]"
    pg = await open_pg(b, sun["rise"] - 30 * 60000 - now_ms())
    s = await st(pg); print(tag, "start", s)
    check(f"{tag} both open, wakened link", s["sides"] == {"night": True, "morning": True} and s["hasWakened"], s)
    await close_all(pg)
    await hover(pg, "morning-switch-button"); t, s = await wait_open(pg, "morning"); print(tag, "wakened", t, s)
    check(f"{tag} hover wakened on Eigengrau shows unfaded morning list", t is not None and s["faded"] == 0 and not s["night"] and s["wk"] == "true", (t, s))
    await park(pg, 800); s = await st(pg); check(f"{tag} stays after leave", s["morning"], s)
    await pg.click("[data-testid=morning-list] [data-testid=mode-list-item-morning]"); await pg.wait_for_timeout(3000)
    s = await st(pg); print(tag, "after pick morning", s)
    check(f"{tag} pick good morning moves there", s["flash"] == "morning", s)
    await close_all(pg)
    await hover(pg, "sleepless-switch-button"); t, s = await wait_open(pg, "night"); print(tag, "sleepless from morning", t, s)
    check(f"{tag} hover sleepless from good morning shows night list unfaded", t is not None and s["faded"] == 0 and not s["morning"], (t, s))
    await park(pg, 400)
    await pg.click("[data-testid=side-night] [data-testid=mode-list-item-dream]"); await pg.wait_for_timeout(3000)
    s = await st(pg); print(tag, "after pick dream", s)
    check(f"{tag} pick Insomnia moves there", s["flash"] == "dream", s)
    # later click on wakened (after hover window) switches side as before
    await close_all(pg)
    await hover(pg, "morning-switch-button"); await wait_open(pg, "morning"); await pg.wait_for_timeout(2300)
    x, y = await ctr(pg, "morning-switch-button"); await pg.mouse.click(x, y); await pg.wait_for_timeout(3000)
    s = await st(pg); print(tag, "later click wakened", s)
    check(f"{tag} later click on wakened switches side (good morning)", s["flash"] == "morning", s)
    check(f"{tag} no page errors", not pg._errs, pg._errs); await pg._ctx.close()

async def t_touch(b, sun):
    tag = "[touch 390x844]"
    for tod, sh in [("night", mid(sun["rise"] - 4 * 3600000 - now_ms())), ("day", mid(base_for(sun, "day")))]:
        pg = await open_pg(b, sh, 390, 844, touch=True)
        await pg.wait_for_timeout(300)
        for _ in range(2):
            if (await st(pg))["opts"]: await pg.keyboard.press("Escape"); await pg.wait_for_timeout(500)
        right = "sunrise-button" if tod == "night" else "morning-switch-button"
        await pg.tap("[data-testid=sleepless-switch-button]"); await pg.wait_for_timeout(600); s1 = await st(pg)
        check(f"{tag}[{tod}] tap sleepless opens", s1["night"] and s1["opts"], s1)
        await pg.tap(f"[data-testid={right}]"); await pg.wait_for_timeout(1500); s2 = await st(pg)
        check(f"{tag}[{tod}] tap right link opens its list", s2["morning"] and not s2["night"], s2)
        await pg.wait_for_timeout(2200)
        await pg.tap(f"[data-testid={right}]"); await pg.wait_for_timeout(700); s3 = await st(pg)
        check(f"{tag}[{tod}] tap right again toggles closed", not s3["opts"], s3)
        await pg.screenshot(path=f"/app/tests/.r318_touch_{tod}.jpg", quality=40, type="jpeg")
        check(f"{tag}[{tod}] no page errors", not pg._errs, pg._errs); await pg._ctx.close()

async def t_sundial(b, sun):
    for w, h in [(1920, 800), (1440, 900), (1024, 768), (844, 390)]:
        for name, at in [("rise-2m", sun["rise"] - 120000), ("rise+2m", sun["rise"] + 120000), ("set-2m", sun["set"] - 120000), ("set+2m", sun["set"] + 120000)]:
            tag = f"[sundial {w}x{h} {name}]"
            pg = await open_pg(b, at - now_ms(), w, h)
            await close_all(pg)
            info = await pg.evaluate("""() => { const t = document.querySelector('[data-testid=sky-time-target]'); if (!t) return null; const r = t.getBoundingClientRect();
              const cx = r.left + r.width/2, cy = r.top + r.height/2; const top = document.elementFromPoint(cx, cy);
              const links = ['sleepless-switch-button','sunrise-button','morning-switch-button'].map(id => document.querySelector(`[data-testid=${id}]`)).filter(Boolean)
                .map(e => { const q = e.getBoundingClientRect(); return { id: e.dataset.testid, ov: !(q.right <= r.left || q.left >= r.right || q.bottom <= r.top || q.top >= r.bottom) }; });
              return { cx, cy, w: r.width, h: r.height, top: top?.dataset?.testid || top?.className, links }; }""")
            if not info: check(f"{tag} sky-time-target present", False); await pg._ctx.close(); continue
            await pg.mouse.move(info["cx"], info["cy"], steps=10); await pg.wait_for_timeout(700)
            s = await st(pg); tip = await pg.locator("[data-testid=sky-time]").count()
            ovl = [l["id"] for l in info["links"] if l["ov"]]
            print(tag, "top", info["top"], "overlap", ovl, "tip", tip, "opts", s["opts"])
            check(f"{tag} hovering sun/moon shows sky-time", tip > 0, info)
            check(f"{tag} hovering sun/moon doesn't open a list", not s["opts"], (info["top"], ovl, s))
            await pg._ctx.close()

async def main():
    sel = sys.argv[1:] or ["night", "day", "both", "touch", "sundial"]
    async with async_playwright() as p:
        b = await p.chromium.launch()
        sun = await sun_of(b); print("sun", sun)
        for n in sel:
            try: await globals()[f"t_{n}"](b, sun)
            except Exception as e: check(f"[{n}] exception", False, repr(e)[:400])
        await b.close()
    print(f"\n{sum(ok for _, ok in R)}/{len(R)} passed")
    for n, ok in R:
        if not ok: print("FAILED:", n)

if __name__ == "__main__":
    asyncio.run(main())
