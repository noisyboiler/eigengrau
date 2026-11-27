(() => {
  // record flash timestamps + errors; optional speedup of sound loop timers
  window.__errs = [];
  window.addEventListener("error", (e) => window.__errs.push(String(e.message)));
  window.addEventListener("unhandledrejection", (e) => window.__errs.push("rej:" + String(e.reason)));
  window.__flashT = { head: [], hypno: [] };
  let lh = 0, ly = 0;
  const tick = () => {
    const h = window.__headFlashes || 0, y = window.__hypnoFlashes || 0;
    if (h > lh) { for (let i = lh; i < h; i++) window.__flashT.head.push(performance.now()); lh = h; }
    if (y > ly) { for (let i = ly; i < y; i++) window.__flashT.hypno.push(performance.now()); ly = y; }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  if (localStorage.getItem("__speed")) {
    const k = Number(localStorage.getItem("__speed"));
    const oST = window.setTimeout;
    window.setTimeout = function (fn, ms, ...a) {
      if (typeof ms === "number" && ms >= 1500 && ms <= 12100 && String(fn).includes("loop")) ms = ms / k;
      return oST.call(this, fn, ms, ...a);
    };
  }
})();
