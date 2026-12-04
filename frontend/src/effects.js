import { glow, makeFish, moveFish, drawMutantFish } from "@/vessels";
import { afx } from "@/afx";
import { mayday } from "@/maydayMode";
import { milkyway } from "@/milkyway";
import { paralysis } from "@/paralysis";
import { hypnagogic } from "@/hypnagogic";
import { eyelid } from "@/eyelid";
import { exploding } from "@/explodingHead";
import { pruritus } from "@/pruritus";
import { rbdEvents } from "@/rbdSounds";
import { parasomnia } from "@/parasomnia";
import { phosphenes } from "@/phosphenes";
import { sleepwalking } from "@/sleepwalking";
import { morning } from "@/morning";
import { stillwater } from "@/stillwater";
import { NEW_MORNING } from "@/morningModes";
import { dreaming } from "@/dreaming";

const rand = (a, b) => a + Math.random() * (b - a);


const eigengrau = {
  id: "eigengrau",
  name: "Eigengrau",
  subtitle: "The intrinsic grey of the dark-adapted eye",
  init(w, h) {
    const c = document.createElement("canvas");
    c.width = Math.ceil(w / 4);
    c.height = Math.ceil(h / 4);
    return { c, cx: c.getContext("2d"), sparks: [] };
  },
  draw(ctx, w, h, t, s, p, k) {
    const { c, cx } = s;
    const img = cx.createImageData(c.width, c.height);
    const d = img.data;
    const breathe = Math.sin(t * 0.4) * 1.5 + p * 8;
    for (let i = 0; i < d.length; i += 4) {
      // Round 255: back to the level before the Round 162 darkening: very dark, with visible living grey grain
      const v = 7 + breathe + Math.random() * 9;
      d[i] = v;
      d[i + 1] = v;
      d[i + 2] = v + 3;
      d[i + 3] = 255;
    }
    cx.putImageData(img, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(c, 0, 0, w, h);
    if (Math.random() < 0.12 + p * 0.5) {
      s.sparks.push({ x: rand(0, w), y: rand(0, h), r: rand(10, 60 + p * 80), life: 1, hue: rand(180, 320) - p * 150 });
    }
    ctx.globalCompositeOperation = "lighter";
    s.sparks = s.sparks.filter((sp) => {
      sp.life -= 0.012 * k;
      glow(ctx, sp.x, sp.y, sp.r, `${sp.hue},${50 + p * 40}%,60%`, sp.life * (0.07 + p * 0.05));
      return sp.life > 0;
    });
  },
};




const dream = {
  id: "dream",
  name: "Insomnia",
  subtitle: "Cannot sleep: dark yellow shapes mutating in the grey behind your eyelids",
  init(w, h) {
    return { bg: eigengrau.init(w, h), school: Array.from({ length: 9 }, () => makeFish(w, h)) };
  },
  draw(ctx, w, h, t, s, p, k, fctx = ctx) {
    eigengrau.draw(ctx, w, h, t, s.bg, p, k);
    s.school.forEach((f) => {
      moveFish(f, w, h, t, k * 1.2);
      drawMutantFish(fctx, f, t, 0.07 + p * 0.03);
    });
  },
};

const apnoea = {
  ...eigengrau,
  id: "apnoea",
  name: "Sleep Apnoea",
  subtitle: "Silence, then a sudden gasp for air after not breathing in your sleep",
};

// REM sleep behaviour disorder: massive random jolts of the whole stage (the grey is too even to show a canvas-only shake)
const JOLT_MS = 900;
const rbd = {
  ...eigengrau,
  id: "rbd",
  name: "RBD",
  subtitle: "REM sleep behaviour disorder: the body acts out its dreams in huge sudden jolts",
  init(w, h) {
    return { ...eigengrau.init(w, h), joltAt: -1e9, nextJolt: performance.now() + rand(2500, 6000), power: 1 };
  },
  draw(ctx, w, h, t, s, p, k) {
    eigengrau.draw(ctx, w, h, t, s, p, k);
    const now = performance.now();
    if (now > s.nextJolt) {
      s.joltAt = now;
      s.power = rand(0.7, 1);
      s.nextJolt = now + rand(3500, 11000);
      window.__rbdJolts = (window.__rbdJolts || 0) + 1;
      rbdEvents.onJolt?.(s.power);
    }
    const age = now - s.joltAt;
    const style = ctx.canvas.parentElement.style;
    if (age < JOLT_MS) {
      const a = (1 - age / JOLT_MS) ** 2 * s.power;
      style.transform = `translate(${rand(-1, 1) * 95 * a}px, ${rand(-1, 1) * 75 * a}px) rotate(${rand(-1, 1) * 3.5 * a}deg)`;
      window.__rbdShake = a;
    } else if (style.transform) {
      style.transform = "";
      window.__rbdShake = 0;
    }
  },
};

// Round 256: Eigengrau alone gets a lighter, much finer and denser living grain (other modes keep the shared grey)
const TILE = 192;
const eigengrauFine = {
  ...eigengrau,
  init() {
    const c = document.createElement("canvas");
    c.width = TILE;
    c.height = TILE;
    return { c, cx: c.getContext("2d"), sparks: [] };
  },
  draw(ctx, w, h, t, s, p, k) {
    const { c, cx } = s;
    const img = cx.createImageData(TILE, TILE);
    const d = img.data;
    const breathe = Math.sin(t * 0.4) * 1.5 + p * 8;
    // Round 258: the grain breathes (about 8 s a breath): denser and stronger, then thinner and softer, around the same mean
    const b = 0.5 + 0.5 * Math.sin((performance.now() / 8000) * Math.PI * 2);
    const dens = 0.6 + 0.4 * b, amp = 7 + 4 * b;
    for (let i = 0; i < d.length; i += 4) {
      const v = 15.5 + breathe + (Math.random() < dens ? (Math.random() * 2 - 1) * amp : 0);
      d[i] = v;
      d[i + 1] = v;
      d[i + 2] = v + 3;
      d[i + 3] = 255;
    }
    cx.putImageData(img, 0, 0);
    const ox = Math.floor(Math.random() * TILE), oy = Math.floor(Math.random() * TILE);
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    ctx.imageSmoothingEnabled = false;
    ctx.translate(-ox, -oy);
    ctx.fillStyle = ctx.createPattern(c, "repeat");
    ctx.fillRect(0, 0, w + TILE, h + TILE);
    ctx.restore();
    if (Math.random() < 0.12 + p * 0.5) {
      s.sparks.push({ x: rand(0, w), y: rand(0, h), r: rand(10, 60 + p * 80), life: 1, hue: rand(180, 320) - p * 150 });
    }
    ctx.globalCompositeOperation = "lighter";
    s.sparks = s.sparks.filter((sp) => {
      sp.life -= 0.012 * k;
      glow(ctx, sp.x, sp.y, sp.r, `${sp.hue},${50 + p * 40}%,60%`, sp.life * (0.07 + p * 0.05));
      return sp.life > 0;
    });
  },
};

export const EFFECTS = [eigengrauFine, eyelid, dream, afx, paralysis, hypnagogic, exploding, pruritus, parasomnia, phosphenes, apnoea, rbd, sleepwalking, dreaming, mayday, milkyway, morning, stillwater, ...NEW_MORNING];
export const ACID_MODES = ["afx", "mayday"];
export const MORNING_MODES = ["morning", "stillwater", ...NEW_MORNING.map((e) => e.id)];
