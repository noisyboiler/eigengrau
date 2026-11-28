// Round 158 apnoea hooks: record limiter output (pre-mute) via ScriptProcessor into window.__recBuf; analyser post-mute; log buffer-source starts
(() => {
  const oc = AudioNode.prototype.connect;
  const tapped = new WeakSet();
  window.__srcLog = [];
  AudioNode.prototype.connect = function (dest, ...rest) {
    try {
      const ctx = this.context;
      if (this instanceof DynamicsCompressorNode && this.threshold.value === -3 && !tapped.has(this)) {
        tapped.add(this); window.__actx = ctx;
        const sp = ctx.createScriptProcessor(4096, 1, 1);
        window.__recBuf = []; window.__rec = false;
        sp.onaudioprocess = (e) => { if (window.__rec) window.__recBuf.push(new Float32Array(e.inputBuffer.getChannelData(0))); };
        oc.call(this, sp); oc.call(sp, ctx.destination);
        const a = ctx.createAnalyser(); a.fftSize = 2048; oc.call(this, a); window.__pre = a;
      }
      if (this instanceof GainNode && ctx && dest === ctx.destination && !tapped.has(this)) {
        tapped.add(this); const a = ctx.createAnalyser(); a.fftSize = 2048; oc.call(this, a); window.__post = a;
      }
    } catch (e) {}
    return oc.call(this, dest, ...rest);
  };
  const st = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...a) {
    try { window.__srcLog.push({ echoed: window.__gaspEchoed, echoN: window.__echoed || 0, t: this.context.currentTime, dur: this.buffer ? this.buffer.duration : 0, ch: this.buffer ? this.buffer.numberOfChannels : 0, rate: this.playbackRate.value, loop: this.loop }); } catch (e) {}
    return st.apply(this, a);
  };
  window.__lvl = (which) => { const a = window[which]; if (!a) return null; const d = new Float32Array(a.fftSize); a.getFloatTimeDomainData(d); let p = 0; for (const v of d) p = Math.max(p, Math.abs(v)); return 20 * Math.log10(p || 1e-9); };
  window.__dump = () => {
    const bufs = window.__recBuf; let n = 0; for (const b of bufs) n += b.length;
    const out = new Int16Array(n); let o = 0, pk = 0;
    for (const b of bufs) for (const v of b) { pk = Math.max(pk, Math.abs(v)); out[o++] = Math.max(-32767, Math.min(32767, Math.round(v * 32767))); }
    let s = ''; const u8 = new Uint8Array(out.buffer); for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    return { sr: window.__actx.sampleRate, n, peakDb: 20 * Math.log10(pk || 1e-9), b64: btoa(s) };
  };
})();
