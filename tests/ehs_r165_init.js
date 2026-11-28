(() => {
  // r165: speed up EHS loop, record flash times, sample flash pixel colour, shake
  window.__errs = [];
  window.addEventListener("error", (e) => window.__errs.push(String(e.message)));
  window.__flashT = []; window.__px = []; window.__shakes = 0; window.__crackT = [];
  let lh = 0, lc = 0, sampleFrames = 0, lastShake = false;
  const tick = () => {
    const h = window.__headFlashes || 0, c = window.__headCracks || 0;
    if (c > lc) { window.__crackT.push(performance.now()); lc = c; }
    if (h > lh) { window.__flashT.push(performance.now()); lh = h; sampleFrames = 3; }
    const cv = document.querySelector("canvas");
    if (cv && sampleFrames > 0) {
      sampleFrames--;
      try {
        const ctx = cv.getContext("2d");
        const pts = [[0.5,0.5],[0.1,0.1],[0.9,0.9],[0.2,0.8],[0.8,0.2]];
        const row = pts.map(([x,y]) => Array.from(ctx.getImageData(Math.floor(cv.width*x), Math.floor(cv.height*y), 1, 1).data));
        window.__px.push(row);
      } catch (e) { window.__px.push(String(e)); }
    }
    if (cv) { const s = !!cv.style.transform; if (s && !lastShake) window.__shakes++; lastShake = s; }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  const oST = window.setTimeout;
  window.setTimeout = function (fn, ms, ...a) {
    if (typeof ms === "number" && ms >= 2500 && ms <= 12100 && String(fn).includes("loop")) ms = ms / Number(localStorage.getItem("__spd") || 20);
    return oST.call(this, fn, ms, ...a);
  };
})();
(() => {
  // record every EHS sound name with timestamp
  window.__snd = []; let v;
  Object.defineProperty(window, "__ehsSound", { configurable: true, get: () => v, set: (x) => { v = x; window.__snd.push([x, performance.now()]); } });
  let lf = 0; window.__fl = [];
  const t = () => { const f = window.__headFlashes || 0; if (f > lf) { window.__fl.push(performance.now()); lf = f; } requestAnimationFrame(t); };
  requestAnimationFrame(t);
})();
