# Round 184 sun sync: layout/idle measurement (paste body into browser_automation)
MEASURE = """() => {
  const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return {l:b.left,t:b.top,r:b.right,b:b.bottom,w:b.width,h:b.height}; };
  const vw = innerWidth, vh = innerHeight;
  const chips = [...document.querySelectorAll('.bottom-chips > *')];
  const parts = [];
  chips.forEach(c => { if (c.classList.contains('sun-sync')) parts.push(...c.children); else parts.push(c); });
  const named = parts.map(p => ({n: p.dataset.testid || p.className, ...r(p)})).filter(p => p.w > 0);
  const issues = [];
  named.forEach(p => { if (p.l < -0.5 || p.r > vw + 0.5 || p.t < -0.5 || p.b > vh + 0.5) issues.push('offscreen:' + p.n + JSON.stringify([Math.round(p.l),Math.round(p.r),Math.round(p.b)])); });
  const ov = (a, b) => a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1;
  for (let i = 0; i < named.length; i++) for (let j = i + 1; j < named.length; j++) if (ov(named[i], named[j])) issues.push('chipOverlap:' + named[i].n + '/' + named[j].n);
  const others = [...document.querySelectorAll('.title-stack, .title-stack > *, [data-testid=morning-list], [data-testid=mode-list], .sleep-panel, [data-testid=safety-stop-button]')].map(e => ({n: e.dataset.testid || e.className, ...r(e)})).filter(p => p.w > 0);
  named.forEach(p => others.forEach(o => { if (ov(p, o)) issues.push('overlap:' + p.n + ' x ' + o.n); }));
  const bc = document.querySelector('.bottom-chips');
  if (bc && bc.scrollWidth > bc.clientWidth + 1) issues.push('bcScroll ' + bc.scrollWidth + '>' + bc.clientWidth);
  if (document.documentElement.scrollWidth > vw + 1) issues.push('docScrollX ' + document.documentElement.scrollWidth);
  const sel = document.querySelector('[data-testid=sun-zone-select]');
  return {n: named.length, issues, sun: r(document.querySelector('[data-testid=sun-sync-button]')), sel: r(sel), rows: [...new Set(named.map(p => Math.round(p.t)))]};
}"""
