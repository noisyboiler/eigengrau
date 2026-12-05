import { getAudio, audioStop } from "@/audio";

const rand = (a, b) => a + Math.random() * (b - a);
let stepBuf = null;
const footstep = (near, pan) => {
  if (audioStop.on || window.__muted || document.hidden || window.__alarmWaiting) return;
  const { ctx, out } = getAudio();
  if (ctx.state !== "running") return;
  if (!stepBuf) {
    stepBuf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.25), ctx.sampleRate);
    const b = stepBuf.getChannelData(0);
    let lp = 0;
    for (let i = 0; i < b.length; i++) { lp += 0.3 * ((Math.random() * 2 - 1) - lp); b[i] = lp; }
  }
  const t = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = stepBuf;
  src.playbackRate.value = rand(0.85, 1.1);
  const lpF = ctx.createBiquadFilter();
  lpF.type = "lowpass";
  lpF.frequency.value = 260 + 380 * near + rand(-40, 40);
  const g = ctx.createGain();
  const peak = (0.03 + 0.05 * near) * rand(0.8, 1);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
  const pn = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  if (pn) pn.pan.value = Math.max(-0.6, Math.min(0.6, pan * 0.6));
  src.connect(lpF).connect(g);
  (pn ? g.connect(pn) : g).connect(out);
  src.start(t);
  src.stop(t + 0.25);
  window.__swSteps = (window.__swSteps || 0) + 1;
};
const IMAGES = [1, 2, 3, 4, 5].map((i) => `/sleepwalk/sw${i}.jpg`);
const HOLD = 24, BLEND = 5, WALK = 15, REST = 4;
// where the visitor is pointing (mouse, or the last tap on a phone)
const ptr = { at: null };
if (typeof window !== "undefined") {
  const move = (e) => { ptr.at = { x: e.clientX, y: e.clientY }; };
  window.addEventListener("pointermove", move, { passive: true });
  window.addEventListener("pointerdown", move, { passive: true });
}

// Round 278: dark paintings of sleepwalkers drift behind; a dark figure walks slowly towards one of three dark doors.
// Point (or tap) at the door you think it is heading for. Once it reaches its door it quietly begins again: no reward, just an endless calm wander.
const rectOf = (sel) => { const e = document.querySelector(sel); return e && e.offsetParent ? e.getBoundingClientRect() : null; };
// Round 280: on phones and short screens the doors fit the free space, clear of the mode list and above the bottom buttons
const compactBox = (w, h) => {
  const tops = [...document.querySelectorAll(".hud-bottom button, .hud-bottom a")].filter((e) => e.offsetParent)
    .map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0 && r.top > h * 0.3).map((r) => r.top);
  const bottom = (tops.length ? Math.min(...tops) : h * 0.76) - 16;
  const ml = rectOf(".stage .side .hud-modes") || rectOf(".stage .side .hud-morning");
  const below = { l: 12, r: w - 12, t: (ml ? ml.bottom : h * 0.45) + 16, b: bottom };
  const beside = { l: (ml ? ml.right : w * 0.4) + 12, r: w - 12, t: Math.max(90, h * 0.16), b: bottom };
  const size = (bx) => Math.min((bx.b - bx.t) * 0.46, ((bx.r - bx.l) / 3) * 0.78);
  return size(below) >= size(beside) ? below : beside;
};
const doorsFor = (w, h) => {
  if (w >= 700 && h >= 500) {
    const dh = Math.min(h * 0.34, 300), dw = dh * 0.46;
    return [0.3, 0.5, 0.7].map((x) => ({ x: x * w, y: h * 0.8 - dh, w: dw, h: dh, glow: 0, open: 0 }));
  }
  const bx = compactBox(w, h), cell = (bx.r - bx.l) / 3;
  const dw = Math.max(18, Math.min((bx.b - bx.t) * 0.46, cell * 0.78, 138)), dh = dw / 0.46;
  return [0, 1, 2].map((i) => ({ x: bx.l + cell * (i + 0.5), y: bx.b - dh, w: dw, h: dh, glow: 0, open: 0 }));
};
const newWalk = (s, w, h) => {
  s.doors = doorsFor(w, h);
  s.size = w + "x" + h;
  s.target = Math.floor(Math.random() * 3);
  s.walk = 0;
  s.rest = 0;
  s.fadeIn = 0;
  s.sx = (s.doors[0].x + s.doors[2].x) / 2 + rand(-0.04, 0.04) * w;
  s.steps = 0;
};

const figure = (ctx, x, y, sc, step, a) => {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sc, sc);
  ctx.globalAlpha = a;
  const bob = Math.sin(step) * 2;
  ctx.fillStyle = "#04050a";
  ctx.strokeStyle = "rgba(160,172,205,0.28)";
  ctx.lineWidth = 1.4 / sc;
  ctx.beginPath();
  ctx.arc(0, -168 + bob, 15, 0, Math.PI * 2);
  ctx.moveTo(-20, -148 + bob);
  ctx.quadraticCurveTo(-30, -90, -24 + Math.sin(step) * 5, 0);
  ctx.lineTo(-6, 0);
  ctx.lineTo(0, -60);
  ctx.lineTo(6, 0);
  ctx.lineTo(24 - Math.sin(step) * 5, 0);
  ctx.quadraticCurveTo(30, -90, 20, -148 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // arms loosely forward
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  ctx.strokeStyle = "#04050a";
  ctx.beginPath();
  ctx.moveTo(-16, -138 + bob); ctx.lineTo(-11, -104 + bob);
  ctx.moveTo(16, -138 + bob); ctx.lineTo(11, -104 + bob);
  ctx.stroke();
  ctx.restore();
};

export const sleepwalking = {
  id: "sleepwalking",
  name: "Sleepwalking",
  subtitle: "Somnambulism: drifting slowly through the dark, not quite awake",
  init(w, h) {
    const imgs = IMAGES.map((src) => { const im = new Image(); im.src = src; return im; });
    const s = { imgs, cur: Math.floor(Math.random() * imgs.length), clock: 0, last: performance.now() };
    newWalk(s, w, h);
    return s;
  },
  draw(ctx, w, h, t, s, p, k) {
    const now = performance.now(), dt = Math.min(0.1, (now - s.last) / 1000) * (window.__swSpeed || 1);
    s.last = now;
    s.clock += dt;
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#05060a";
    ctx.fillRect(0, 0, w, h);
    // the paintings, slowly cross-fading
    const cover = (im, a) => {
      if (!im.complete || !im.naturalWidth) return;
      const r = Math.max(w / im.naturalWidth, h / im.naturalHeight) * (1.04 + 0.02 * Math.sin(t * 0.03));
      ctx.globalAlpha = a;
      ctx.drawImage(im, (w - im.naturalWidth * r) / 2, (h - im.naturalHeight * r) / 2, im.naturalWidth * r, im.naturalHeight * r);
    };
    const phase = s.clock % (HOLD + BLEND);
    if (s.clock > 0 && phase < dt) s.cur = (s.cur + 1) % s.imgs.length;
    const nxt = (s.cur + 1) % s.imgs.length;
    const mix = phase > HOLD ? (phase - HOLD) / BLEND : 0;
    cover(s.imgs[s.cur], 0.5 * (1 - mix));
    if (mix > 0) cover(s.imgs[nxt], 0.5 * mix);
    ctx.globalAlpha = 1;
    // the three dark doors (re-placed if the screen size changes mid-walk)
    if (s.size !== w + "x" + h) { s.doors = doorsFor(w, h); s.size = w + "x" + h; }
    const P = ptr.at;
    const pad = Math.min(12, (s.doors[1].x - s.doors[0].x - s.doors[0].w) / 2);
    const hits = P ? s.doors.map((d, i) => [i, Math.abs(P.x - d.x)]).filter(([i]) => { const d = s.doors[i]; return P.x > d.x - d.w / 2 - pad && P.x < d.x + d.w / 2 + pad && P.y > d.y - pad && P.y < d.y + d.h + pad; }) : [];
    const over = hits.length ? hits.sort((a, b) => a[1] - b[1])[0][0] : -1;
    s.doors.forEach((d, i) => {
      d.glow += ((over === i ? 1 : 0) - d.glow) * 0.04 * k;
      const lx = d.x - d.w / 2;
      if (d.open > 0) {
        const g = ctx.createLinearGradient(lx, 0, lx + d.w, 0);
        g.addColorStop(0, `rgba(150,160,195,${0.22 * d.open})`);
        g.addColorStop(1, `rgba(150,160,195,${0.05 * d.open})`);
        ctx.fillStyle = g;
        ctx.fillRect(lx, d.y, d.w, d.h);
      }
      ctx.fillStyle = "rgba(2,3,6,0.92)";
      ctx.fillRect(lx + d.w * 0.85 * d.open, d.y, d.w * (1 - 0.85 * d.open), d.h);
      ctx.strokeStyle = `rgba(150,160,195,${0.16 + 0.34 * d.glow})`;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(lx, d.y, d.w, d.h);
      ctx.fillStyle = `rgba(150,160,195,${0.22 + 0.3 * d.glow})`;
      ctx.beginPath();
      ctx.arc(lx + d.w * 0.82, d.y + d.h * 0.55, 2.2, 0, Math.PI * 2);
      ctx.fill();
    });
    // the dark figure, walking slowly towards its door
    const d = s.doors[s.target];
    const f = Math.min(1, s.walk / WALK);
    const e = f * f * (3 - 2 * f);
    s.fadeIn = Math.min(1, s.fadeIn + dt / 1.5);
    if (f < 1) {
      s.walk += dt;
    } else {
      s.rest += dt;
      d.open = Math.min(0.35, d.open + dt / 2.5);
    }
    const x = s.sx + (d.x - s.sx) * e, y = h * 1.02 + (d.y + d.h - h * 1.02) * e;
    const sc0 = Math.min(h, 900) / 520, sc1 = Math.min(sc0 * 0.38, (0.8 * d.h) / 185);
    const sc = sc0 + (sc1 - sc0) * e;
    // Round 280: a soft, distant footstep on each footfall, quieter as the figure nears its door
    const n = Math.floor((s.walk * 4.2) / Math.PI);
    if (f < 1 && n > s.steps) { s.steps = n; footstep(1 - 0.7 * e, (x / w) * 2 - 1); }
    const fade = s.fadeIn * (f < 1 ? 1 : Math.max(0, 1 - s.rest / 2.5));
    figure(ctx, x, y, sc, s.walk * 4.2, fade);
    window.__sleepwalk = { target: s.target, walk: +f.toFixed(2), over, doors: s.doors.map((q) => [q.x - q.w / 2, q.y, q.w, q.h].map(Math.round)) };
    if (s.rest > REST) newWalk(s, w, h);
  },
};
