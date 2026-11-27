const el = () => document.documentElement;

export const fullElement = () => document.fullscreenElement || document.webkitFullscreenElement || null;

export const enterFull = async () => {
  const e = el();
  const req = e.requestFullscreen || e.webkitRequestFullscreen;
  if (!req) return false;
  try {
    await req.call(e, { navigationUI: "hide" });
  } catch {
    return false;
  }
  // Chrome/Edge: keep Esc for hard stop; hold Esc to leave full screen
  try { await navigator.keyboard?.lock?.(["Escape"]); window.__escLocked = true; } catch { window.__escLocked = false; }
  return true;
};

export const exitFull = () => {
  navigator.keyboard?.unlock?.();
  window.__escLocked = false;
  const ex = document.exitFullscreen || document.webkitExitFullscreen;
  return ex ? Promise.resolve(ex.call(document)).catch(() => {}) : Promise.resolve();
};

export const onFullChange = (fn) => {
  const h = () => { if (!fullElement()) { navigator.keyboard?.unlock?.(); window.__escLocked = false; } fn(!!fullElement()); };
  document.addEventListener("fullscreenchange", h);
  document.addEventListener("webkitfullscreenchange", h);
  return () => {
    document.removeEventListener("fullscreenchange", h);
    document.removeEventListener("webkitfullscreenchange", h);
  };
};
