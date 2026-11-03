# Round 26: acid hidden by default, warm breeze, sleep fade (20/60), sleep silences surprises
import asyncio, json
from playwright.async_api import async_playwright

URL = "https://closed-eyes-visuals--92gtlq38.preview.emergentagent.com"
INIT = """
window.__ramps = [];
const _lin = AudioParam.prototype.linearRampToValueAtTime;
AudioParam.prototype.linearRampToValueAtTime = function(v, t) {
  window.__ramps.push({v, t, now: performance.now()}); return _lin.call(this, v, t);
};
"""
R = {}
def rec(k, v):
    R[k] = v; print(k, "=>", v, flush=True)

async def wake(page):
    await page.mouse.move(500, 400); await page.mouse.move(520, 420); await page.wait_for_timeout(150)

async def mode_cycle(page, n=11):
    seen = []
    for _ in range(n):
        await wake(page)
        await page.locator("[data-testid=mode-button]").click()
        await page.wait_for_timeout(120)
        seen.append(await page.locator("[data-testid=effect-flash]").get_attribute("data-effect"))
    return seen

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--autoplay-policy=document-user-activation-required"])
        ctx = await b.new_context(viewport={"width": 1920, "height": 1080})
        page = await ctx.new_page()
        errs = []
        page.on("console", lambda m: m.type == "error" and errs.append(m.text))
        page.on("pageerror", lambda e: errs.append("PAGEERR " + str(e)))
        await page.add_init_script(INIT)
        await page.goto(URL); await page.wait_for_timeout(2000)
        try:
            await page.locator("[data-testid=hum-start-button]").click(timeout=4000)
        except Exception as e:
            rec("hum_start_click", "err " + str(e)[:80])
        hum_t0 = await page.evaluate("() => performance.now()")
        await page.wait_for_timeout(500)
        # A: hidden acid
        for t in ["acid-sounds-button", "acid-raid-link", "acid-strip-link", "afx-acid-raid-link"]:
            rec(f"A_absent_{t}", await page.locator(f"[data-testid={t}]").count() == 0)
        await wake(page); await page.keyboard.press("Space"); await page.wait_for_timeout(4000)
        rec("A_space_acidRiffs", await page.evaluate("() => window.__acidRiffs || 0"))
        seen = await mode_cycle(page)
        rec("A_mode_seen", seen); rec("A_afx_never", "afx" not in seen)
        # B: unlock
        await wake(page); await page.keyboard.type("acid"); await page.wait_for_timeout(500)
        rec("B_secret_link", await page.locator("[data-testid=secret-link]").count())
        rec("B_rave", await page.locator("[data-testid=rave-overlay]").count())
        for t in ["acid-sounds-button", "acid-raid-link", "acid-strip-link"]:
            rec(f"B_present_{t}", await page.locator(f"[data-testid={t}]").count())
        btn = page.locator("[data-testid=acid-sounds-button]")
        rec("B_303_initial", {"aria-pressed": await btn.get_attribute("aria-pressed"), "cls": await btn.get_attribute("class"), "text": await btn.inner_text()})
        await wake(page); await page.keyboard.press("Space"); await page.wait_for_timeout(300)
        rec("B_303_after_space", {"aria-pressed": await btn.get_attribute("aria-pressed"), "cls": await btn.get_attribute("class")})
        seen = await mode_cycle(page)
        rec("B_mode_reaches_afx", "afx" in seen)
        # put in afx to test sleep leaving it
        for _ in range(12):
            if await page.locator("[data-testid=effect-flash]").get_attribute("data-effect") == "afx": break
            await wake(page); await page.locator("[data-testid=mode-button]").click(); await page.wait_for_timeout(100)
        rec("B_in_afx", await page.locator("[data-testid=effect-flash]").get_attribute("data-effect"))
        rec("B_afx_link", await page.locator("[data-testid=afx-acid-raid-link]").count())
        rec("B_riffs_while_on", await page.evaluate("() => window.__acidRiffs || 0"))
        # re-trigger rave so it's live when sleep picked
        await wake(page); await page.keyboard.type("acid"); await page.wait_for_timeout(300)
        rec("B_rave_before_sleep", await page.locator("[data-testid=rave-overlay]").count())
        # C: breeze
        await page.evaluate("() => window.__triggerBreeze()")
        await page.wait_for_timeout(1500)
        wb = page.locator("[data-testid=warm-breeze]")
        rec("C_breeze1_visible", await wb.count())
        if await wb.count():
            rec("C_breeze_pe", await wb.evaluate("e => getComputedStyle(e).pointerEvents"))
            await page.screenshot(path="/app/tests/r26_breeze.jpg", quality=40)
        await wake(page)
        try:
            await page.locator("[data-testid=hum-button]").click(timeout=2000); await page.wait_for_timeout(200)
            await page.locator("[data-testid=hum-button]").click(timeout=2000)
            rec("C_hud_clickable_during_breeze", True)
        except Exception as e:
            rec("C_hud_clickable_during_breeze", str(e)[:100])
        await page.wait_for_timeout(13500)
        rec("C_breeze1_gone_after_15s", await wb.count() == 0)
        await page.evaluate("() => window.__triggerBreeze()")
        await page.wait_for_timeout(1000)
        rec("C_breeze2_visible", await wb.count())
        await page.evaluate("() => window.__triggerBreeze()")
        await page.wait_for_timeout(500)
        rec("C_breeze3_visible(after another trigger)", await wb.count())
        rec("C_breezes_count", await page.evaluate("() => window.__breezes"))
        # D: sleep picker
        await wake(page); await page.locator("[data-testid=sleep-button]").click(); await page.wait_for_timeout(400)
        for t in ["sleep-picker", "sleep-pick-20", "sleep-pick-60", "sleep-pick-cancel"]:
            rec(f"D_{t}", await page.locator(f"[data-testid={t}]").is_visible())
        await page.locator("[data-testid=sleep-pick-cancel]").click(); await page.wait_for_timeout(300)
        rec("D_cancel_hides_picker", await page.locator("[data-testid=sleep-picker]").count() == 0)
        await wake(page); await page.locator("[data-testid=sleep-button]").click(); await page.wait_for_timeout(300)
        await page.evaluate("() => { window.__sleepFadeScale = 0.01; window.__ramps = []; }")
        lastNoise0 = await page.evaluate("() => window.__lastNoise || null")
        await page.locator("[data-testid=sleep-pick-20]").click(); await page.wait_for_timeout(400)
        sb = page.locator("[data-testid=sleep-button]")
        rec("D_sleep_label", await sb.inner_text())
        rec("D_sleep_btn_attrs", {"aria-pressed": await sb.get_attribute("aria-pressed"), "cls": await sb.get_attribute("class")})
        for t in ["acid-sounds-button", "acid-raid-link", "acid-strip-link", "afx-acid-raid-link", "rave-overlay", "secret-link"]:
            rec(f"D_hidden_{t}", await page.locator(f"[data-testid={t}]").count() == 0)
        rec("D_effect_after_sleep", await page.locator("[data-testid=effect-flash]").get_attribute("data-effect"))
        ov = page.locator("[data-testid=sleep-fade-overlay]")
        rec("D_overlay", await ov.count())
        rec("D_overlay_style", await ov.evaluate("e => ({t: e.style.transition, o: e.style.opacity, comp: getComputedStyle(e).opacity, z: getComputedStyle(e).zIndex})"))
        rec("D_ramps", await page.evaluate("() => window.__ramps.map(r => r.v + '@' + r.t.toFixed(1))"))
        r1 = await page.evaluate("() => window.__riffsAtSleep = (window.__acidRiffs||0)")
        await wake(page); await page.keyboard.type("acid"); await page.wait_for_timeout(500)
        rec("D_acid_typed_in_sleep_no_reveal", await page.locator("[data-testid=acid-sounds-button]").count() == 0 and await page.locator("[data-testid=secret-link]").count() == 0)
        await page.wait_for_timeout(5000)
        rec("D_overlay_mid_opacity", await ov.evaluate("e => getComputedStyle(e).opacity"))
        await page.screenshot(path="/app/tests/r26_sleep_mid.jpg", quality=40)
        await page.wait_for_timeout(7500)
        rec("D_overlay_end_opacity", await ov.evaluate("e => getComputedStyle(e).opacity"))
        rec("D_fadeDone", await page.evaluate("() => window.__sleepFadeDone"))
        rec("D_riffs_since_sleep", await page.evaluate("() => (window.__acidRiffs||0) - window.__riffsAtSleep"))
        await page.screenshot(path="/app/tests/r26_sleep_end.jpg", quality=40)
        # E: story close no noise
        await wake(page)
        try:
            await page.locator("[data-testid=sleep-story-button]").click(timeout=3000); await page.wait_for_timeout(800)
            rec("E_dialog_open", await page.locator('[role=dialog]').count())
            await page.keyboard.press("Escape"); await page.wait_for_timeout(1000)
            rec("E_lastNoise_unchanged", (await page.evaluate("() => window.__lastNoise || null")) == lastNoise0)
        except Exception as e:
            rec("E_story", "err " + str(e)[:120])
        s0 = await page.evaluate("() => window.__humSurprises || 0")
        # wait until past next 40s surprise (cycle 45s)
        await page.wait_for_timeout(47000)
        rec("E_humSurprises_during_sleep", [s0, await page.evaluate("() => window.__humSurprises || 0")])
        # F: sleep off
        await page.evaluate("() => { window.__ramps = []; }")
        await wake(page); await sb.click(); await page.wait_for_timeout(500)
        rec("F_overlay_removed", await ov.count() == 0)
        rec("F_label", await sb.inner_text())
        rec("F_ramps", await page.evaluate("() => window.__ramps.map(r => r.v + '@' + r.t.toFixed(1))"))
        rec("F_fadeDone", await page.evaluate("() => window.__sleepFadeDone"))
        await wake(page); await page.keyboard.type("acid"); await page.wait_for_timeout(500)
        rec("F_acid_after_sleep_off", await page.locator("[data-testid=acid-sounds-button]").count())
        # 60 option quick check
        await wake(page); await sb.click(); await page.wait_for_timeout(300)
        await page.evaluate("() => { window.__sleepFadeScale = undefined; }")
        await page.locator("[data-testid=sleep-pick-60]").click(); await page.wait_for_timeout(400)
        rec("F_60_label", await sb.inner_text())
        rec("F_60_transition", await ov.evaluate("e => e.style.transition"))
        await wake(page); await sb.click(); await page.wait_for_timeout(300)
        # A4: localStorage afx loads as default
        ctx2 = await b.new_context(viewport={"width": 1920, "height": 1080})
        p2 = await ctx2.new_page()
        await p2.add_init_script("localStorage.setItem('closed-eyes-settings', JSON.stringify({effectId:'afx'}))")
        await p2.goto(URL); await p2.wait_for_timeout(2000)
        rec("A_ls_afx_loads_as", await p2.locator("[data-testid=effect-flash]").get_attribute("data-effect"))
        await ctx2.close()
        rec("ERRORS", errs)
        await b.close()
    json.dump(R, open("/app/tests/r26_results.json", "w"), indent=1, default=str)

if __name__ == "__main__":
    asyncio.run(main())
