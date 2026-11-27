(() => {
  const P = (window.AudioContext || window.webkitAudioContext).prototype;
  const B = Object.getPrototypeOf(P);
  window.__oscHypno = 0; window.__oscAll = 0; window.__conv = 0; window.__rec = []; window.__recStart = null;
  const oOsc = B.createOscillator;
  B.createOscillator = function () { window.__oscAll++; (window.__oscStacks=window.__oscStacks||[]).push((new Error().stack||"").split("\n").slice(2,5).join("|").slice(0,250)); if ((new Error().stack || "").match(/boom|burst|roomVerb|useExplodingHead|useHypnagogia|SOUNDS|hypnoSounds/)) window.__oscHypno++; return oOsc.apply(this, arguments); };
  const oConv = B.createConvolver;
  B.createConvolver = function () { (window.__convStacks=window.__convStacks||[]).push((new Error().stack||"").split("\n").slice(2,5).join("|").slice(0,250)); if ((new Error().stack || "").match(/boom|burst|roomVerb|useExplodingHead|useHypnagogia|SOUNDS|hypnoSounds/)) window.__conv++; return oConv.apply(this, arguments); };
  const oComp = B.createDynamicsCompressor;
  B.createDynamicsCompressor = function () {
    const c = oComp.apply(this, arguments);
    if ((new Error().stack || "").match(/boom|burst|roomVerb|useExplodingHead|useHypnagogia|SOUNDS|hypnoSounds/) && !window.__tapped) {
      window.__tapped = true;
      const ctx = this;
      const sp = ctx.createScriptProcessor(2048, 1, 1);
      const z = ctx.createGain(); z.gain.value = 0;
      c.connect(sp); sp.connect(z); z.connect(ctx.destination);
      window.__sr = ctx.sampleRate;
      sp.onaudioprocess = (e) => {
        if (window.__recStart === null) window.__recStart = e.playbackTime;
        const d = e.inputBuffer.getChannelData(0);
        if (window.__rec.length < 48000 * 40 / 2048) window.__rec.push(Array.from(d, (v) => Math.round(v * 1e5) / 1e5));
      };
      window.__sp = sp;
    }
    return c;
  };
})();
