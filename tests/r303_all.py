# Round 303: renamed options (cycle modes / pause effects and noise / create a sleep countdown) + S peeks at secret modes
import asyncio, sys, time
sys.path.insert(0, "/app/tests")
from playwright.async_api import async_playwright
from r298_common import open_at, state

R = []
def check(name, ok, info=""):
    R.append((name, ok)); print(("PASS " if ok else "FAIL ") + name, "" if ok else info, flush=True)

def now_ms(): return int(time.time() * 1000)

# safe time far from the top of an hour (xx:20)
def mid_hour_shift(base):
    n = now_ms() + base
    tgt = (n // 3600000) * 3600000 + 20 * 60000
    return tgt - now_ms()

async def press(pg, k, wait=1100):
    await pg.keyboard.press(k); await pg.wait_for_timeout(wait)

async def mayday(pg):
    return await pg.evaluate("""() => { const e=document.querySelector('[data-testid=mode-list-item-mayday]');
      if(!e) return null; const l=e.closest('nav')?.dataset.testid;
      return {list:l, dis:e.getAttribute('aria-disabled'), op:+(+getComputedStyle(e).opacity).toFixed(2),
        note:!!document.querySelector('[data-testid=secret-faded-note]'), noteText: document.querySelector('[data-testid=secret-faded-note]')?.textContent}; }""")

async def labels(b):
    pg = await open_at(b, 0, 0, shift=0)
    await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(600)
    d = await pg.evaluate("""() => { const q=s=>document.querySelector(`[data-testid=${s}]`);
      const ns=q('now-sleep-word').closest('button');
      return {ns:q('now-sleep-word').textContent, nsT:ns.title, nsA:ns.getAttribute('aria-label'),
        w:q('wait-button').textContent, wT:q('wait-button').title, wA:q('wait-button').getAttribute('aria-label'),
        r:q('rotate-button').textContent, rT:q('rotate-button').title, rA:q('rotate-button').getAttribute('aria-label'),
        opt: q('modal-options-link').getAttribute('aria-label')}; }""")
    print(d)
    check("now-sleep-word text", d["ns"] == "create a sleep countdown", d["ns"])
    check("now-sleep title/aria", d["nsT"].startswith("create a sleep countdown") and d["nsA"].startswith("create a sleep countdown"), d)
    check("wait text", d["w"] == "pause effects and noise", d["w"])
    check("wait title/aria", "pause effects and noise" in d["wT"] and "pause effects and noise" in d["wA"], d)
    check("rotate text", d["r"] == "cycle modes", d["r"])
    check("rotate title/aria", d["rT"].startswith("cycle modes") and d["rA"].startswith("cycle modes"), d)
    await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(400)
    opt = await pg.get_attribute("[data-testid=modal-options-link]", "aria-label")
    check("options aria lists new names", all(x in opt for x in ["create a sleep countdown", "pause effects and noise", "cycle modes"]), opt)
    # behaviour
    await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(500)
    await pg.click("[data-testid=wait-button]"); await pg.wait_for_timeout(400)
    m1 = await pg.evaluate("window.__muted")
    await pg.click("[data-testid=wait-button]"); await pg.wait_for_timeout(400)
    m2 = await pg.evaluate("window.__muted")
    check("pause toggles __muted", m1 is True and m2 is False, (m1, m2))
    await pg.click("[data-testid=rotate-button]"); await pg.wait_for_timeout(800)
    rp = await pg.get_attribute("[data-testid=rotate-button]", "aria-pressed")
    check("cycle modes starts journey", rp == "true", rp)
    await pg.click("[data-testid=rotate-button]"); await pg.wait_for_timeout(600)
    await pg.click("[data-testid=mode-list-item-milkyway]"); await pg.wait_for_timeout(1500)
    s = await state(pg)
    check("create a sleep countdown -> milkyway", s["flash"] == "milkyway", s["flash"])
    # alarm turns off milkyway
    if not await pg.locator("[data-testid=awake-button]").last.is_visible():
        await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(500)
    await pg.locator("[data-testid=awake-button]").last.click(force=True); await pg.wait_for_timeout(400)
    await pg.fill("[data-testid=awake-alarm-input]", "03:33"); await pg.wait_for_timeout(800)
    await pg.keyboard.press("Escape"); await pg.wait_for_timeout(1200)
    s = await state(pg)
    check("alarm ends sleep countdown (exclusive)", s["flash"] != "milkyway", s["flash"])
    check("labels page errors none", not pg._errs, pg._errs)
    await pg.close()

async def layout(b):
    for w, h in [(320, 568), (390, 844), (844, 390), (568, 320), (1024, 768), (1920, 800)]:
        pg = await open_at(b, 0, 0, shift=0, w=w, h=h)
        await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(900)
        r = await pg.evaluate("""() => {
          const p=document.querySelector('[data-testid=modal-options-panel]'); const pr=p.getBoundingClientRect();
          const ids=['now-sleep-word','wait-button','rotate-button','keep-button','modal-options-link'];
          const els=[...p.querySelectorAll('button, .ns-sleep, input, select, [data-testid]')].filter(e=>e.offsetParent && e.getBoundingClientRect().width>0);
          const out=[], over=[], lines=[];
          const bx=e=>e.getBoundingClientRect();
          for(const e of els){const r=bx(e); if(r.left<-1||r.right>innerWidth+1||r.top<-1||r.bottom>innerHeight+1) out.push(e.dataset.testid||e.className); if(e.scrollWidth>e.clientWidth+1 && getComputedStyle(e).overflow!=='visible') over.push(e.dataset.testid||e.className);}
          for (const id of ['now-sleep-word','wait-button','rotate-button']){const e=document.querySelector(`[data-testid=${id}] .ns-sleep, [data-testid=${id}]`); const t=e.matches('.ns-sleep')?e:e.querySelector('.ns-sleep')||e; const lh=parseFloat(getComputedStyle(t).lineHeight)||16; lines.push([id, Math.round(bx(t).height/lh)]);}
          const btns=['now-sleep-word','wait-button','rotate-button','keep-button'].map(id=>{let e=document.querySelector(`[data-testid=${id}]`); if(id==='now-sleep-word') e=e.closest('button'); return [id,bx(e)];});
          const ov=[]; for(let i=0;i<btns.length;i++)for(let j=i+1;j<btns.length;j++){const a=btns[i][1],c=btns[j][1]; const x=Math.min(a.right,c.right)-Math.max(a.left,c.left), y=Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top); if(x>1&&y>1) ov.push(btns[i][0]+'/'+btns[j][0]);}
          // also check overlap with other panel items (alarm, sleep length, rotate pace)
          const others=[...p.querySelectorAll('[data-testid]')].filter(e=>e.offsetParent&&!btns.some(b=>b[0]===e.dataset.testid)&&!e.closest('[data-testid=wait-button],[data-testid=rotate-button],[data-testid=keep-button],[data-testid=mode-list-item-milkyway]')&&!e.contains(document.querySelector('[data-testid=wait-button]'))&&!e.contains(document.querySelector('[data-testid=mode-list-item-milkyway]')));
          for(const o of others){const c=bx(o); if(!c.width) continue; for(const [id,a] of btns){const x=Math.min(a.right,c.right)-Math.max(a.left,c.left), y=Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top); if(x>1&&y>1) ov.push(id+'/'+o.dataset.testid);}}
          return {out, over, ov, lines, panel:[Math.round(pr.left),Math.round(pr.top),Math.round(pr.right),Math.round(pr.bottom)]};
        }""")
        print(w, h, r)
        check(f"[{w}x{h}] no element off-screen", not r["out"], r["out"])
        check(f"[{w}x{h}] no clipped overflow", not r["over"], r["over"])
        check(f"[{w}x{h}] no overlaps", not r["ov"], r["ov"])
        await pg.screenshot(path=f"/app/tests/out_r303_opts_{w}x{h}.jpg", quality=40, type="jpeg")
        await pg.close()

async def speek(b, sun, side):
    base = (sun["rise"] - 3 * 3600000 - now_ms()) if side == "night" else (sun["rise"] + 4 * 3600000 - now_ms())
    sh = mid_hour_shift(base)
    pg = await open_at(b, 0, 0, shift=sh)
    lst = "mode-list" if side == "night" else "morning-list"
    s = await state(pg); print(side, "secret", s["secret"], "lists", s["modeList"], s["morningList"])
    check(f"[{side}] not secret hour", s["secret"] is False, s["secret"])
    check(f"[{side}] mayday hidden initially", await mayday(pg) is None)
    await press(pg, "s")
    m = await mayday(pg); print(side, m)
    check(f"[{side}] S shows mayday in {lst}", m and m["list"] == lst, m)
    check(f"[{side}] mayday aria-disabled & opacity .32", m and m["dis"] == "true" and abs(m["op"] - 0.32) < 0.03, m)
    check(f"[{side}] secret-faded-note shown", m and m["note"], m)
    await pg.screenshot(path=f"/app/tests/out_r303_speek_{side}.jpg", quality=40, type="jpeg")
    before = (await state(pg))["flash"]
    await pg.click("[data-testid=mode-list-item-mayday]", force=True); await pg.wait_for_timeout(1200)
    after = await state(pg)
    check(f"[{side}] click faded mayday does nothing", after["flash"] == before and await mayday(pg) is not None, (before, after["flash"]))
    await press(pg, "s")
    check(f"[{side}] S again hides", await mayday(pg) is None)
    await press(pg, "s"); ok = await mayday(pg) is not None
    await press(pg, "Escape", 800)
    s = await state(pg)
    check(f"[{side}] Escape hides (list closes)", ok and await mayday(pg) is None, s)
    # list closed now; S opens it
    lst_open = s["modeList"] if side == "night" else s["morningList"]
    await press(pg, "s")
    m = await mayday(pg)
    check(f"[{side}] S with list closed opens it with mayday (was open={lst_open})", m is not None and m["list"] == lst, m)
    # close via side switch
    btn = "sleepless-switch-button" if side == "night" else "morning-switch-button"
    await pg.click(f"[data-testid={btn}]"); await pg.wait_for_timeout(900)
    check(f"[{side}] closing list via switch hides", await mayday(pg) is None)
    await pg.click(f"[data-testid={btn}]"); await pg.wait_for_timeout(900)
    check(f"[{side}] reopening list does not re-show peek", await mayday(pg) is None)
    # M / A / B shortcuts
    m0 = await pg.evaluate("window.__muted")
    await press(pg, "m"); m1 = await pg.evaluate("window.__muted")
    await press(pg, "m"); m2 = await pg.evaluate("window.__muted")
    check(f"[{side}] M toggles mute", m1 != m0 and m2 == m0, (m0, m1, m2))
    check(f"[{side}] M doesn't peek", await mayday(pg) is None)
    await press(pg, "a")
    vis = await pg.evaluate("(()=>{const e=document.querySelector('[data-testid=about-text]'); return !!e && getComputedStyle(e).opacity>0.5})()")
    check(f"[{side}] A shows about", vis, vis)
    if await pg.locator("[data-testid=about-text]").count():
        await pg.click("[data-testid=about-text]", force=True); await pg.wait_for_timeout(800)
    check(f"[{side}] no page errors", not pg._errs, pg._errs)
    await pg.close()

async def acid(b, sun):
    sh = mid_hour_shift(sun["rise"] - 3 * 3600000 - now_ms())
    pg = await open_at(b, 0, 0, shift=sh)
    await pg.keyboard.type("acid", delay=80); await pg.wait_for_timeout(1500)
    m = await mayday(pg); print("acid", m)
    check("[acid] mayday unlocked, not faded", m and m["dis"] is None and not m["note"], m)
    await pg.wait_for_timeout(2000)
    if await pg.locator("[data-testid=about-text]").count():
        pass
    m = await mayday(pg)
    if m:
        await pg.click("[data-testid=mode-list-item-mayday]", force=True); await pg.wait_for_timeout(1200)
        check("[acid] mayday pickable", (await state(pg))["flash"] == "mayday", (await state(pg))["flash"])
    # typing "acids" -> trailing s toggles peek (expected per S), just record
    check("[acid] no page errors", not pg._errs, pg._errs)
    await pg.close()
    # 's' before acid then acid: no clash
    pg = await open_at(b, 0, 0, shift=sh)
    await pg.keyboard.type("sacid", delay=80); await pg.wait_for_timeout(1500)
    m = await mayday(pg)
    check("[sacid] s cancelled by following keys, acid unlocks", m and m["dis"] is None and not m["note"], m)
    await pg.close()

async def hour(b, sun, side):
    base = (sun["rise"] - 3 * 3600000) if side == "night" else (sun["rise"] + 4 * 3600000)
    tgt = (base // 3600000 + 1) * 3600000 + 3000
    pg = await open_at(b, 0, 0, shift=tgt - now_ms())
    s = await state(pg)
    print(side, "hour secret", s["secret"])
    # during the hour mayday already shows; S should show it not faded
    await press(pg, "s")
    m = await mayday(pg); print("hour", side, m)
    check(f"[hour {side}] mayday not faded with S", m and m["dis"] is None and m["op"] > 0.9 and not m["note"], m)
    if m:
        await pg.click("[data-testid=mode-list-item-mayday]", force=True); await pg.wait_for_timeout(1200)
        check(f"[hour {side}] mayday picked", (await state(pg))["flash"] == "mayday", (await state(pg))["flash"])
    check(f"[hour {side}] no page errors", not pg._errs, pg._errs)
    await pg.close()

async def main():
    which = sys.argv[1:] or ["labels", "layout", "speek", "acid", "hour"]
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await open_at(b, 12, 10)
        sun = await pg.evaluate("window.__sun"); await pg.close()
        if "labels" in which: await labels(b)
        if "layout" in which: await layout(b)
        if "speek" in which:
            await speek(b, sun, "night"); await speek(b, sun, "day")
        if "acid" in which: await acid(b, sun)
        if "hour" in which:
            await hour(b, sun, "night"); await hour(b, sun, "day")
        await b.close()
    print(f"\n{sum(ok for _, ok in R)}/{len(R)} passed")

asyncio.run(main())
