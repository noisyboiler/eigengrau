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
  mayday: require("../../assets/sound/mayday.m4a"),
  morning: require("../../assets/sound/morning.m4a"),
  stillwater: require("../../assets/sound/stillwater.m4a"),
  hypnopompia: require("../../assets/sound/hypnopompia.m4a"),
  inertia: require("../../assets/sound/inertia.m4a"),
  chorus: require("../../assets/sound/chorus.m4a"),
  madeit: require("../../assets/sound/madeit.m4a"),
  hum: require("../../assets/sound/hum.m4a"),
  acid: require("../../assets/sound/acid.m4a"),
  beat: require("../../assets/sound/beat.m4a"),
  lullaby: require("../../assets/sound/lullaby.m4a"),
  dawn: require("../../assets/sound/dawn.m4a"),
};
const DRIPS: Record<string, number[]> = {
  tap: [require("../../assets/sound/drip_tap_0.m4a"), require("../../assets/sound/drip_tap_1.m4a"), require("../../assets/sound/drip_tap_2.m4a")],
  gutter: [require("../../assets/sound/drip_gutter_0.m4a"), require("../../assets/sound/drip_gutter_1.m4a"), require("../../assets/sound/drip_gutter_2.m4a")],
  cave: [require("../../assets/sound/drip_cave_0.m4a"), require("../../assets/sound/drip_cave_1.m4a"), require("../../assets/sound/drip_cave_2.m4a")],
  rain: [require("../../assets/sound/drip_rain_0.m4a"), require("../../assets/sound/drip_rain_1.m4a"), require("../../assets/sound/drip_rain_2.m4a")],
};
// Round 280: Sleepwalking footsteps (tools/visual/steps.py renders the website's footstep), far / middle / near, two takes each
const STEPS = [
  [require("../../assets/sound/step_0_0.wav"), require("../../assets/sound/step_0_1.wav")],
  [require("../../assets/sound/step_1_0.wav"), require("../../assets/sound/step_1_1.wav")],
  [require("../../assets/sound/step_2_0.wav"), require("../../assets/sound/step_2_1.wav")],
];
const LOOP_SECS = 120;
const TIMELINE = EVENTS as Record<string, { t: number; k: string; strong?: boolean }[]>;

type Layer = { name: string; player: AudioPlayer; level: number; target: number; rate: number; kill: boolean; born: number; direct?: boolean; gain?: number };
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
    this.timer = setInterval(() => this.tick(), 100);
    AppState.addEventListener("change", (s) => { if (s === "active") this.layers.forEach((l) => !l.player.playing && l.target > 0 && l.player.play()); });
  }

  // web needs a tap before sound may start
  unlock() {
    if (!this.started) this.start();
    this.layers.forEach((l) => { if (!l.player.playing) l.player.play(); });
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
  }

  setLayer(name: "hum" | "acid", on: boolean) {
    const l = this.layers.find((x) => x.name === name && !x.kill);
    if (on && !l) this.add(name, true, 1, 0.2);
    else if (!on && l) { l.target = 0; l.kill = true; l.rate = 0.5; }
  }

  // Round 224: the trip-hop beat starts very quietly and rises over 75 s
  beatOn() { return !!this.layers.find((x) => x.name === "beat" && !x.kill); }
  toggleBeat() { return this.beatOn() ? this.stopBeat() : this.startBeat(); }
  startBeat() {
    if (this.beatOn()) return;
    this.beatAt = now();
    this.add("beat", true, 1, 100);
  }
  stopBeat(secs = 4) {
    const l = this.layers.find((x) => x.name === "beat" && !x.kill);
    if (!l) return;
    l.gain = this.beatLevel();
    this.beatAt = 0;
    l.level = 1; l.target = 0; l.kill = true; l.rate = 1 / secs;
  }
  private beatLevel() {
    if (!this.beatAt) return 1;
    const s = (now() - this.beatAt) / 1000, R = 75;
    if (s < R * 0.3) return Math.max(0.0001, 0.05 * Math.pow(s / (R * 0.3), 2));
    return Math.min(1, 0.05 + 0.95 * ((s - R * 0.3) / (R * 0.7)));
  }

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
      p.volume = c.volume * rampAt(d.bus) * this.out() * this.hushAt();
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

  // one soft footstep at the website's level (gain peak 0.03-0.08, lowpass 260 + 380 * near); silent while paused or faded out
  stepPlayers: AudioPlayer[] = [];
  step(peak: number, freq: number) {
    const v = peak * this.out() * this.hushAt();
    if (!this.started || this.muted || v < 0.0005 || AppState.currentState !== "active") return;
    const near = (freq - 260) / 380;
    const list = STEPS[near < 0.48 ? 0 : near < 0.83 ? 1 : 2];
    const src = list[Math.floor(Math.random() * list.length)];
    let p = this.stepPlayers.find((x) => !x.playing);
    if (!p && this.stepPlayers.length < 3) { p = createAudioPlayer(src, { keepAudioSessionActive: true }); this.stepPlayers.push(p); } else if (!p) return; else p.replace(src);
    p.volume = Math.min(1, v);
    p.seekTo(0).catch(() => {});
    p.play();
    this.steps += 1;
  }
  steps = 0;

  private tick() {
    const t = now();
    const out = this.out(t);
    const hush = this.hushAt(t);
    const dt = 0.1;
    for (const l of [...this.layers]) {
      if (l.level < l.target) l.level = Math.min(l.target, l.level + l.rate * dt);
      else if (l.level > l.target) l.level = Math.max(l.target, l.level - l.rate * dt);
      let v = l.level * (l.gain ?? 1);
      if (l.name === "beat" && !l.kill) v = this.beatLevel();
      if (l === this.mode) v *= this.trim;
      v *= l.direct ? 1 : out;
      try { l.player.volume = Math.max(0, Math.min(1, v)) * hush; } catch { /* released */ }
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
