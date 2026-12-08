# Round 305: bigger sundial arc, sun/moon glow, reset-to-timezone (sun-place), override glow
import asyncio, sys, time, json
sys.path.insert(0, "/app/tests")
from playwright.async_api import async_playwright
from r298_common import URL, state

R = []
def check(name, ok, info=""):
    R.append((name, ok)); print(("PASS " if ok else "FAIL ") + name, "" if ok else info, flush=True)

def now_ms(): return int(time.time() * 1000)
def safe(sh):
    # keep clear of the secret first 30s of the hour
    t = now_ms() + sh
    if (t % 3600000) < 90000: sh += 120000
    return sh

async def new(ctx_or_b, w, h, shift, dismiss=True, extra=""):
    pg = await ctx_or_b.new_page(viewport={"width": w, "height": h}) if hasattr(ctx_or_b, "contexts") else await ctx_or_b.new_page()
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e))); pg._errs = errs
    await pg.add_init_script(f"window.__sunShift={shift};window.__sunTick=500;window.__skyTick=500;{extra}")
    await pg.goto(URL); await pg.wait_for_selector("[data-testid=about-text]", timeout=20000)
    await pg.wait_for_timeout(2500)
    if dismiss:
        await pg.click("[data-testid=about-text]", force=True); await pg.wait_for_timeout(2000)
    return pg

OVL = """() => {
  const bx=e=>e.getBoundingClientRect();
  const arc=document.querySelector('[data-testid=sky-arc]'); const a=bx(arc); const cs=getComputedStyle(arc);
  const vis=e=>{ if(!e||!e.offsetParent) return false; const s=getComputedStyle(e); if(s.visibility==='hidden') return false; let o=1,n=e; while(n&&n!==document.body){o*=+getComputedStyle(n).opacity; n=n.parentElement;} return o>0.05 && bx(e).width>0; };
  const bodies=['sky-sun','sky-moon'].map(t=>document.querySelector(`[data-testid=${t}]`)).filter(e=>+getComputedStyle(e).opacity>0.15);
  const sel=['.ml-label','[data-testid=nhs-mode-link]','[data-testid=about-text]','nav li button','[data-testid=sunrise-button]','[data-testid=modal-options-link]'];
  const others=[...document.querySelectorAll(sel.join(','))].filter(vis);
  const ov=[];
  for(const b of bodies){ const r=bx(b); for(const o of others){ const c=bx(o);
    const x=Math.min(r.right,c.right)-Math.max(r.left,c.left), y=Math.min(r.bottom,c.bottom)-Math.max(r.top,c.top);
    if(x>0.5&&y>0.5) ov.push(b.dataset.testid+' x '+(o.dataset.testid||o.className)+' '+JSON.stringify([c.left,c.top,c.right,c.bottom].map(Math.round))); } }
  const B=bodies.map(b=>{const r=bx(b); return [b.dataset.testid,[r.left,r.top,r.right,r.bottom].map(Math.round)]});
  const offscreen=bodies.some(b=>{const r=bx(b); return r.top<-1||r.left<-1||r.right>innerWidth+1});
  return {top:cs.top, height:cs.height, x:arc.dataset.x, body:arc.dataset.body, B, ov, offscreen,
    nhs: vis(document.querySelector('[data-testid=nhs-mode-link]')), about: vis(document.querySelector('[data-testid=about-text]'))};
}"""

EXP = {(1920, 800): ("8px", "40px"), (1440, 900): ("8px", "40px"), (390, 844): ("18px", "42px"), (320, 568): ("18px", "42px"),
       (844, 390): ("8px", "34px"), (568, 320): ("12px", "40px")}

async def toggle_override(pg):
    await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(600)
    await pg.click("[data-testid=override-button]"); await pg.wait_for_timeout(500)
    await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(1500)

async def list_vis(pg, lst):
    return await pg.evaluate(f"""(()=>{{const e=document.querySelector('[data-testid={lst}] li button'); if(!e) return false; const r=e.getBoundingClientRect(); const s=getComputedStyle(e.closest('nav')); return r.width>0 && s.visibility!=='hidden' && +s.opacity>0.5;}})()""")

async def ensure_list(pg, btn, lst):
    for _ in range(2):
        if await list_vis(pg, lst): return True
        if await pg.locator(f"[data-testid={btn}]").count():
            await pg.click(f"[data-testid={btn}]"); await pg.wait_for_timeout(1200)
    return await list_vis(pg, lst)

async def arc(b, sun):
    rise, set_ = sun["rise"], sun["set"]
    times = {"rise-8m": rise - 8*60000, "rise+8m": rise + 8*60000, "set-8m": set_ - 8*60000, "set+8m": set_ + 8*60000,
             "noon": (rise + set_)//2, "night": set_ + (rise + 86400000 - set_)//2}
    for (w, h), (et, eh) in EXP.items():
        for tn, t in times.items():
            sh = safe(t - now_ms())
            pg = await new(b, w, h, sh, dismiss=False)
            tag = f"[{w}x{h} {tn}]"
            r = await pg.evaluate(OVL)
            if tn == "noon": check(f"{tag} arc top/height {et}/{eh}", (r["top"], r["height"]) == (et, eh), (r["top"], r["height"]))
            check(f"{tag} with about: no body overlap", not r["ov"] and not r["offscreen"], r)
            await pg.click("[data-testid=about-text]", force=True); await pg.wait_for_timeout(2000)
            r = await pg.evaluate(OVL)
            check(f"{tag} default lists: no body overlap", not r["ov"] and not r["offscreen"], r)
            # NHS link: night side -> pick dream; day -> override first
            s = await state(pg)
            if not (s["sides"] or {}).get("night"): await toggle_override(pg)
            await ensure_list(pg, "sleepless-switch-button", "mode-list")
            loc = pg.locator("[data-testid=mode-list-item-dream]")
            if await loc.count(): await loc.first.click(); await pg.wait_for_timeout(2500)
            await ensure_list(pg, "sleepless-switch-button", "mode-list")
            await pg.wait_for_timeout(1300)
            r = await pg.evaluate(OVL)
            check(f"{tag} dream+NHS: nhs visible & no body overlap", r["nhs"] and not r["ov"] and not r["offscreen"], r)
            if tn in ("noon", "rise+8m", "night"):
                await pg.screenshot(path=f"/app/tests/out_r305_{w}x{h}_{tn}.jpg", quality=40, type="jpeg")
            if pg._errs: check(f"{tag} no page errors", False, pg._errs)
            await pg.close()

async def glow(b, sun):
    for tn, t in (("day", (sun["rise"] + sun["set"])//2), ("night", sun["set"] + 4*3600000)):
        pg = await new(b, 1440, 900, safe(t - now_ms()))
        r = await pg.evaluate("""() => { const s=document.querySelector('[data-testid=sky-sun]'), m=document.querySelector('[data-testid=sky-moon]');
          const g=(e,p)=>getComputedStyle(e,p);
          return {sunShadow:g(s).boxShadow, sb:g(s,'::before').content, sbBg:g(s,'::before').backgroundImage, sa:g(s,'::after').content,
            mb:g(m,'::before').content, mbBg:g(m,'::before').backgroundImage,
            anim:[g(s).animationName,g(s,'::before').animationName,g(s,'::after').animationName,g(m).animationName,g(m,'::before').animationName]}; }""")
        print(tn, json.dumps(r)[:400])
        check(f"[glow {tn}] sun layered box-shadow (3)", r["sunShadow"].count("rgba") >= 3, r["sunShadow"])
        check(f"[glow {tn}] sun ::before/::after halos", r["sb"] == '""' and r["sa"] == '""' and "radial" in r["sbBg"], r)
        check(f"[glow {tn}] moon ::before halo", r["mb"] == '""' and "radial" in r["mbBg"], r)
        check(f"[glow {tn}] no animation on sun/moon", all(a == "none" for a in r["anim"]), r["anim"])
        await pg.close()

async def sunplace(p, sun):
    b = await p.chromium.launch()
    # London-ish far away location so tz/location positions differ: Tokyo coords
    ctx = await b.new_context(geolocation={"latitude": 35.68, "longitude": 139.69}, permissions=["geolocation"], viewport={"width": 1440, "height": 900})
    sh = safe((sun["rise"] + sun["set"])//2 - now_ms())
    pg = await new(ctx, 1440, 900, sh)
    await pg.wait_for_timeout(1500)
    here = await pg.evaluate("localStorage.getItem('eigengrau-sun-here')")
    check("[place] location saved with geolocation granted", here is not None and "35.68" in here, here)
    x_loc = await pg.get_attribute("[data-testid=sky-arc]", "data-x")
    await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(800)
    st = await pg.text_content("[data-testid=sun-place-status]")
    check("[place] status 'sundial: your location'", st.strip() == "sundial: your location", st)
    check("[place] reset-timezone-button shown", await pg.locator("[data-testid=reset-timezone-button]").is_visible())
    await pg.screenshot(path="/app/tests/out_r305_place_loc.jpg", quality=40, type="jpeg")
    await pg.click("[data-testid=reset-timezone-button]"); await pg.wait_for_timeout(1200)
    ls = await pg.evaluate("[localStorage.getItem('eigengrau-sun-here'), localStorage.getItem('eigengrau-sun-tz')]")
    check("[place] reset removes here, sets tz", ls[0] is None and ls[1] is not None, ls)
    st = await pg.text_content("[data-testid=sun-place-status]")
    check("[place] status 'your timezone (...)'", st.startswith("sundial: your timezone (") and st.endswith(")"), st)
    check("[place] use-location-button shown", await pg.locator("[data-testid=use-location-button]").is_visible())
    x_tz = await pg.get_attribute("[data-testid=sky-arc]", "data-x")
    print("x location", x_loc, "x tz", x_tz)
    check("[place] sky-arc data-x changes on reset", x_loc != x_tz, (x_loc, x_tz))
    await pg.reload(); await pg.wait_for_selector("[data-testid=about-text]"); await pg.wait_for_timeout(4000)
    ls = await pg.evaluate("[localStorage.getItem('eigengrau-sun-here'), localStorage.getItem('eigengrau-sun-tz')]")
    check("[place] after reload stays on timezone (no re-save)", ls[0] is None and ls[1] is not None, ls)
    x_r = await pg.get_attribute("[data-testid=sky-arc]", "data-x")
    check("[place] after reload x is tz position", abs(float(x_r) - float(x_tz)) < 0.02, (x_r, x_tz))
    await pg.click("[data-testid=about-text]", force=True); await pg.wait_for_timeout(1500)
    await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(800)
    st = await pg.text_content("[data-testid=sun-place-status]")
    check("[place] after reload status timezone", "your timezone" in st, st)
    await pg.click("[data-testid=use-location-button]"); await pg.wait_for_timeout(2500)
    ls = await pg.evaluate("[localStorage.getItem('eigengrau-sun-here'), localStorage.getItem('eigengrau-sun-tz')]")
    check("[place] use my location restores here, clears tz", ls[0] is not None and ls[1] is None, ls)
    st = await pg.text_content("[data-testid=sun-place-status]")
    check("[place] status back to your location", st.strip() == "sundial: your location", st)
    x2 = await pg.get_attribute("[data-testid=sky-arc]", "data-x")
    check("[place] x back to location position", abs(float(x2) - float(x_loc)) < 0.02, (x2, x_loc))
    if pg._errs: check("[place] no page errors", False, pg._errs)
    await ctx.close()
    # denied geolocation: status timezone, use-location is harmless
    ctx = await b.new_context(viewport={"width": 1440, "height": 900})
    pg = await new(ctx, 1440, 900, sh)
    await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(800)
    st = await pg.text_content("[data-testid=sun-place-status]")
    check("[place denied] status timezone", "your timezone" in st, st)
    await pg.click("[data-testid=use-location-button]"); await pg.wait_for_timeout(1500)
    st = await pg.text_content("[data-testid=sun-place-status]")
    print("INFO denied after use-location click:", st)
    if pg._errs: check("[place denied] no page errors", False, pg._errs)
    await ctx.close(); await b.close()

async def ovglow(p, sun):
    sh = safe((sun["rise"] + sun["set"])//2 - now_ms())
    for rm in ("no-preference", "reduce"):
        b = await p.chromium.launch()
        ctx = await b.new_context(reduced_motion=rm, viewport={"width": 1440, "height": 900})
        pg = await new(ctx, 1440, 900, sh)
        await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(800)
        Q = """() => { const o=document.querySelector('[data-testid=override-button]'); const s=getComputedStyle(o.querySelector('.ns-sleep'));
           const l=getComputedStyle(document.querySelector('[data-testid=modal-options-link]'));
           return {p:o.getAttribute('aria-pressed'), an:s.animationName, ad:s.animationDuration, ts:s.textShadow,
             busy:document.querySelector('.hud-bottom').dataset.busy, lan:l.animationName, lts:l.textShadow}; }"""
        r0 = await pg.evaluate(Q)
        await pg.click("[data-testid=override-button]"); await pg.wait_for_timeout(600)
        r1 = await pg.evaluate(Q); print(rm, r0, r1)
        check(f"[ovglow {rm}] off: no glow", r0["an"] == "none" and r0["busy"] == "false", r0)
        if rm == "reduce":
            check(f"[ovglow reduce] on: no animation, steady text-shadow", r1["an"] == "none" and r1["ts"] != "none", r1)
            check(f"[ovglow reduce] options link not animated", r1["lan"] == "none", r1)
        else:
            check(f"[ovglow] on: options-glow 5s", r1["an"] == "options-glow" and r1["ad"] == "5s", r1)
            check(f"[ovglow] on: hud data-busy true, options link glows", r1["busy"] == "true" and r1["lan"] == "options-glow", r1)
        await pg.screenshot(path=f"/app/tests/out_r305_ovglow_{rm}.jpg", quality=40, type="jpeg")
        await pg.click("[data-testid=override-button]"); await pg.wait_for_timeout(600)
        r2 = await pg.evaluate(Q)
        check(f"[ovglow {rm}] off again: glow stops", r2["an"] == "none" and r2["busy"] == "false" and r2["lan"] == "none", r2)
        await ctx.close(); await b.close()

async def panel(b):
    for w, h in [(320, 568), (390, 844), (568, 320), (844, 390), (1024, 768), (1920, 800)]:
        pg = await new(b, w, h, safe(0))
        await pg.click("[data-testid=modal-options-link]"); await pg.wait_for_timeout(900)
        r = await pg.evaluate("""() => { const bx=e=>e.getBoundingClientRect();
          const p=document.querySelector('[data-testid=modal-options-panel]'); const sp=document.querySelector('[data-testid=sun-place]');
          const els=[...p.querySelectorAll('button, a, [data-testid=sun-place-status]')].filter(e=>e.offsetParent && bx(e).width);
          const ov=[]; for(let i=0;i<els.length;i++) for(let j=i+1;j<els.length;j++){ const a=bx(els[i]),c=bx(els[j]); if(els[i].contains(els[j])||els[j].contains(els[i])) continue;
            const x=Math.min(a.right,c.right)-Math.max(a.left,c.left), y=Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top); if(x>1&&y>1) ov.push((els[i].dataset.testid||els[i].className)+' x '+(els[j].dataset.testid||els[j].className)); }
          const out=els.filter(e=>{const a=bx(e); return a.left<-1||a.right>innerWidth+1||a.top<-1||a.bottom>innerHeight+1}).map(e=>e.dataset.testid||e.className);
          const s=bx(sp), pr=bx(p);
          const last = Math.max(...[...p.querySelectorAll('button')].filter(e=>!sp.contains(e)&&e.offsetParent).map(e=>bx(e).bottom));
          return {ov,out, sp:[s.left,s.top,s.right,s.bottom].map(Math.round), panel:[pr.left,pr.top,pr.right,pr.bottom].map(Math.round), atFoot: s.top>=last-1, inPanel: s.top>=pr.top-1&&s.bottom<=pr.bottom+1&&s.left>=pr.left-1&&s.right<=pr.right+1, scroll:[p.scrollHeight,p.clientHeight]}; }""")
        print(w, h, r)
        check(f"[panel {w}x{h}] sun-place at foot, inside panel", r["atFoot"] and r["inPanel"], r)
        check(f"[panel {w}x{h}] no overlaps", not r["ov"], r["ov"])
        check(f"[panel {w}x{h}] nothing off-screen", not r["out"], r["out"])
        await pg.screenshot(path=f"/app/tests/out_r305_panel_{w}x{h}.jpg", quality=40, type="jpeg")
        await pg.close()

async def main():
    which = sys.argv[1:] or ["arc", "glow", "place", "ovglow", "panel"]
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await new(b, 1440, 900, 0)
        sun = await pg.evaluate("window.__sun"); print("sun", sun); await pg.close()
        if "glow" in which: await glow(b, sun)
        if "ovglow" in which: await ovglow(p, sun)
        if "place" in which: await sunplace(p, sun)
        if "panel" in which: await panel(b)
        if "arc" in which: await arc(b, sun)
        await b.close()
    print(f"\n{sum(ok for _, ok in R)}/{len(R)} passed")
    for n, ok in R:
        if not ok: print("FAILED:", n)

asyncio.run(main())
