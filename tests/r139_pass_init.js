// Round 139 passing-train / train-volume probe: finds train bus (GainNode->LP1800), air (LP1800), vol (GainNode that air feeds), wet (GainNode after LP1000 feeding vol).
// Taps: train output (vol -> analyser), music/other inputs to limiter (sum -> analyser), master (limiter out), postMute.
(() => {
  const origConnect = AudioNode.prototype.connect;
  const an = (ctx) => { const a = ctx.createAnalyser(); a.fftSize = 4096; a.smoothingTimeConstant = 0; return a; };
  const tapped = new WeakSet();
  const fars = new WeakSet();
  window.__P = { trains: 0 };
  AudioNode.prototype.connect = function (dest, ...rest) {
    try {
      const ctx = this.context, P = window.__P;
      const L = (this instanceof DynamicsCompressorNode && this.threshold.value === -3) ? this : (dest instanceof DynamicsCompressorNode && dest.threshold.value === -3) ? dest : null;
      if (L && !tapped.has(L)) {
        tapped.add(L); P.lim = L; origConnect.call(L, (P.master = an(ctx)));
        P.ctx = ctx; P.otherSum = ctx.createGain(); P.other = an(ctx); origConnect.call(P.otherSum, P.other);
      }
      if (false) {
        tapped.add(this); P.lim = this; P.ctx = ctx; P.master = an(ctx); origConnect.call(this, P.master);
        P.otherSum = ctx.createGain(); P.other = an(ctx); origConnect.call(P.otherSum, P.other);
      }
      if (this instanceof GainNode && dest === ctx.destination && !tapped.has(this)) { tapped.add(this); P.postMute = an(ctx); origConnect.call(this, P.postMute); }
      if (this instanceof GainNode && dest instanceof BiquadFilterNode && dest.type === "lowpass" && Math.abs(dest.frequency.value - 1800) < 1) { P.bus = this; }
      if (this instanceof BiquadFilterNode && this.type === "lowpass" && Math.abs(this.frequency.value - 1800) < 1 && dest instanceof GainNode) { P.air = this; P.vol = dest; P.trains++; try { dest.disconnect(P.otherSum); } catch (e) {} P.trainOut = an(ctx); origConnect.call(dest, P.trainOut); }
      if (this instanceof BiquadFilterNode && this.type === "lowpass" && Math.abs(this.frequency.value - 1000) < 1 && dest instanceof GainNode) fars.add(dest);
      if (this instanceof GainNode && fars.has(this) && dest === P.vol) P.wet = this;
      if (P.lim && dest === P.lim && this instanceof AudioNode) {
        if (this === P.vol) { P.trainOut = an(ctx); origConnect.call(this, P.trainOut); }
        else if (!tapped.has(this)) { tapped.add(this); origConnect.call(this, P.otherSum); }
      }
    } catch (e) {}
    return origConnect.call(this, dest, ...rest);
  };
  const td = (a) => { if (!a) return null; const d = new Float32Array(a.fftSize); a.getFloatTimeDomainData(d); let s = 0, p = 0; for (const v of d) { s += v * v; p = Math.max(p, Math.abs(v)); } return { rms: +(20 * Math.log10(Math.sqrt(s / d.length) || 1e-6)).toFixed(1), pk: +(20 * Math.log10(p || 1e-6)).toFixed(1) }; };
  window.__td = td;
  window.__samp = [];
  window.__sampStart = (ms = 250) => {
    window.__samp = [];
    clearInterval(window.__sid);
    window.__sid = setInterval(() => {
      const P = window.__P; if (!P.ctx) return;
      window.__samp.push({ t: +P.ctx.currentTime.toFixed(2), wall: Date.now(), bus: P.bus ? +P.bus.gain.value.toFixed(3) : null, air: P.air ? Math.round(P.air.frequency.value) : null,
        wet: P.wet ? +P.wet.gain.value.toFixed(2) : null, vol: P.vol ? +P.vol.gain.value.toFixed(3) : null,
        train: td(P.trainOut), other: td(P.other), master: td(P.master), post: td(P.postMute), passes: window.__trainPasses || 0, red: P.lim ? +P.lim.reduction.toFixed(2) : 0 });
    }, ms);
  };
  window.__sampStop = () => clearInterval(window.__sid);
})();
