# Round 189 charity footer: overlap + clickability probe (paste into browser_automation)
CF_MEASURE = """() => {
  const r = (el) => { const b = el.getBoundingClientRect(); return {l:b.left,t:b.top,r:b.right,b:b.bottom,w:b.width,h:b.height}; };
  const vw = innerWidth, vh = innerHeight, issues = [];
  const cf = document.querySelector('[data-testid=charity-footer]');
  if (!cf) return {issues: ['no charity footer']};
  const links = [...cf.querySelectorAll('a')];
  const ov = (a, b) => a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1;
  const vis = (e) => { const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none' && parseFloat(s.opacity) > 0.05 && e.getBoundingClientRect().width > 0; };
  const sel = '.bottom-chips > *, .sun-sync > *, .title-stack > *, [data-testid=morning-list], [data-testid=morning-list] li, [data-testid=morning-sleep-button], [data-testid=mode-list], .sleep-panel, [data-testid=safety-stop-button], [data-testid=guide-status], [data-testid=legal-link], .soft-link, .fs-corner';
  const others = [...document.querySelectorAll(sel)].filter(vis).map(e => ({n: e.dataset.testid || e.className, ...r(e)}));
  const parts = [cf.querySelector('.cf-label'), ...links].map(e => ({n: e.dataset.testid || e.className, ...r(e)}));
  parts.forEach(p => {
    if (p.l < -0.5 || p.r > vw + 0.5 || p.t < -0.5 || p.b > vh + 0.5) issues.push('offscreen:' + p.n);
    others.forEach(o => { if (ov(p, o)) issues.push('overlap:' + p.n + ' x ' + o.n + ' ' + JSON.stringify([Math.round(o.l), Math.round(o.t), Math.round(o.r), Math.round(o.b)])); });
  });
  links.forEach(a => { const b = a.getBoundingClientRect(); const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
    if (!(hit === a || a.contains(hit))) issues.push('notClickable:' + a.dataset.testid + ' hit=' + (hit ? (hit.dataset.testid || hit.className || hit.tagName) : 'null')); });
  const ml = document.querySelector('[data-testid=morning-list]');
  const msb = document.querySelector('[data-testid=morning-sleep-button]');
  if (msb && vis(msb)) { const a = r(msb); if (a.r > vw + 0.5 || a.b > vh + 0.5 || a.l < 0) issues.push('msbOffscreen'); if (msb.scrollWidth > msb.clientWidth + 1) issues.push('msbOverflow');
    if (ml) { const m = r(ml); if (a.r > m.r + 1 || a.l < m.l - 1) issues.push('msbOutsideList ' + JSON.stringify([a.l, a.r, m.l, m.r])); } }
  if (document.documentElement.scrollWidth > vw + 1) issues.push('docScrollX');
  return {issues, cf: r(cf), op: getComputedStyle(cf).opacity, top: Math.round(r(cf).t)};
}"""
