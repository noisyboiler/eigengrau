# Round 27 (iteration_32): snake unlimited length, no timer, crash explosion, soft lullaby, regressions
import asyncio, json
from playwright.async_api import async_playwright
from round26_sleep import URL, wake, mode_cycle

INIT = """
localStorage.setItem('closed-eyes-settings', JSON.stringify({effectId:'snake'}));
window.__explodeLog = [];
window.__oscCount = 0;
window.__lullRamps = [];
const _co = BaseAudioContext.prototype.createOscillator;
BaseAudioContext.prototype.createOscillator = function(){ window.__oscCount++; return _co.call(this); };
const _lin = AudioParam.prototype.linearRampToValueAtTime;
AudioParam.prototype.linearRampToValueAtTime = function(v, t) {
  window.__lullRamps.push({v, dt: t - (this.__ctx ? 0 : 0)}); return _lin.call(this, v, t);
};
window.__conns = [];
const _cn = AudioNode.prototype.connect;
AudioNode.prototype.connect = function(d, ...r) {
  if (d === this.context.destination && this instanceof GainNode) window.__outNode = this;
  if (this instanceof BiquadFilterNode) window.__conns.push({toOut: d === window.__outNode});
  return _cn.call(this, d, ...r);
};
new MutationObserver(() => {
  const el = document.querySelector('[data-testid=visualiser-stage]');
  if (!el) return;
  const on = el.classList.contains('is-exploding');
  const L = window.__explodeLog;
  if (!L.length || L[L.length-1].on !== on) L.push({on, t: performance.now()});
}).observe(document, {attributes: true, subtree: true, attributeFilter: ['class']});
"""

BRIGHT = """() => { const c = document.querySelector('[data-testid=canvas-experience]'); const x = c.getContext('2d');
  let lit = 0, tot = 0, quads = [0,0,0,0];
  for (let i = 0; i < 24; i++) for (let j = 0; j < 14; j++) {
    const px = Math.floor((i + 0.5) * c.width / 24), py = Math.floor((j + 0.5) * c.height / 14);
    const d = x.getImageData(px, py, 1, 1).data; tot++;
    if (d[0] + d[1] + d[2] > 120) { lit++; quads[(px < c.width/2 ? 0 : 1) + (py < c.height/2 ? 0 : 2)]++; }
  }
  return {lit, tot, quads, cw: c.width, ch: c.height}; }"""

ST = "() => ({len: window.__snakeLength, crashes: window.__snakeCrashes||0, lull: !!window.__lullabyOn, lulls: window.__lullabies||0, osc: window.__oscCount})"

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--autoplay-policy=document-user-activation-required"])
        page = await b.new_page(viewport={"width": 1920, "height": 1080})
        errs = []
        page.on("console", lambda m: m.type == "error" and errs.append(m.text))
        page.on("pageerror", lambda e: errs.append("PAGEERR " + str(e)))
        await page.add_init_script(INIT)
        await page.goto(URL); await page.wait_for_timeout(2500)
        await page.locator("[data-testid=hum-start-button]").click(timeout=5000); await page.wait_for_timeout(500)
        print("effect", await page.locator("[data-testid=effect-flash]").get_attribute("data-effect"), flush=True)
        # --- length growth 75s ---
        series = []
        for i in range(76):
            s = await page.evaluate(ST); series.append((i, s["len"], s["crashes"]))
            if i % 10 == 0: print("t", i, s, flush=True)
            await page.wait_for_timeout(1000)
        print("series", series, flush=True)
        lens = [x[1] for x in series if x[1] is not None]
        drops = [(series[k-1], series[k]) for k in range(1, len(series)) if series[k][1] is not None and series[k-1][1] is not None and series[k][1] < series[k-1][1]]
        print("max_len", max(lens), "drops", drops, flush=True)
        await page.screenshot(path="/app/tests/r27_snake_long.jpg", quality=40)
        # --- forced crash ---
        await wake(page)
        before = await page.evaluate(ST); print("before crash", before, flush=True)
        await page.evaluate("() => window.__snakeCrash()")
        await page.wait_for_timeout(80)
        cls = await page.locator("[data-testid=visualiser-stage]").get_attribute("class")
        print("class@80ms", cls, "bright", await page.evaluate(BRIGHT), flush=True)
        await page.screenshot(path="/app/tests/r27_crash_flash.jpg", quality=40)
        await page.wait_for_timeout(500)
        print("bright@600ms", await page.evaluate(BRIGHT), flush=True)
        await page.screenshot(path="/app/tests/r27_crash_shards.jpg", quality=40)
        await page.wait_for_timeout(700)
        print("class@1.3s", await page.locator("[data-testid=visualiser-stage]").get_attribute("class"), flush=True)
        hudf = await page.evaluate("() => getComputedStyle(document.querySelector('.hud')).animationName")
        print("hud anim after", hudf, flush=True)
        after = await page.evaluate(ST); print("after crash", after, flush=True)
        print("explodeLog", await page.evaluate("() => window.__explodeLog"), flush=True)
        await page.wait_for_timeout(2500)
        s1 = await page.evaluate(ST); print("@3.8s", s1, flush=True)
        await page.screenshot(path="/app/tests/r27_respawn.jpg", quality=40)
        print("lullRamps", [r for r in await page.evaluate("() => window.__lullRamps") if 0 < r['v'] < 0.2][:5], flush=True)
        print("lp->out conns", await page.evaluate("() => window.__conns"), flush=True)
        # --- second crash while lullaby plays ---
        await page.evaluate("() => window.__snakeCrash()"); await page.wait_for_timeout(300)
        s2 = await page.evaluate(ST); print("2nd crash", s2, flush=True)
        # double crash rapid (during boom)
        await page.wait_for_timeout(300)
        await page.evaluate("() => window.__snakeCrash()"); await page.wait_for_timeout(4000)
        s3 = await page.evaluate(ST); print("3rd crash during boom", s3, flush=True)
        # --- wait for lullaby end (~120s after first) ---
        for i in range(12):
            await page.wait_for_timeout(10000)
            s = await page.evaluate(ST); print("wait", i, s, flush=True)
            if not s["lull"]: break
        # crash after end starts a new one
        await page.evaluate("() => window.__snakeCrash()"); await page.wait_for_timeout(500)
        print("crash after end", await page.evaluate(ST), flush=True)
        # --- regressions ---
        seen = await mode_cycle(page, 12); print("mode cycle", seen, flush=True)
        await page.evaluate("() => window.__triggerBreeze && window.__triggerBreeze()"); await page.wait_for_timeout(700)
        print("breeze", await page.locator("[data-testid=warm-breeze]").count(), flush=True)
        await wake(page); await page.locator("[data-testid=sleep-button]").click(); await page.wait_for_timeout(400)
        print("sleep picker", await page.locator("[data-testid=sleep-pick-20]").count(), flush=True)
        await page.locator("[data-testid=sleep-pick-20]").click(); await page.wait_for_timeout(500)
        print("sleep label", await page.locator("[data-testid=sleep-button]").inner_text(), flush=True)
        await wake(page); await page.locator("[data-testid=sleep-button]").click(force=True); await page.wait_for_timeout(500)
        print("sleep label off", await page.locator("[data-testid=sleep-button]").inner_text(), flush=True)
        await page.close()
        # --- mobile ---
        m = await b.new_page(viewport={"width": 390, "height": 844})
        m.on("pageerror", lambda e: errs.append("MPAGEERR " + str(e)))
        await m.add_init_script(INIT)
        await m.goto(URL); await m.wait_for_timeout(2500)
        await m.locator("[data-testid=hum-start-button]").click(timeout=5000); await m.wait_for_timeout(8000)
        print("mobile", await m.locator("[data-testid=effect-flash]").get_attribute("data-effect"), await m.evaluate(ST), await m.evaluate(BRIGHT), flush=True)
        await m.screenshot(path="/app/tests/r27_mobile.jpg", quality=40)
        await m.evaluate("() => window.__snakeCrash()"); await m.wait_for_timeout(400)
        await m.screenshot(path="/app/tests/r27_mobile_crash.jpg", quality=40)
        await m.wait_for_timeout(3500)
        print("mobile after crash", await m.evaluate(ST), "hscroll", await m.evaluate("() => document.documentElement.scrollWidth > innerWidth"), flush=True)
        print("ERRORS", errs, flush=True)
        await b.close()

asyncio.run(main())
