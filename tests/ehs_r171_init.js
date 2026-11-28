(() => {
  // r171: record silent flashes (time, bangs/log/meter at that moment), blasts, flashes, ducks, shakes
  window.__r171 = { silent: [], cracks: [], flashes: [], ducks: [], shakes: [], px: [] };
  let ls = 0, lc = 0, lf = 0, ld = 0, lastShake = false, sample = 0;
  const tick = () => {
    const R = window.__r171, now = Math.round(performance.now());
    const s = window.__headSilentFlashes || 0, c = window.__headCracks || 0, f = window.__headFlashes || 0, d = window.__ambientDucks || 0;
    if (s > ls) { R.silent.push({ t: now, bangs: window.__hypnoBangs || 0, log: (window.__ehsLog || []).length, db: window.__meter ? Math.round(window.__meter()) : null, amb: !!window.__ambientOn }); ls = s; }
    if (c > lc) { R.cracks.push({ t: now, bangs: window.__hypnoBangs || 0 }); lc = c; }
    if (f > lf) { R.flashes.push({ t: now, strong: !!(window.__hypnoStrongNow) }); lf = f; sample = 2; }
    if (d > ld) { R.ducks.push(now); ld = d; }
    const cv = document.querySelector("[data-testid=canvas-experience]") || document.querySelector("canvas");
    if (cv) {
      const sh = !!cv.style.transform;
      if (sh && !lastShake) R.shakes.push(now);
      lastShake = sh;
      if (sample > 0) { sample--; try { const g = cv.getContext("2d"); R.px.push(Array.from(g.getImageData(Math.floor(cv.width * 0.1), Math.floor(cv.height * 0.1), 1, 1).data).slice(0, 3)); } catch (e) { R.px.push(String(e)); } }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})();
