(() => {
  // r167b: tap every node that connects to ctx.destination with an analyser; window.__meter() returns peak dBFS of last ~46ms
  const orig = AudioNode.prototype.connect;
  window.__an = [];
  AudioNode.prototype.connect = function (dest, ...rest) {
    const r = orig.call(this, dest, ...rest);
    try {
      if (dest instanceof AudioDestinationNode && !this.__tapped) {
        this.__tapped = true;
        const a = this.context.createAnalyser(); a.fftSize = 2048;
        orig.call(this, a);
        window.__an.push(a);
      }
    } catch (e) { /* ignore */ }
    return r;
  };
  window.__meter = () => {
    let p = 0;
    for (const a of window.__an) { const b = new Float32Array(a.fftSize); a.getFloatTimeDomainData(b); for (const x of b) p = Math.max(p, Math.abs(x)); }
    return p > 0 ? 20 * Math.log10(p) : -200;
  };
  window.__lv = [];
  setInterval(() => { if (window.__an.length) window.__lv.push([Math.round(performance.now()), Math.round(window.__meter()), !!window.__ambientOn, window.__headCracks || 0]); }, 100);
})();
