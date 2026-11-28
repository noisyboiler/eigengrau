// Round 174 layout probe: full screen under wake up, NHS below it, about alone top-left; overlap + clickability checks
() => {
  const q = (s) => document.querySelector(s);
  const R = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); if (!r.width) return null; return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom) }; };
  const ov = (a, b) => !!(a && b && a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b);
  const fsEl = q('[data-testid="fullscreen-link"]');
  const about = R(q('[data-testid="about-top-button"]')), fs = R(fsEl), wake = R(q('[data-testid="safety-stop-button"]'));
  const nhs = R(q('[data-testid="nhs-mode-link"]')), ul = R(q('[data-testid="mode-list"] ul')), nav = R(q('[data-testid="mode-list"]'));
  const foot = R(q('footer.hud-bottom')), title = R(q('.title-stack')), cookie = R(q('.cookie-note')), chips = R(q('.bottom-chips'));
  const ns = R(q('.now-sleep-link')), aboutChip = R(q('[data-testid="about-link"]'));
  let hit = null;
  if (fs) { const e = document.elementFromPoint((fs.l + fs.r) / 2, (fs.t + fs.b) / 2); hit = e === fsEl || fsEl.contains(e); }
  const items = [...document.querySelectorAll('[data-testid^="mode-list-item-"]')].filter(e => !e.classList.contains('now-sleep-link'));
  const itemOv = fs ? items.some(i => ov(R(i), fs)) : null;
  const op = (s) => { const e = q(s); return e ? getComputedStyle(e).opacity : null; };
  return {
    vw: innerWidth, vh: innerHeight, about, fs, wake, nhs, ul, foot, cookie, chips, aboutChip,
    aboutTxt: q('[data-testid="about-top-button"]').textContent.trim(), aboutChipTxt: q('[data-testid="about-link"]')?.textContent.trim(), aboutChipShown: q('[data-testid="about-link"]')?.innerText.trim(),
    fsTxt: fsEl.textContent.trim(), stopped: q('[data-testid="safety-stop-button"]').dataset.stopped,
    fs_left_delta: fs && wake ? fs.l - wake.l : null, fs_gap_below_wake: fs && wake ? fs.t - wake.b : null, nhs_gap_below_fs: fs && nhs ? nhs.t - fs.b : null,
    ov_fs_wake: ov(fs, wake), ov_fs_nhs: ov(fs, nhs), ov_fs_ul: ov(fs, ul), ov_fs_items: itemOv, ov_fs_foot: ov(fs, foot), ov_fs_about: ov(fs, about), ov_fs_cookie: ov(fs, cookie),
    ov_about_ul: ov(about, ul), ov_about_nav: ov(about, nav), ov_about_title: ov(about, title), ov_about_cookie: ov(about, cookie), ov_about_wake: ov(about, wake), ov_about_ns: ov(about, ns),
    ov_nhs_foot: ov(nhs, foot), ov_wake_ul: ov(wake, ul), ov_cookie_nav: ov(cookie, nav),
    fsInView: fs ? fs.l >= 0 && fs.r <= innerWidth && fs.t >= 0 && fs.b <= innerHeight : null, nhsInView: nhs ? nhs.b <= innerHeight : null,
    chipsFit: chips ? chips.l >= 0 && chips.r <= innerWidth : null, chipsWrap: chips ? chips.b - chips.t : null, docOverflowX: document.documentElement.scrollWidth > innerWidth,
    fsHit: hit, op_fs: op('[data-testid="fullscreen-link"]'), op_about: op('[data-testid="about-top-button"]'), op_wake: op('[data-testid="safety-stop-button"]'),
    effect: q('[data-testid="effect-flash"]')?.dataset.effect, idle: q('.stage').classList.contains('is-idle'),
  };
}
