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
  // Round 212: Esc is left to the browser so it simply leaves full screen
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
