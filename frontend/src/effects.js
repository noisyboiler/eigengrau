import { glow, makeFish, moveFish, drawMutantFish } from "@/vessels";
import { afx } from "@/afx";
import { mayday } from "@/maydayMode";
import { milkyway } from "@/milkyway";
import { paralysis } from "@/paralysis";
import { hypnagogic } from "@/hypnagogic";
import { eyelid } from "@/eyelid";
import { exploding } from "@/explodingHead";
import { pruritus } from "@/pruritus";
import { parasomnia } from "@/parasomnia";
import { phosphenes } from "@/phosphenes";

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
      glow(ctx, sp.x, sp.y, sp.r, `${sp.hue},${50 + p * 40}%,60%`, sp.life * (0.1 + p * 0.06));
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

export const EFFECTS = [eigengrau, dream, afx, paralysis, hypnagogic, eyelid, exploding, pruritus, parasomnia, phosphenes, mayday, milkyway];
export const ACID_MODES = ["afx", "mayday"];
