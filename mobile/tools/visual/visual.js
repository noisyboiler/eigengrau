// Eigengrau visual engine for the iPhone app: the website's own canvas modes, driven by messages from React Native.
import { EFFECTS, MORNING_MODES } from "@/effects";
import { createVessels, drawVessels, rave as raveFlag } from "@/vessels";
import { hypno } from "@/hypnoSounds";
import { makeBird, drawBird } from "@/birdsong";

const $ = (id) => document.getElementById(id);
const stage = $("stage"), canvas = $("cv"), fish = $("fish");
const ctx = canvas.getContext("2d"), fctx = fish.getContext("2d");
const post = (m) => {
  const s = JSON.stringify(m);
  if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(s);
  else if (window.parent !== window) window.parent.postMessage(s, "*");
};

let effect = EFFECTS.find((e) => e.id === "eigengrau");
let state, vessels, raf, last = performance.now(), t = 0, paused = false, joltPending = false;
const pressure = 0;

const setClasses = () => {
  const id = effect.id;
  stage.className = ["stage", id === "dream" && "is-dream", (id === "hypnagogic" || id === "exploding") && "is-black",
    (id === "phosphenes" || MORNING_MODES.includes(id)) && "is-bright", rave && "is-raving"].filter(Boolean).join(" ");
};
let rave = false;

const resize = () => {
  canvas.width = fish.width = window.innerWidth;
  canvas.height = fish.height = window.innerHeight;
  ctx.fillStyle = "#0a0a0c";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  fctx.clearRect(0, 0, canvas.width, canvas.height);
  state = effect.init(canvas.width, canvas.height);
  vessels = createVessels(canvas.width, canvas.height);
};

const loop = (now) => {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!paused) {
    const k = 0.4 * (1 + pressure * 1.5);
    t += dt * k;
    const kf = k * dt * 60;
    fctx.globalCompositeOperation = "destination-out";
    fctx.fillStyle = "rgba(0,0,0,0.12)";
    fctx.fillRect(0, 0, fish.width, fish.height);
    // RBD jolts follow the thuds in the app's sound, not their own clock
    if (effect.id === "rbd" && state) { state.nextJolt = joltPending ? 0 : Infinity; joltPending = false; }
    try {
      effect.draw(ctx, canvas.width, canvas.height, t, state, pressure, kf, fctx);
      if (effect.id === "dream") drawVessels(fctx, vessels, canvas.width, canvas.height, t, pressure, kf);
    } catch (e) { post({ t: "error", msg: String(e && e.message) }); }
  }
  raf = requestAnimationFrame(loop);
};

const flashLayer = () => {
  const f = document.createElement("div");
  f.className = "effect-flash";
  stage.appendChild(f);
  setTimeout(() => f.remove(), 1500);
};

const setMode = (id) => {
  const next = EFFECTS.find((e) => e.id === id);
  if (!next || next === effect) return;
  effect = next;
  stage.style.transform = "";
  setClasses();
  resize();
  flashLayer();
};

// Dawn glow with its chorus of birds after waking from SLEEP
const dawn = () => {
  const wrap = $("dawn");
  wrap.innerHTML = '<div class="dawn-glow"><canvas class="dawn-birds"></canvas></div>';
  const c = wrap.querySelector("canvas"), dctx = c.getContext("2d");
  const w = (c.width = window.innerWidth), h = (c.height = window.innerHeight);
  const start = performance.now();
  const birds = Array.from({ length: 14 }, (_, i) => {
    const b = makeBird(w, h, -60 - Math.abs(i - 6.5) * 45 - Math.random() * 30);
    b.y = h * 0.42 + (i - 6.5) * h * 0.035 + (Math.random() - 0.5) * 30;
    b.vx = w / 520;
    return b;
  });
  let id;
  const fr = (now) => {
    const tt = (now - start) / 1000;
    dctx.clearRect(0, 0, w, h);
    birds.forEach((b) => { b.x += b.vx; b.y += Math.sin(tt * 2 + b.ph) * 0.4 - 0.12; drawBird(dctx, b, tt, true); });
    if (tt < 12) id = requestAnimationFrame(fr); else wrap.innerHTML = "";
  };
  id = requestAnimationFrame(fr);
  setTimeout(() => { cancelAnimationFrame(id); wrap.innerHTML = ""; }, 12100);
};

// Round 197 moon: tonight's real phase, faint, in Eigengrau only
const moon = ({ show, age, lit }) => {
  const el = $("moon");
  if (!show) { el.innerHTML = ""; return; }
  const waxing = age < 29.530588853 / 2, r = 50, rx = r * Math.abs(1 - 2 * lit), gibbous = lit > 0.5;
  const outer = waxing ? 1 : 0, term = waxing ? (gibbous ? 1 : 0) : (gibbous ? 0 : 1);
  const d = `M 0 ${-r} A ${r} ${r} 0 0 ${outer} 0 ${r} A ${rx} ${r} 0 0 ${term} 0 ${-r} Z`;
  el.innerHTML = `<div class="sky-moon"><svg viewBox="-60 -60 120 120"><defs><radialGradient id="mg"><stop offset="0.6" stop-color="rgba(220,225,240,0.18)"/><stop offset="1" stop-color="rgba(220,225,240,0)"/></radialGradient></defs><circle r="60" fill="url(#mg)" opacity="${0.3 + 0.7 * lit}"/><circle r="${r}" fill="rgba(200,205,225,0.06)"/><path d="${d}" fill="rgba(226,229,240,0.62)"/></svg></div>`;
};

// Dream Journal: the current dreamscape as a postcard
const snap = () => {
  const c = document.createElement("canvas");
  c.width = canvas.width; c.height = canvas.height;
  const x = c.getContext("2d");
  x.drawImage(canvas, 0, 0);
  x.drawImage(fish, 0, 0);
  const d = new Date();
  const size = Math.max(14, Math.round(c.width / 70));
  x.font = `italic ${size}px "Cormorant Garamond", Georgia, serif`;
  x.textAlign = "right";
  x.fillStyle = "rgba(230,222,250,0.6)";
  x.fillText(`eigengrau · a dream, ${d.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })}`, c.width - size * 1.5, c.height - size * 1.5);
  post({ t: "snap", data: c.toDataURL("image/png") });
};

// Round 280: the website's Sleepwalking doors look for ".hud-bottom" buttons and ".stage .side .hud-modes";
// the app's own controls live outside this page, so invisible stand-ins mirror their places
let lastLayout = "";
const layout = ({ bottom, list }) => {
  let hb = document.querySelector(".hud-bottom");
  if (!hb) {
    hb = document.createElement("div");
    hb.className = "hud-bottom";
    hb.style.cssText = "position:absolute;left:0;top:0;width:1px;height:1px;opacity:0;pointer-events:none";
    hb.innerHTML = '<button tabindex="-1" style="position:absolute;left:0;width:10px;height:10px;padding:0;border:0"></button>';
    document.body.appendChild(hb);
    const side = document.createElement("div");
    side.className = "side";
    side.style.cssText = "position:absolute;left:0;top:0;width:1px;height:1px;opacity:0;pointer-events:none";
    side.innerHTML = '<div class="hud-modes" style="position:absolute"></div>';
    stage.appendChild(side);
  }
  hb.firstChild.style.top = `${bottom}px`;
  hb.firstChild.style.display = bottom ? "block" : "none";
  const ml = document.querySelector(".stage .side .hud-modes");
  ml.style.display = list ? "block" : "none";
  if (list) Object.assign(ml.style, { left: `${list.l}px`, top: `${list.t}px`, width: `${list.r - list.l}px`, height: `${list.b - list.t}px` });
  const key = JSON.stringify([bottom, list]);
  // the doors re-place themselves when they next look (as on a screen-size change)
  if (key !== lastLayout && state && effect.id === "sleepwalking") state.size = "";
  lastLayout = key;
};

window.eg = (m) => {
  switch (m.t) {
    case "mode": setMode(m.id); break;
    case "sleep": hypno.sleep = !!m.on; break;
    case "flash": hypno.flashAt = performance.now(); hypno.flashes = (hypno.flashes || 0) + 1; hypno.strong = !!m.strong; hypno.forced = false; break;
    case "jolt": joltPending = true; break;
    case "rave": rave = !!m.on; raveFlag.on = rave; setClasses(); break;
    case "dawn": dawn(); break;
    case "moon": moon(m); break;
    case "pause": paused = !!m.on; break;
    case "snap": snap(); break;
    // Round 280: where the app's mode list and bottom buttons are, as stand-in elements the website's door layout can read
    case "layout": layout(m); break;
    // Round 280: a tap in the app (Sleepwalking doors), handed to the website's own pointer listener
    case "point": {
      let ev;
      try { ev = new PointerEvent("pointerdown", { clientX: m.x, clientY: m.y }); } catch { ev = new Event("pointerdown"); ev.clientX = m.x; ev.clientY = m.y; }
      window.dispatchEvent(ev);
      break;
    }
    default: break;
  }
};
window.addEventListener("message", (e) => { try { const m = typeof e.data === "string" ? JSON.parse(e.data) : e.data; if (m && m.t) window.eg(m); } catch { /* not ours */ } });
window.addEventListener("resize", resize);
setClasses();
resize();
raf = requestAnimationFrame(loop);
post({ t: "ready" });
