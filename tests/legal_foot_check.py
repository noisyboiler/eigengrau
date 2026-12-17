# Round 337: legal-foot footer link reachability/overlap checks (paste body into browser_automation)
CHECK_JS = """() => {
  const l = document.querySelector('[data-testid="legal-link"]');
  if (!l) return {missing: true};
  const r = l.getBoundingClientRect();
  const cx = r.left + r.width/2, cy = r.top + r.height/2;
  const top = document.elementFromPoint(cx, cy);
  const topOk = !!top && (top === l || l.contains(top));
  const inAbout = !!l.closest('[data-testid="about-links"]');
  const sels = ['[data-testid="modal-options-link"]','[data-testid="eigengrau-mark"]','[data-testid="secret-row"] .ml-item','[data-testid="cycle-timer"]','.hud-bottom[data-modal=open] [data-testid="modal-options-panel"]','[data-testid="charity-footer"]','[data-testid="side-switch"] button','.bottom-right *'];
  const hits = [];
  for (const s of sels) for (const e of document.querySelectorAll(s)) {
    const b = e.getBoundingClientRect(); const cs = getComputedStyle(e);
    if (!b.width || !b.height || cs.visibility==='hidden' || parseFloat(cs.opacity)===0 || e.dataset.hidden==='true') continue;
    if (b.left < r.right && b.right > r.left && b.top < r.bottom && b.bottom > r.top) hits.push(s+':'+(e.dataset.testid||e.className)+' '+[b.left,b.top,b.right,b.bottom].map(Math.round));
  }
  const op = getComputedStyle(l).opacity, vis = getComputedStyle(document.querySelector('.legal-foot')).opacity;
  return {rect:[r.left,r.top,r.right,r.bottom].map(Math.round), topOk, top: top && (top.dataset.testid||top.className), inAbout, hits, op, footOp: vis,
          inView: r.left>=0 && r.top>=0 && r.right<=innerWidth && r.bottom<=innerHeight};
}"""
