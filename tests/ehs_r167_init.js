(() => {
  // r167: speed TNT loop via __tntSpeed, record crack/flash/duck times and canvas shake
  window.__tntSpeed = Number(localStorage.getItem("__tntSpd") || 30);
  window.__errs = [];
  window.addEventListener("error", (e) => window.__errs.push(String(e.message)));
  window.__crackT = []; window.__flashT = []; window.__duckT = []; window.__shakeT = []; window.__px = [];
  let lc = 0, lf = 0, ld = 0, lastShake = false, sample = 0;
  const tick = () => {
    const c = window.__headCracks || 0, f = window.__headFlashes || 0, d = window.__ambientDucks || 0;
    const now = performance.now();
    if (c > lc) { window.__crackT.push(now); lc = c; }
    if (f > lf) { window.__flashT.push(now); lf = f; sample = 2; }
    if (d > ld) { window.__duckT.push(now); ld = d; }
    const cv = document.querySelector("canvas");
    if (cv) {
      const s = !!cv.style.transform;
      if (s && !lastShake) window.__shakeT.push([now, cv.style.transform]);
      if (!s && lastShake && window.__shakeT.length) window.__shakeT[window.__shakeT.length - 1].push(now);
      lastShake = s;
      if (sample > 0) { sample--; try { const g = cv.getContext("2d"); window.__px.push(Array.from(g.getImageData(Math.floor(cv.width * 0.1), Math.floor(cv.height * 0.1), 1, 1).data)); } catch (e) { window.__px.push(String(e)); } }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})();
