import { useEffect } from "react";
import { getAudio, audioStop } from "@/audio";
import { renderVoice, snoreParams, gaspParams } from "@/breathSynth";

const rand = (a, b) => a + Math.random() * (b - a);

const play = (ctx, dest, data, t, peak) => {
  const b = ctx.createBuffer(1, data.length, ctx.sampleRate);
  b.copyToChannel(data, 0);
  const s = ctx.createBufferSource();
  s.buffer = b;
  const g = ctx.createGain();
  g.gain.value = peak;
  s.connect(g).connect(dest);
  s.start(t);
};

// waking with one single huge desperate inhale: a woman's voice catching in her throat as she drags the air in
const gasp = (ctx, dest) => {
  const sec = rand(1.2, 1.45);
  play(ctx, dest, renderVoice(ctx.sampleRate, sec, gaspParams(sec)), ctx.currentTime + 0.03, window.__gaspPeak || 0.45);
};

// one soft woman's snore, a little different every breath
const snore = (ctx, dest, t) => {
  const inS = rand(1.05, 1.4), outS = rand(1.2, 1.6);
  play(ctx, dest, renderVoice(ctx.sampleRate, inS + outS, snoreParams(inS, outS, rand(48, 66), rand(0.75, 1))), t, (window.__snorePeak || 0.05) * rand(0.8, 1.1));
};

export const useApnoea = (on) => {
  useEffect(() => {
    if (!on) return;
    const { ctx, out } = getAudio();
    const bus = ctx.createGain();
    bus.gain.value = 0.7;
    bus.connect(out);
    let timer;
    const sp = () => window.__apnoeaSpeed || 1;
    const live = () => !audioStop.on && ctx.state === "running";
    // a few snores, then breathing stops (tense silence), then the gasp
    const cycle = () => {
      let n = 3 + Math.floor(Math.random() * 4);
      const breathe = () => {
        if (n-- > 0) {
          if (live()) { snore(ctx, bus, ctx.currentTime + 0.05); window.__apnoeaSnores = (window.__apnoeaSnores || 0) + 1; }
          timer = setTimeout(breathe, rand(3800, 4800) / sp());
          return;
        }
        window.__apnoeaPhase = "silence";
        timer = setTimeout(() => {
          if (live()) { gasp(ctx, bus); window.__apnoeaGasps = (window.__apnoeaGasps || 0) + 1; }
          window.__apnoeaPhase = "gasp";
          timer = setTimeout(cycle, rand(4000, 7000) / sp());
        }, rand(6000, 14000) / sp());
      };
      window.__apnoeaPhase = "snoring";
      breathe();
    };
    timer = setTimeout(cycle, 1500 / sp());
    return () => { clearTimeout(timer); setTimeout(() => bus.disconnect(), 5000); };
  }, [on]);
};
