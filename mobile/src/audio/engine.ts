// Native sound engine: plays the website's own site-made sound (recorded from /app/frontend/src audio code)
// through expo-audio, so it keeps going with the phone locked in an App Store / development build.
// Mirrors the website's chain: every layer -> "out" gain (SLEEP fade, wake rise) -> mute.
import { AppState, Platform } from "react-native";
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from "expo-audio";
import EVENTS from "./events.json";

export const SOUNDS: Record<string, number> = {
  eigengrau: require("../../assets/sound/eigengrau.m4a"),
  paralysis: require("../../assets/sound/paralysis.m4a"),
  hypnagogic: require("../../assets/sound/hypnagogic.m4a"),
  eyelid: require("../../assets/sound/eyelid.m4a"),
  exploding: require("../../assets/sound/exploding.m4a"),
  pruritus: require("../../assets/sound/pruritus.m4a"),
  apnoea: require("../../assets/sound/apnoea.m4a"),
  rbd: require("../../assets/sound/rbd.m4a"),
  morning: require("../../assets/sound/morning.m4a"),
  stillwater: require("../../assets/sound/stillwater.m4a"),
  hypnopompia: require("../../assets/sound/hypnopompia.m4a"),
  inertia: require("../../assets/sound/inertia.m4a"),
  chorus: require("../../assets/sound/chorus.m4a"),
  madeit: require("../../assets/sound/madeit.m4a"),
  hum: require("../../assets/sound/hum.m4a"),
  beat: require("../../assets/sound/beat.m4a"),
  lullaby: require("../../assets/sound/lullaby.m4a"),
  dawn: require("../../assets/sound/dawn.m4a"),
  // Round 324 (tools/sound/secret.py, from the website's acidSquelch.js and morningSounds.js): four acid squelch patterns
  // for the acid rave, and the gentle wakeup alarm's birdsong (voices joining from ~6 s, every 9 s, up to 10)
  acid_0: require("../../assets/sound/acid_0.m4a"),
  acid_1: require("../../assets/sound/acid_1.m4a"),
  acid_2: require("../../assets/sound/acid_2.m4a"),
  acid_3: require("../../assets/sound/acid_3.m4a"),
  alarmbirds: require("../../assets/sound/alarmbirds.m4a"),
  // Round 334 (tools/sound/distraction.py, from the website's distractionSounds.js): distraction's four noises, one loop
  // each (rendered at the mixer's 200%) so they can be mixed separately
  d_rain: require("../../assets/sound/d_rain.m4a"),
  d_cafe: require("../../assets/sound/d_cafe.m4a"),
  d_traffic: require("../../assets/sound/d_traffic.m4a"),
  d_fan: require("../../assets/sound/d_fan.m4a"),
  // Round 347: gentle waves and a crackling fire (same tooling, from the website's generators)
  d_waves: require("../../assets/sound/d_waves.m4a"),
  d_fire: require("../../assets/sound/d_fire.m4a"),
  // Round 353 (tools/sound/shimmer.py, from the website's fullMoonShimmer.js): the full-moon shimmer, at the site's level
  shimmer: require("../../assets/sound/shimmer.m4a"),
};
export const NOISES = ["rain", "cafe", "traffic", "fan", "waves", "fire"] as const;
export type Noise = (typeof NOISES)[number];
const FADE_MS = 30 * 60000;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const DRIPS: Record<string, number[]> = {
  tap: [require("../../assets/sound/drip_tap_0.m4a"), require("../../assets/sound/drip_tap_1.m4a"), require("../../assets/sound/drip_tap_2.m4a")],
  gutter: [require("../../assets/sound/drip_gutter_0.m4a"), require("../../assets/sound/drip_gutter_1.m4a"), require("../../assets/sound/drip_gutter_2.m4a")],
  cave: [require("../../assets/sound/drip_cave_0.m4a"), require("../../assets/sound/drip_cave_1.m4a"), require("../../assets/sound/drip_cave_2.m4a")],
  rain: [require("../../assets/sound/drip_rain_0.m4a"), require("../../assets/sound/drip_rain_1.m4a"), require("../../assets/sound/drip_rain_2.m4a")],
};
// Round 301: one soft, distant bell as the secret modes appear on the hour (tools/sound/chime.py renders the website's bell)
const CHIME = require("../../assets/sound/chime.wav");
const LOOP_SECS = 120;
const TIMELINE = EVENTS as Record<string, { t: number; k: string; strong?: boolean }[]>;

type Layer = { name: string; player: AudioPlayer; level: number; target: number; rate: number; kill: boolean; born: number; direct?: boolean; gain?: number; noise?: Noise };
type Ramp = { from: number; to: number; t0: number; t1: number };

const now = () => Date.now();
const make = (name: string, loop: boolean) => {
  const p = createAudioPlayer(SOUNDS[name], { updateInterval: 500, keepAudioSessionActive: true });
  p.loop = loop;
  p.volume = 0;
  return p;
};

class Engine {
  started = false;
  muted = false;
  trim = 1; // Round "Now Sleep": each tap on sleep makes the ambient music a little quieter
  layers: Layer[] = [];
  mode: Layer | null = null;
  ramp: Ramp = { from: 1, to: 1, t0: 0, t1: 0 };
  beatAt = 0;
  timer: any = null;
  lastPos = 0;
  onEvent: ((e: { k: string; strong?: boolean }) => void) | null = null;
  drip: { players: AudioPlayer[]; timer: any; vol: number; bus: Ramp } | null = null;

  // Round 333 (website audio.js setVolume): the story book's "Eigengrau volume", for this session; it turns down only the
  // app's own sound (heard as v squared, like the website's gain), separate from pause; the wakeup alarm (alarmFull, while
  // it rises) plays at full volume
  vol = 1;
  alarmFull = false;
  setVolume(v: number) { this.vol = Math.max(0, Math.min(1, v)); this.tick(); }
  private volNow() { return this.alarmFull ? 1 : this.vol * this.vol; }
  // Round 357 (website audio.js setHushed): "mute" silences all Eigengrau sound at once, separate from pause (a slow fade),
  // the volume above and the Distraction mix; turning it off brings back the same level. The gentle wakeup alarm still
  // rings: its birdsong is never muted, and while the alarm rises (alarmFull) nothing is.
  hushed = false;
  setHushed(on: boolean) { this.hushed = on; this.tick(); }
  private muteFor(name?: string) { return this.hushed && !this.alarmFull && !name?.startsWith("alarmbirds") ? 0 : 1; }

  // Round 334/335 (website distractionSounds.js): distraction's noises; each drifts to a new loudness (0.35-1) every
  // 20-40 s around the visitor's mix (0-100, 50 = the original level, 100 = twice, 0 = off; kept for the session).
  // The sleep fade (on by default) softens them all to silence over 30 minutes from when distraction starts,
  // faster at first ((1 - p)^2); under a sleep countdown whichever is quieter wins. At silence the players pause.
  mix: Record<Noise, number> = { rain: 50, cafe: 50, traffic: 50, fan: 50, waves: 50, fire: 50 };
  fade = true;
  dStart = 0;
  dDrift: Record<Noise, number> = { rain: 0.7, cafe: 0.7, traffic: 0.7, fan: 0.7, waves: 0.7, fire: 0.7 };
  dTimer: any = null;
  dSilent = false;
  dFns = new Set<() => void>();
  onDistraction(f: () => void) { this.dFns.add(f); return () => { this.dFns.delete(f); }; }
  private dEmit() { this.dFns.forEach((f) => f()); }
  fadeMs() { return FADE_MS * (((globalThis as any).__distractionFadeScale as number) || 1); }
  fadeLeft() { return this.dStart ? Math.max(0, this.fadeMs() - (now() - this.dStart)) : this.fadeMs(); }
  private fadeAt(t = now()) {
    if (!this.fade || !this.dStart) return 1;
    const p = Math.min(1, (t - this.dStart) / this.fadeMs());
    return (1 - p) ** 2;
  }
  distractionOn() { return !!this.dStart; }
  private noiseAim(n: Noise, secs: number, l = this.layers.find((x) => x.noise === n && !x.kill)) {
    if (!l) return;
    l.target = this.dDrift[n] * this.mix[n] / 100;
    l.rate = Math.max(0.002, Math.abs(l.target - l.level) / secs);
  }
  startDistraction() {
    if (this.dStart) return;
    this.dStart = now();
    this.dSilent = false;
    NOISES.forEach((n) => { this.dDrift[n] = 0.7; const l = this.add(`d_${n}`, true, 0, 1, { noise: n }); this.noiseAim(n, 4, l); });
    const drift = () => {
      NOISES.forEach((n) => { this.dDrift[n] = rand(0.35, 1); this.noiseAim(n, rand(14, 26)); });
      this.dTimer = setTimeout(drift, rand(20000, 40000));
    };
    this.dTimer = setTimeout(drift, rand(8000, 16000));
    this.dEmit();
  }
  stopDistraction() {
    if (!this.dStart) return;
    clearTimeout(this.dTimer);
    this.dStart = 0;
    this.layers.filter((x) => x.noise && !x.kill).forEach((l) => { if (this.dSilent) l.level = 0; l.target = 0; l.kill = true; l.rate = Math.max(l.level, 0.01) / 2.5; });
    this.dSilent = false;
    this.dEmit();
  }
  // re-picking distraction (or turning the fade back on) starts the 30 minutes again
  restartFade() { if (this.dStart) this.dStart = now(); this.tick(); this.dEmit(); }
  setMix(n: Noise, v: number) { this.mix = { ...this.mix, [n]: v }; this.noiseAim(n, 0.25); this.dEmit(); }
  setFade(on: boolean) { this.fade = on; if (on) this.restartFade(); else { this.tick(); this.dEmit(); } }

  starting = false;
  async start() {
    if (this.started || this.starting) return;
    this.starting = true;
    // iOS: play with the ring/silent switch on silent, and keep playing with the phone locked
    if (Platform.OS !== "web") {
      await setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: "doNotMix" }).catch(() => {});
    }
    this.started = true;
    this.layers.forEach((l) => l.player.play());
    this.keepAlive();
    this.timer = setInterval(() => this.tick(), 100);
    AppState.addEventListener("change", (s) => { if (s === "active") this.layers.forEach((l) => !l.player.playing && l.target > 0 && !(l.noise && this.dSilent) && l.player.play()); });
  }

  // web needs a tap before sound may start
  unlock() {
    if (!this.started) this.start();
    this.layers.forEach((l) => { if (!l.player.playing && !(l.noise && this.dSilent)) l.player.play(); });
  }

  out(t = now()) {
    const r = this.ramp;
    if (t >= r.t1) return r.to;
    if (t <= r.t0) return r.from;
    return r.from + (r.to - r.from) * ((t - r.t0) / (r.t1 - r.t0));
  }

  // same as the website's out.gain linearRampToValueAtTime
  rampOut(to: number, secs: number, from?: number) {
    const t = now();
    this.ramp = { from: from ?? this.out(t), to, t0: t, t1: t + Math.max(0, secs) * 1000 };
  }

  outValue() { return this.out(); }

  private add(name: string, loop: boolean, target: number, rate: number, extra: Partial<Layer> = {}) {
    const player = make(name, loop);
    const l: Layer = { name, player, level: 0, target, rate, kill: false, born: now(), ...extra };
    this.layers.push(l);
    if (this.started) player.play();
    return l;
  }

  // the mode's own sound; null = silence (a silent loop keeps the app awake in the background)
  setMode(name: string | null) {
    const want = name || "eigengrau";
    const target = name ? 1 : 0;
    if (this.mode && this.mode.name === want && !this.mode.kill) { this.mode.target = target; return; }
    if (this.mode) { this.mode.target = 0; this.mode.kill = true; this.mode.rate = 0.5; }
    this.mode = this.add(want, true, target, 0.5);
    this.lastPos = 0;
    this.keepAlive();
  }

  // Round 329 (store readiness): Android only keeps sound going with the screen off through expo-audio's media-playback
  // foreground service (with its media notification), which runs while one player is active for the lock screen;
  // the mode's own loop (always playing, silent for paused modes) takes that role
  private keepAlive() {
    if (Platform.OS !== "android" || !this.started || !this.mode) return;
    try { this.mode.player.setActiveForLockScreen(true, { title: "eigengrau", artist: "eigengrau.life" }, { showSeekForward: false, showSeekBackward: false }); } catch { /* no media session */ }
  }

  setLayer(name: "hum", on: boolean) {
    const l = this.layers.find((x) => x.name === name && !x.kill);
    if (on && !l) this.add(name, true, 1, 0.2);
    else if (!on && l) { l.target = 0; l.kill = true; l.rate = 0.5; }
  }

  // Round 353 (website useFullMoonShimmer): on full-moon nights a faint silvery shimmer joins the music, fading in over
  // 10 s (the website's linear ramp) and out over about 3 s (its 1 s time constant); under "out" like the music
  shimmerOn() { return !!this.layers.find((x) => x.name === "shimmer" && !x.kill); }
  setShimmer(on: boolean) {
    const l = this.layers.find((x) => x.name === "shimmer" && !x.kill);
    if (on && !l) this.add("shimmer", true, 1, 0.1);
    else if (!on && l) { l.target = 0; l.kill = true; l.rate = Math.max(l.level, 0.01) / 3; }
  }

  // Round 224: the trip-hop beat starts very quietly and rises over 75 s
  // Round 310: listeners for the secret "beats" item (on / off)
  beatFns = new Set<() => void>();
  onBeat(f: () => void) { this.beatFns.add(f); return () => { this.beatFns.delete(f); }; }
  beatOn() { return !!this.layers.find((x) => x.name === "beat" && !x.kill); }
  // Round 324: where the beat recording is (seconds into its loop), so braindance's visuals keep time with it
  beatPos() {
    const l = this.layers.find((x) => x.name === "beat" && !x.kill);
    if (!l) return null;
    try { return l.player.isLoaded && l.player.playing ? l.player.currentTime : (now() - l.born) / 1000; } catch { return null; }
  }
  // Round 327: how long the beat has been playing (braindance's colour burst starts once it is at full volume, ~75 s)
  beatAge() { return this.beatOn() && this.beatAt ? (now() - this.beatAt) / 1000 : null; }
  toggleBeat() { return this.beatOn() ? this.stopBeat() : this.startBeat(); }
  startBeat() {
    if (this.beatOn()) return;
    this.beatAt = now();
    this.add("beat", true, 1, 100);
    this.beatFns.forEach((f) => f());
  }
  stopBeat(secs = 4) {
    const l = this.layers.find((x) => x.name === "beat" && !x.kill);
    if (!l) return;
    l.gain = this.beatLevel();
    this.beatAt = 0;
    l.level = 1; l.target = 0; l.kill = true; l.rate = 1 / secs;
    this.beatFns.forEach((f) => f());
  }
  private beatLevel() {
    if (!this.beatAt) return 1;
    // Round 309 (website tripHop.js): quiet but audible within 4 s (it used to stay near-silent for ~25 s), then a slow rise to full at 75 s
    const s = (now() - this.beatAt) / 1000, R = 75, Q = 0.14;
    if (s < 4) return Math.max(0.0001, Q * (s / 4));
    return Math.min(1, Q + (1 - Q) * ((s - 4) / (R - 4)));
  }

  // Round 324: the acid squelch plays with the acid rave (a random one of four patterns, 8 s); stopping fades it in 0.3 s
  startSquelch() {
    this.stopSquelch();
    const l = this.add(`acid_${Math.floor(Math.random() * 4)}`, false, 1, 100, { level: 1 });
    setTimeout(() => { if (!l.kill) { l.target = 0; l.kill = true; l.rate = 10; } }, 9000);
  }
  stopSquelch() { this.layers.filter((x) => x.name.startsWith("acid_") && !x.kill).forEach((l) => { l.target = 0; l.kill = true; l.rate = 1 / 0.3; }); }
  squelchOn() { return this.layers.some((x) => x.name.startsWith("acid_") && !x.kill); }
  // Round 324: the alarm's birdsong rises from silent to 0.5 over the alarm's own rise time (with the music's rise on top,
  // as on the website, where it joins "out"); after the 120 s recording the Dawn Chorus mode's own loop carries on
  birdsTimer: any = null;
  startAlarmBirds(riseSecs: number) {
    if (this.layers.some((x) => x.name.startsWith("alarmbirds") && !x.kill)) return;
    const rate = 0.5 / Math.max(5, riseSecs);
    const intro = this.add("alarmbirds", false, 0.5, rate);
    this.birdsTimer = setTimeout(() => {
      if (intro.kill) return;
      this.add("chorus", true, 0.5, rate, { level: intro.level, name: "alarmbirds-loop" });
      intro.target = 0; intro.kill = true; intro.rate = Math.max(intro.level, 0.01) / 2;
    }, 118000);
  }
  // fades out over about 12 s
  stopAlarmBirds() {
    clearTimeout(this.birdsTimer);
    this.layers.filter((x) => x.name.startsWith("alarmbirds") && !x.kill).forEach((l) => { l.target = 0; l.kill = true; l.rate = Math.max(l.level, 0.01) / 12; });
  }
  alarmBirdsOn() { return this.layers.some((x) => x.name.startsWith("alarmbirds") && !x.kill); }

  // one-shots: the SLEEP lullaby (straight to the speakers, past the fade) and the dawn birdsong
  playOnce(name: "lullaby" | "dawn", gain = 1, direct = false) {
    this.add(name, false, 1, 100, { gain, direct, level: 1 });
    setTimeout(() => {
      const l = this.layers.find((x) => x.name === name && !x.kill);
      if (l) { l.target = 0; l.kill = true; l.rate = 0.5; }
    }, name === "lullaby" ? 61000 : 11000);
  }
  stopOnce(name: string) {
    this.layers.filter((x) => x.name === name).forEach((l) => { l.target = 0; l.kill = true; l.rate = 1; });
  }

  // Round 255: "wait" lets all sound out slowly to silence, like a held breath, and breathes it back in
  hush: Ramp = { from: 1, to: 1, t0: 0, t1: 0 };
  hushAt(t = now()) {
    const r = this.hush;
    const x = rampAt({ from: 0, to: 1, t0: r.t0, t1: r.t1 }, t);
    return r.from + (r.to - r.from) * (0.5 - 0.5 * Math.cos(Math.PI * x));
  }
  // instant: when the app opens with "wait" already on, it starts silent instead of fading out
  setMuted(on: boolean, instant = false) {
    const n = now(), to = on ? 0 : 1;
    this.muted = on;
    this.hush = instant ? { from: to, to, t0: n, t1: n } : { from: this.hushAt(n), to, t0: n, t1: n + (on ? 4500 : 4000) };
    this.tick();
  }

  // Round 191 drip: site-made drops at the visitor's cadence, with an optional 5 minute fade to silence
  startDrip(get: () => { sound: string; interval: number; variation: number; volume: number; fade_after: number }, onDone: () => void) {
    this.stopDrip();
    const s0 = get();
    const t = now();
    const bus: Ramp = { from: 0, to: 1, t0: t, t1: t + 1000 };
    const players: AudioPlayer[] = [];
    const d = { players, timer: null as any, vol: 1, bus, fades: [] as any[] };
    this.drip = d;
    const next = () => {
      const c = get();
      const list = DRIPS[c.sound] || DRIPS.tap;
      const src = list[Math.floor(Math.random() * list.length)];
      let p = players.find((x) => !x.playing);
      if (!p || players.length < 4) { p = createAudioPlayer(src, { keepAudioSessionActive: true }); players.push(p); } else p.replace(src);
      d.vol = c.volume;
      p.volume = c.volume * rampAt(d.bus) * this.out() * this.hushAt() * this.volNow() * this.muteFor();
      p.seekTo(0).catch(() => {});
      p.play();
      const wait = c.interval * (1 + (Math.random() * 2 - 1) * c.variation * 0.5);
      d.timer = setTimeout(next, Math.max(0.25, wait) * 1000);
    };
    d.timer = setTimeout(next, 400);
    if (s0.fade_after) {
      const fadeMs = 5 * 60000, endMs = s0.fade_after * 60000;
      d.fades.push(setTimeout(() => { const n = now(); d.bus = { from: rampAt(d.bus), to: 0, t0: n, t1: n + fadeMs }; }, endMs - fadeMs));
      d.fades.push(setTimeout(onDone, endMs));
    }
    (this.drip as any).fades = d.fades;
  }
  stopDrip() {
    const d: any = this.drip;
    if (!d) return;
    clearTimeout(d.timer);
    (d.fades || []).forEach(clearTimeout);
    setTimeout(() => d.players.forEach((p: AudioPlayer) => { try { p.remove(); } catch { /* gone */ } }), 3000);
    this.drip = null;
  }

  chimePlayer: AudioPlayer | null = null;
  chimes = 0;
  // silent while paused (hush), while an alarm waits (out ramps to 0), or in the background
  chime() {
    const v = this.out() * this.hushAt();
    if (!this.started || this.muted || v < 0.05 || AppState.currentState !== "active") return;
    if (!this.chimePlayer) this.chimePlayer = createAudioPlayer(CHIME, { keepAudioSessionActive: true });
    this.chimePlayer.volume = Math.min(1, v) * this.volNow() * this.muteFor();
    this.chimePlayer.seekTo(0).catch(() => {});
    this.chimePlayer.play();
    this.chimes += 1;
  }

  private tick() {
    const t = now();
    const out = this.out(t);
    const hush = this.hushAt(t);
    const sv = this.volNow();
    const fd = this.fadeAt(t);
    // Round 335: at silence the noise players stop (saving battery); turning the fade off plays them again
    const silent = !!this.dStart && fd === 0;
    if (silent !== this.dSilent) {
      this.dSilent = silent;
      this.layers.filter((x) => x.noise && !x.kill).forEach((l) => { try { if (silent) l.player.pause(); else if (this.started) l.player.play(); } catch { /* released */ } });
      this.dEmit();
    }
    const dt = 0.1;
    for (const l of [...this.layers]) {
      if (l.level < l.target) l.level = Math.min(l.target, l.level + l.rate * dt);
      else if (l.level > l.target) l.level = Math.max(l.target, l.level - l.rate * dt);
      let v = l.level * (l.gain ?? 1);
      if (l.name === "beat" && !l.kill) v = this.beatLevel();
      if (l === this.mode) v *= this.trim;
      v *= l.direct ? 1 : l.noise ? Math.min(out, fd) : out;
      try { l.player.volume = Math.max(0, Math.min(1, v)) * hush * sv * this.muteFor(l.name); } catch { /* released */ }
      if (l.kill && l.level <= 0) {
        this.layers = this.layers.filter((x) => x !== l);
        try { l.player.pause(); l.player.remove(); } catch { /* released */ }
      }
    }
    this.events(t);
  }

  // Exploding head bangs and RBD thuds are in the recordings; tell the visuals when they sound
  private events(t: number) {
    const m = this.mode;
    if (!m || !this.onEvent) return;
    const list = TIMELINE[m.name];
    if (!list) return;
    let pos: number;
    try { pos = m.player.playing && m.player.isLoaded ? m.player.currentTime : ((t - m.born) / 1000) % LOOP_SECS; } catch { return; }
    const last = this.lastPos;
    this.lastPos = pos;
    const hit = (e: { t: number }) => (pos >= last ? e.t > last && e.t <= pos : e.t > last || e.t <= pos);
    if (Math.abs(pos - last) > 5 && pos >= last) return; // a seek or a stall, not playback
    list.filter(hit).forEach((e) => this.onEvent?.(e));
  }
}

const rampAt = (r: Ramp, t = now()) => (t >= r.t1 ? r.to : t <= r.t0 ? r.from : r.from + (r.to - r.from) * ((t - r.t0) / (r.t1 - r.t0)));

export const engine = new Engine();
// lets the web preview tests look at what is playing
if (Platform.OS === "web" && typeof window !== "undefined") (window as any).__egEngine = engine;
