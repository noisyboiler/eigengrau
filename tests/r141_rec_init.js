// Round 141 train-sound probe: finds the train "hits" gain (GainNode feeding a ConvolverNode) and exposes
// window.__rec(names, secs) -> records raw samples of named nodes (hits, vol, other, master) via ScriptProcessor.
(() => {
  const origConnect = AudioNode.prototype.connect;
  window.__R = {};
  AudioNode.prototype.connect = function (dest, ...rest) {
    try {
      if (this instanceof GainNode && dest instanceof GainNode && window.__P && dest === window.__P.bus) window.__R.cand = this;
      if (this instanceof GainNode && dest instanceof ConvolverNode && this === window.__R.cand) { window.__R.hits = this; window.__R.n = (window.__R.n || 0) + 1; }
    } catch (e) {}
    return origConnect.call(this, dest, ...rest);
  };
  window.__rec = (names, secs) => new Promise((res) => {
    const P = window.__P || {};
    const map = { hits: window.__R.hits, vol: P.vol, other: P.otherSum, master: P.lim };
    const ctx = (P.ctx || map.hits.context);
    const n = names.length;
    const merger = ctx.createChannelMerger(n);
    names.forEach((k, i) => { const g = ctx.createGain(); origConnect.call(map[k], g); origConnect.call(g, merger, 0, i); });
    const sp = ctx.createScriptProcessor(4096, n, n);
    const out = names.map(() => []);
    const need = Math.ceil(ctx.sampleRate * secs);
    let got = 0;
    const t0 = ctx.currentTime;
    sp.onaudioprocess = (e) => {
      if (got >= need) return;
      for (let i = 0; i < n; i++) { const d = e.inputBuffer.getChannelData(i); for (let j = 0; j < d.length; j++) out[i].push(+d[j].toFixed(5)); }
      got += e.inputBuffer.length;
      if (got >= need) { sp.disconnect(); merger.disconnect(); res({ sr: ctx.sampleRate, t0, data: Object.fromEntries(names.map((k, i) => [k, out[i]])) }); }
    };
    const z = ctx.createGain(); z.gain.value = 0;
    origConnect.call(merger, sp); origConnect.call(sp, z); origConnect.call(z, ctx.destination);
  });
})();
