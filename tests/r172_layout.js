// Round 172 layout probe: returns rects + overlap checks for top-left stack, wake button, modes list, NHS link, about-copy
() => {
  const q = (s) => document.querySelector(s);
  const R = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom) }; };
  const ov = (a, b) => !!(a && b && a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b);
  const items = [...document.querySelectorAll('[data-testid^="mode-list-item-"]')].filter(e => !e.classList.contains('now-sleep-link'));
  const last = items[items.length - 1];
  const about = R(q('[data-testid="about-top-button"]'));
  const fs = R(q('[data-testid="fullscreen-link"]'));
  const wake = R(q('[data-testid="safety-stop-button"]'));
  const slot = R(q('[data-testid="wake-slot"]'));
  const nhs = R(q('[data-testid="nhs-mode-link"]'));
  const ul = R(q('[data-testid="mode-list"] ul'));
  const nav = R(q('[data-testid="mode-list"]'));
  const lastR = R(last);
  const copyP = R(q('[data-testid="about-copy"] p'));
  const foot = R(q('footer.hud-bottom'));
  const op = (s) => { const e = q(s); return e ? getComputedStyle(e).opacity : null; };
  return {
    vw: innerWidth, vh: innerHeight, about, fs, wake, slot, nhs, ul, nav, lastId: last && last.dataset.testid, lastR, copyP, foot,
    wakeText: q('[data-testid="safety-stop-button"]').innerText, stopped: q('[data-testid="safety-stop-button"]').dataset.stopped,
    wakeSlotDelta: wake && slot ? [wake.l - slot.l, wake.t - slot.t] : null,
    wakeBelowLast: wake && lastR ? wake.t - lastR.b : null,
    ov_about_fs: ov(about, fs), ov_about_ul: ov(about, ul), ov_fs_ul: ov(fs, ul), ov_wake_ul: ov(wake, ul), ov_wake_nhs: ov(wake, nhs),
    ov_wake_fs: ov(wake, fs), ov_wake_foot: ov(wake, foot), ov_nhs_foot: ov(nhs, foot), ov_ul_foot: ov(ul, foot),
    ov_copy_about: ov(copyP, about), ov_copy_fs: ov(copyP, fs),
    wakeInView: wake ? wake.r <= innerWidth && wake.b <= innerHeight && wake.t >= 0 : null,
    navScroll: q('.hud-modes').scrollTop, navScrollable: q('.hud-modes').scrollHeight > q('.hud-modes').clientHeight,
    op_wake: op('[data-testid="safety-stop-button"]'), op_about: op('[data-testid="about-top-button"]'), op_fs: op('[data-testid="fullscreen-link"]'),
    copies: document.querySelectorAll('[data-testid="about-copy"]').length,
    aboutOn: q('[data-testid="about-top-button"]').dataset.on, aboutLinkState: q('[data-testid="about-link-state"]')?.innerText,
    effect: q('[data-testid="effect-flash"]')?.dataset.effect, idle: q('.stage').classList.contains('is-idle'),
  };
}
