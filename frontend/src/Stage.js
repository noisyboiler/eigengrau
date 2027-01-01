import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ColourBloom } from "@/ColourBloom";
import { AboutMark, AboutText, showAbout } from "@/About";
import { SafetyStop, useSafetyStop } from "@/SafetyStop";
import { ModeList, MorningList, NhsLink, NowSleepLink, SecretRow, hasNhs } from "@/ModeList";
import { useAlarmBirds, useMorningSounds } from "@/morningSounds";
import { KindLine } from "@/KindLine";
import { AwakeCorner, useAwake } from "@/Awake";
import { StoryBook } from "@/StoryBook";
import { SunCalendar } from "@/SunCalendar";
import { LegalLink } from "@/Legal";
import { CharityFooter } from "@/CharityFooter";
import { useDoubleTap } from "@/doubleTap";
import { HomeScreenHint } from "@/HomeScreenHint";
import { stopBeat, toggleBeat } from "@/tripHop";
import { startWakeTune, stopWakeTune } from "@/wakeTune";
import { enterFull, exitFull, fullElement, onFullChange } from "@/fullscreen";
import { CycleTimer, JourneyEnd, RotatePace, useJourney } from "@/Journey";
import { DawnNote, sidesOpen, useSecretHour, useSides, useSunSync, useTabTitle } from "@/sunSync";
import { SkyArc } from "@/SkyArc";
import { FullMoonGlow, MoonVeil, useMoonSync } from "@/moon";
import { useBirdSounds } from "@/birdSounds";
import { SleepFade, SleepLength, SleepPanel } from "@/SleepFade";
import { DawnGlow } from "@/Dawn";
import { DroneShade } from "@/DroneShade";
import { SoundHint } from "@/SoundHint";
import { humFlags } from "@/humSurprise";
import { useTinnitus } from "@/tinnitus";
import { hypno, useExplodingHead, useHypnagogia } from "@/hypnoSounds";
import { usePruritus } from "@/pruritusSounds";
import { useApnoea } from "@/apnoeaSounds";
import { useRbdThud } from "@/rbdSounds";
import { useDistraction } from "@/distractionSounds";
import { DistractionMix } from "@/DistractionMix";
import { useEyelidChoir } from "@/eyelidChoir";
import { useSleepModeCountdown } from "@/SleepModeCountdown";
import { useSecret } from "@/SecretLink";
import { EFFECTS, ACID_MODES, MORNING_MODES } from "@/effects";
import { useCanvasEffect } from "@/useCanvasEffect";
import { pointer, rave } from "@/vessels";
import { useHum } from "@/useHum";
import { useFullMoonShimmer } from "@/fullMoonShimmer";
import { getAudio, setHushed, setMuted } from "@/audio";
import { useBraindance } from "@/braindance";
import { useAcidSquelch } from "@/acidSquelch";
import { useAmbientBeat } from "@/ambientBeat";

import { useHiddenTriggers } from "@/useHiddenTriggers";
import { useSecretChime } from "@/secretChime";
import { SunPlace } from "@/SunPlace";

// Round 251: every fresh visit or refresh begins on Eigengrau again
// Round 287: a mode's search page links to /?mode=<id> to open straight into that mode (Round 296: wakened modes too)
const loadIndex = () => {
  const want = new URLSearchParams(window.location.search).get("mode");
  if (want) window.history.replaceState(null, "", window.location.pathname + window.location.hash);
  // Round 298: only a side the sky is showing; Round 300: Eigengrau is on both sides, so visitors arrive on it day and night
  const sides = sidesOpen(Date.now() + (window.__sunShift || 0));
  const i = EFFECTS.findIndex((e) => e.id === want && !ACID_MODES.includes(e.id) && e.id !== "milkyway" && (e.id === "eigengrau" || sides[MORNING_MODES.includes(e.id) ? "morning" : "night"]));
  return i >= 0 ? i : EFFECTS.findIndex((e) => e.id === "eigengrau");
};

export const Stage = () => {
  const canvasRef = useRef(null);
  const fishRef = useRef(null);
  const pressureRef = useRef(0);
  const speedRef = useRef(1);
  const [index, setIndex] = useState(loadIndex);
  const [idle, setIdle] = useState(false);
  const [hum, setHum] = useState(false);
  const [acidUnlocked, setAcidUnlocked] = useState(false);
  const [sleepOn, setSleepOn] = useState(false);
  const [sleepMins, setSleepMinsRaw] = useState(() => Number(localStorage.getItem("sleep-site-fade-mins")) || 60);
  const setSleepMins = useCallback((m) => { setSleepMinsRaw(m); localStorage.setItem("sleep-site-fade-mins", String(m)); }, []);
  const [sleepLeft, setSleepLeft] = useState(0);
  const [dreamAfter, setDreamAfter] = useState(false);
  useEffect(() => { if (!sleepOn) setDreamAfter(false); }, [sleepOn]);
  const sleep = sleepOn && EFFECTS[index].id !== "parasomnia";
  const [dawn, setDawn] = useState(0);
  const wasAsleep = useRef(false);
  useEffect(() => {
    if (wasAsleep.current && !sleepOn && EFFECTS[index].id !== "parasomnia") setDawn((d) => d + 1);
    wasAsleep.current = sleepOn;
  }, [sleepOn]);
  const endDawn = useCallback(() => setDawn(0), []);
  const [isFull, setIsFull] = useState(false);
  const toggleFull = () => (fullElement() ? exitFull() : enterFull());
  // Round 255: while "keep" is on, hold a screen wake lock where the browser supports it
  useEffect(() => {
    if (!isFull || !navigator.wakeLock) return;
    let lock = null, gone = false;
    const take = () => navigator.wakeLock.request("screen").then((l) => { if (gone) l.release(); else { lock = l; window.__wakeLock = true; l.addEventListener("release", () => { window.__wakeLock = false; }); } }).catch(() => {});
    const onVis = () => { if (document.visibilityState === "visible" && (!lock || lock.released)) take(); };
    take();
    document.addEventListener("visibilitychange", onVis);
    return () => { gone = true; document.removeEventListener("visibilitychange", onVis); lock?.release().catch(() => {}); window.__wakeLock = false; };
  }, [isFull]);
  useEffect(() => onFullChange((f) => { if (!f) window.__fsExitAt = Date.now(); setIsFull(f); }), []);
  const effect = EFFECTS[index];
  // footer height as a CSS variable, so the mode list can stop above it on short screens
  const footRef = useRef(null);
  const [modalOpen, setModalOpen] = useState(false);
  // Round 312: with a mouse, options opens on rollover and closes gently once the mouse leaves the link and panel
  const hover = useRef({ t: 0, at: 0 });
  const [closing, setClosing] = useState(false);
  const hoverOpen = (e) => { if (e.pointerType !== "mouse") return; clearTimeout(hover.current.t); setClosing(false); setModalOpen((o) => { if (!o) hover.current.at = Date.now(); return true; }); };
  const hoverLeave = (e) => {
    if (e.pointerType !== "mouse") return;
    clearTimeout(hover.current.t);
    const check = () => {
      const a = document.activeElement;
      const typing = footRef.current?.contains(a) && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName);
      if (typing || document.querySelector("[data-radix-popper-content-wrapper]")) { hover.current.t = setTimeout(check, 450); return; }
      setClosing(true);
      hover.current.t = setTimeout(() => { setModalOpen(false); setClosing(false); }, 350);
    };
    hover.current.t = setTimeout(check, 450);
  };
  useEffect(() => () => clearTimeout(hover.current.t), []);
  useEffect(() => {
    if (modalOpen) window.dispatchEvent(new Event("about:hide"));
    const f = (e) => e.detail && setModalOpen(false);
    window.addEventListener("about:state", f);
    return () => window.removeEventListener("about:state", f);
  }, [modalOpen]);
  useEffect(() => {
    if (!modalOpen) return;
    // Round 312: Esc closes options (before the Esc-to-good-morning stop)
    window.__modalOpen = true;
    const onEsc = (e) => { if (e.key === "Escape" && !document.querySelector("[data-radix-popper-content-wrapper]")) { e.stopImmediatePropagation(); setModalOpen(false); } };
    window.addEventListener("keydown", onEsc, true);
    const offEsc = () => { window.__modalOpen = false; window.removeEventListener("keydown", onEsc, true); };
    const onDown = (e) => { if (!footRef.current?.contains(e.target) && !e.target.closest?.("[data-radix-popper-content-wrapper]")) setModalOpen(false); };
    document.addEventListener("pointerdown", onDown, true);
    return () => { offEsc(); document.removeEventListener("pointerdown", onDown, true); };
  }, [modalOpen]);
  useEffect(() => {
    const el = footRef.current;
    if (!el) return;
    // measure resting positions, leaving out any drift offset (Round 190)
    const drift = (e) => { const [x, y = 0] = (e?.style.translate || "0px 0px").split(" ").map(parseFloat); return [x || 0, y || 0]; };
    const set = () => {
      const root = document.documentElement.style;
      root.setProperty("--foot-h", `${Math.ceil(window.innerHeight - (el.getBoundingClientRect().top - drift(el)[1]))}px`);
      const nav = document.querySelector(".hud-modes");
      if (nav) {
        const nr = nav.getBoundingClientRect(), [, ny] = drift(nav);
        root.setProperty("--nav-top", `${Math.ceil(nr.top - ny)}px`);
        root.setProperty("--nav-bottom", `${Math.ceil(nr.bottom - ny)}px`);
        // everything in the nav except the scrolling list (label, wake + full screen slot, padding)
        const ul = nav.querySelector("ul");
        if (ul) root.setProperty("--modes-rest", `${Math.ceil(nav.offsetHeight - ul.offsetHeight)}px`);
      }
      const slot = document.querySelector(".wake-slot");
      if (slot) {
        const r = slot.getBoundingClientRect(), [sx, sy] = drift(nav);
        root.setProperty("--wake-top", `${Math.round(r.top - sy)}px`);
        root.setProperty("--wake-left", `${Math.round(r.left - sx)}px`);
        const btn = document.querySelector(".safety-stop");
        if (btn) root.setProperty("--wake-w", `${Math.ceil(btn.offsetWidth)}px`);
      }
    };
    const ro = new ResizeObserver(set);
    ro.observe(el);
    const navEl = document.querySelector(".hud-modes");
    if (navEl) ro.observe(navEl);

    const btnEl = document.querySelector(".safety-stop");
    if (btnEl) ro.observe(btnEl);
    window.addEventListener("resize", set);
    set();
    return () => { ro.disconnect(); window.removeEventListener("resize", set); };
  }, []);
  // Analytics: every mode change after the first load (picked, cycled or Now Sleep)
  const prevMode = useRef(effect.id);
  useEffect(() => {
    if (prevMode.current === effect.id) return;
    prevMode.current = effect.id;
    window.gtag?.("event", "select_mode", { mode_id: effect.id, mode_name: effect.name });
  }, [effect.id, effect.name]);
  // Analytics: seconds spent in each mode, sent when leaving it or when the page is hidden/closed
  const modeSince = useRef({ id: effect.id, name: effect.name, at: Date.now() });
  useEffect(() => {
    const flush = () => {
      const m = modeSince.current;
      const secs = Math.round((Date.now() - m.at) / 1000);
      if (secs >= 1 && !m.paused) window.gtag?.("event", "mode_time", { mode_id: m.id, mode_name: m.name, seconds: secs, value: secs, transport_type: "beacon" });
      m.at = Date.now();
    };
    if (modeSince.current.id !== effect.id) {
      flush();
      modeSince.current = { id: effect.id, name: effect.name, at: Date.now(), paused: modeSince.current.paused };
    }
    const onHide = () => { if (document.visibilityState === "hidden") flush(); else modeSince.current.at = Date.now(); };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", flush);
    return () => { document.removeEventListener("visibilitychange", onHide); window.removeEventListener("pagehide", flush); };
  }, [effect.id, effect.name]);
  const sleepMode = useSleepModeCountdown(effect.id === "milkyway", sleepMins);
  const nowSleep = effect.id === "milkyway";
  const never = effect.id === "parasomnia";
  // Round 231: "sleep" (Milky Way) and "wake" (rising music) are never on together; choosing one gently ends the other
  const EIG = EFFECTS.findIndex((e) => e.id === "eigengrau");
  const leaveMilkyway = () => setIndex((i) => (EFFECTS[i].id === "milkyway" ? EIG : i));
  // Round 244: awake (tap or alarm) also brings up the morning side
  const awake = useAwake(sleep, () => { setSleepOn(false); leaveMilkyway(); if (!morningSide && window.__sides?.morning !== false) goSide("morning"); });
  useEffect(() => { if (never) setSleepOn(false); }, [never]);
  const silent = MORNING_MODES.includes(effect.id) || effect.id === "paralysis" || effect.id === "hypnagogic" || effect.id === "exploding" || sleepMode.done;
  const secret = useSecret();
  const [wakeFade, setWakeFade] = useState(0);
  // Round 182: wake up / Esc stops this mode at once and fades gently into "good morning"
  // only one side shows at a time: the sleepless list + wake up, or the morning list + sleep
  const morningSide = MORNING_MODES.includes(effect.id);
  const goSide = (id) => { setIndex(EFFECTS.findIndex((e) => e.id === id)); setWakeFade(Date.now()); };
  const safety = useSafetyStop(() => setHum(true), () => { if (!morningSide && window.__sides?.morning !== false) goSide("morning"); });
  // Round 217: a double-tap anywhere (not on a control) switches gently between night and morning
  useDoubleTap(() => { setOptsSide(null); if (morningSide) goSide("eigengrau"); else safety.toggle(); });
  // the Round 181 wake-up tune is the sound of good morning
  useEffect(() => {
    if (effect.id !== "morning" || safety.stopped) return;
    startWakeTune();
    return stopWakeTune;
  }, [effect.id, safety.stopped]);
  // time in mode only counts while running, not on the stopped START screen
  useEffect(() => {
    const m = modeSince.current;
    if (safety.stopped && !m.paused) {
      const secs = Math.round((Date.now() - m.at) / 1000);
      if (secs >= 1) window.gtag?.("event", "mode_time", { mode_id: m.id, mode_name: m.name, seconds: secs, value: secs, transport_type: "beacon" });
    }
    m.paused = safety.stopped;
    m.at = Date.now();
  }, [safety.stopped]);
  const wasStopped = useRef(false);
  useEffect(() => {
    if (wasStopped.current && !safety.stopped) setIndex(EIG);
    wasStopped.current = safety.stopped;
  }, [safety.stopped]);
  const [muted, setMutedState] = useState(false);
  const [hushed, setHushedState] = useState(false);
  useEffect(() => { setHushed(hushed); }, [hushed]);
  const [secretPeek, setSecretPeek] = useState(false);
  useEffect(() => () => stopBeat(0.5), []);
  // Round 315/317: home title by day; "sunrise in 3h 12m: eigengrau" in the open tab at night
  useTabTitle();
  useEffect(() => { setMuted(muted); }, [muted]);
  useEffect(() => {
    // M toggles mute, A surfaces the about text; wait briefly so typing a word like "acid" doesn't trigger them
    let pending;
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.key.length !== 1) return;
      clearTimeout(pending);
      if (e.target?.closest?.("input, textarea, [contenteditable]") || document.querySelector('[role="dialog"]')) return;
      const k = e.key.toLowerCase();
      if (k === "m") pending = setTimeout(() => setMutedState((m) => !m), 600);
      else if (k === "a") pending = setTimeout(() => window.dispatchEvent(new Event("about:show")), 600);
      // Round 224: B slowly brings in (or fades out) the site's own trip-hop beat
      else if (k === "b") pending = setTimeout(toggleBeat, 600);
      // Round 303: S shows (or hides) the secret modes in the open list; Round 310: once shown they can be picked at any time
      else if (k === "s") pending = setTimeout(() => setSecretPeek((p) => !p), 600);
    };
    window.addEventListener("keydown", onKey);
    return () => { clearTimeout(pending); window.removeEventListener("keydown", onKey); };
  }, []);
  const sync = useSunSync({ stopped: safety.stopped, morningSide, goSide });
  // Round 313: "activate secrets" opens every mode on both sides, and the secret modes, for this visit (replaces Round 306)
  const [override, setOverride] = useState(false);
  const skySides = useSides();
  const sides = useMemo(() => (override ? { night: true, morning: true } : skySides), [override, skySides]);
  useEffect(() => { window.__sides = sides; }, [sides]);
  const secretHour = useSecretHour();
  useSecretChime(secretHour, muted || awake.waiting);
  // Round 298: when the sky hides the side being shown, move gently to the other side (the countdown and secret modes are on no side)
  // Round 326: only at a real sunrise/sunset change, so a mode picked from a faded list keeps playing
  useEffect(() => {
    if (effect.id === "milkyway" || effect.id === "eigengrau" || ACID_MODES.includes(effect.id)) return;
    if (morningSide && !sides.morning) goSide("eigengrau");
    else if (!morningSide && !sides.night) goSide("morning");
  }, [sides.night, sides.morning]); // eslint-disable-line react-hooks/exhaustive-deps
  const moon = useMoonSync();
  // Round 237: tapping a side link shows that side's options; tap again (or Esc) to hide
  // Round 242: the arrival side's options open on arrival (Round 298: by day that is the wakened side)
  // Round 300: by day Eigengrau shows in the wakened list, so the wakened side is its side
  const wakeUi = morningSide || ((effect.id === "eigengrau" || ACID_MODES.includes(effect.id)) && !sides.night);
  const uiSide = wakeUi ? "morning" : "night";
  const [optsSide, setOptsSide] = useState(uiSide);
  const opts = optsSide === uiSide;
  // Round 298: the side the sky has closed can be looked at, faded, but not picked
  const closedSide = !sides.night ? "night" : !sides.morning ? "morning" : null;
  // Round 301: if a peeked side opens while it is showing, the list stays and brightens into life
  const [peekSide, setPeek] = useState(null);
  const peek = !!peekSide;
  useEffect(() => { setPeek((p) => (p && closedSide === null ? p : null)); }, [closedSide]);
  const togglePeek = () => { setOptsSide(null); setPeek((p) => (p ? null : closedSide)); };
  // Round 301: the wakened side brightens gently as it opens before sunrise
  const [bloom, setBloom] = useState(false);
  const wasMorning = useRef(sides.morning);
  useEffect(() => {
    if (sides.morning && !wasMorning.current) setBloom(true);
    wasMorning.current = sides.morning;
  }, [sides.morning]);
  useEffect(() => { if (!bloom) return; const t = setTimeout(() => setBloom(false), 9000); return () => clearTimeout(t); }, [bloom]);
  const anyOpen = opts || peek;
  // Round 325: once revealed (secrets option or S), the footer secrets fade away after 5 minutes and "secrets" switches off
  useEffect(() => {
    if (!override && !secretPeek) return;
    const t = setTimeout(() => { setOverride(false); setSecretPeek(false); }, 300000 * (window.__secretScale || 1));
    return () => clearTimeout(t);
  }, [override, secretPeek]);
  const secretsShown = override || secretPeek || secretHour;
  // Round 327: the row dims slowly over its 5 minutes; revealing again restarts it at full brightness
  const [revealAt, setRevealAt] = useState(0);
  useEffect(() => { if (override || secretPeek) setRevealAt(Date.now()); }, [override, secretPeek]);
  useEffect(() => { setOptsSide((o) => (o === uiSide ? o : null)); }, [uiSide]);
  // Round 313: toggling activate secrets keeps the current side's list open
  useEffect(() => { setOptsSide(uiSide); }, [override]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    window.__optsOpen = anyOpen;
    if (!anyOpen) return;
    const onKey = (e) => { if (e.key === "Escape" && !(window.__modals > 0) && !window.__moreOpen && !window.__modalOpen && !document.fullscreenElement) { e.stopImmediatePropagation(); setOptsSide(null); setPeek(null); } };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [anyOpen]);
  // Round 318: with a mouse, hovering a side link opens that side's list (no click); it stays open after the mouse leaves
  const hoverAt = useRef(0);
  const hoverIntent = useRef(0);
  const hoverSide = (side) => (e) => {
    if (e.pointerType !== "mouse" || safety.stopped) return;
    sideStay(e);
    // a short pause before opening, so passing over a link on the way to the sundial's sun or moon doesn't open it
    clearTimeout(hoverIntent.current);
    hoverIntent.current = setTimeout(() => openSide(side), 160);
  };
  // Round 319: like options, a list closes gently about half a second after the mouse leaves both its link and the list
  const sideLeave = useRef(0);
  const [sideClosing, setSideClosing] = useState(false);
  const sidePending = useRef(false);
  const sideStay = (e) => { if (e.pointerType !== "mouse") return; clearTimeout(sideLeave.current); sidePending.current = false; setSideClosing(false); };
  const sideGo = (e) => {
    if (e.pointerType !== "mouse") return;
    clearTimeout(sideLeave.current);
    sidePending.current = true;
    sideLeave.current = setTimeout(() => {
      setSideClosing(true);
      sideLeave.current = setTimeout(() => { sidePending.current = false; setOptsSide(null); setPeek(null); setSideClosing(false); }, 350);
    }, 450);
  };
  // the side column is taller than its list: only the list itself (and its panel) keeps it open
  const sideMove = (e) => {
    if (e.pointerType !== "mouse") return;
    if (e.target.closest(".hud, .sleep-panel")) { if (sidePending.current) sideStay(e); } else if (!sidePending.current) sideGo(e);
  };
  const hoverOff = (e) => { clearTimeout(hoverIntent.current); sideGo(e); };
  useEffect(() => () => { clearTimeout(hoverIntent.current); clearTimeout(sideLeave.current); }, []);
  const openSide = (side) => {
    hoverAt.current = Date.now();
    window.dispatchEvent(new Event("about:hide"));
    if (closedSide === side) { setOptsSide(null); setPeek(side); return; }
    if ((side === "morning") === wakeUi) { setPeek(null); setOptsSide(side); return; }
    setOptsSide(null); setPeek(side);
  };
  const justHovered = () => Date.now() - hoverAt.current < 2000;
  const clickPeek = () => { clearTimeout(hoverIntent.current); window.dispatchEvent(new Event("about:hide")); if (justHovered() && peek) return; togglePeek(); };
  const crossPick = (side, i) => { setPeek(null); setOptsSide(side); goSide(EFFECTS[i].id); };
  const tapSide = (side) => {
    clearTimeout(hoverIntent.current);
    window.dispatchEvent(new Event("about:hide"));
    if (justHovered() && (peekSide === side || ((side === "morning") === wakeUi && optsSide === side))) return;
    setPeek(null);
    if ((side === "morning") === wakeUi) { setOptsSide((o) => (o === side ? null : side)); return; }
    setOptsSide(side);
    if (side === "night") goSide("eigengrau"); else safety.toggle();
  };
  // Round 300: Eigengrau can be picked from either list, day or night
  // Round 301: picking Eigengrau from a faded list closes it and returns to the open side
  const pickEig = () => { setPeek(null); setOptsSide(sides.night ? "night" : "morning"); setIndex(EIG); if (safety.stopped) safety.toggle(); showAbout(); };
  const pickMode = (i) => { if (EFFECTS[i].id === "eigengrau") return pickEig(); if (ACID_MODES.includes(EFFECTS[i].id)) setAcidUnlocked(true); setIndex(i); };
  const [journeyEnded, setJourneyEnded] = useState(false);
  const journey = useJourney({ effectId: effect.id, setIndex, goSide, sides, onEnd: () => setJourneyEnded(true) });
  // Round 284: setting an alarm gently turns off the sleep countdown and rotate (never both at once)
  useEffect(() => {
    if (!awake.waiting) return;
    journey.stop(); setSleepOn(false); leaveMilkyway();
  }, [awake.waiting]); // eslint-disable-line react-hooks/exhaustive-deps
  const [welcome, setWelcome] = useState(true);
  const stoppedRef = useRef(false);
  stoppedRef.current = safety.stopped;
  useCanvasEffect(canvasRef, effect, pressureRef, speedRef, fishRef, stoppedRef);
  useHum(hum && !silent);
  useFullMoonShimmer(hum && !silent && !morningSide && moon.phase.name === "full moon");
  useBraindance(effect.id === "braindance" && acidUnlocked && !safety.stopped);
  useAcidSquelch(secret.raving && !muted && !safety.stopped);
  // the alarm's birdsong joins the rise unless Dawn Chorus is already singing
  useAlarmBirds(awake.on && !muted && effect.id !== "chorus", awake.mins * 60 * (window.__awakeScale || 1));
  // Exploding Head Syndrome keeps the music (Round 171), steady, but no hum
  useAmbientBeat(!silent || effect.id === "exploding", 0);
  useTinnitus(effect.id === "paralysis");
  hypno.sleep = sleep;
  useHypnagogia(effect.id === "hypnagogic" && !sleep);
  useExplodingHead(effect.id === "exploding" && !sleep);
  usePruritus(effect.id === "pruritus" && !sleep);
  useApnoea(effect.id === "apnoea" && !sleep);
  useBirdSounds(effect.id === "stillwater" && !safety.stopped);
  useMorningSounds(effect.id, morningSide && !safety.stopped);
  useRbdThud(effect.id === "rbd" && !sleep);
  useDistraction(effect.id === "distraction");
  useEyelidChoir(effect.id === "eyelid" && !sleep);
  useEffect(() => {
    // RBD snaps back level when stopped mid-jolt
    if (safety.stopped && effect.id === "rbd") {
      const st = document.querySelector(".stage");
      if (st) st.style.transform = "";
    }
  }, [safety.stopped, effect.id]);
  // Round 325: typing "acid" just starts the acid rave (there is no Mayday to unlock any more)
  const startAcid = () => {
    if (sleep) return;
    secret.reveal();
  };
  useHiddenTriggers({ onAcid: startAcid });
  const acid = { on: secret.raving, toggle: () => (secret.raving ? secret.calm() : startAcid()) };

  useEffect(() => { rave.on = secret.raving; }, [secret.raving]);
  useEffect(() => {
    humFlags.quiet = sleep;
    if (!sleep) return;
    setAcidUnlocked(false);
    secret.calm();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sleep]);
  useEffect(() => {
    if (!acidUnlocked && ACID_MODES.includes(effect.id)) setIndex(EIG);
  }, [acidUnlocked, effect.id]);

  useEffect(() => {
    let timer;
    const wake = () => {
      setIdle(false);
      clearTimeout(timer);
      timer = setTimeout(function idleCheck() {
        if (document.querySelector(".sleep-panel:focus-within")) timer = setTimeout(idleCheck, 1000);
        else setIdle(true);
      }, 3000);
    };
    const onKey = (e) => {
      wake();
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('[role="dialog"]')) return;
      if (e.code === "Space") e.preventDefault();
    };
    const onBlur = () => setTimeout(() => {
      if (document.activeElement?.tagName === "IFRAME") document.activeElement.blur();
    }, 400);
    const track = (e) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.last = performance.now(); };
    wake();
    window.addEventListener("mousemove", wake);
    window.addEventListener("touchstart", wake);
    window.addEventListener("pointermove", track);
    window.addEventListener("pointerdown", track);
    window.addEventListener("keydown", onKey);
    window.addEventListener("blur", onBlur);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("mousemove", wake);
      window.removeEventListener("touchstart", wake);
      window.removeEventListener("pointermove", track);
      window.removeEventListener("pointerdown", track);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("blur", onBlur);
    };
  }, []);

  const cls = ["stage", "dark", effect.id === "eigengrau" && "is-eigengrau", effect.id === "dream" && "is-dream", effect.id === "hypnagogic" || effect.id === "exploding" ? "is-black" : null, (effect.id === "phosphenes" || MORNING_MODES.includes(effect.id)) && "is-bright", idle && !anyOpen && "is-idle", anyOpen && "is-opts", sleep && "is-sleeping", secret.raving && "is-raving", safety.stopped && "is-stopped", morningSide && "is-morning", isFull && "is-full", bloom && "is-bloom", !morningSide && hasNhs(effect.id) && "has-nhs"].filter(Boolean).join(" ");

  return (
    <main className={cls} data-testid="visualiser-stage">
      <canvas ref={canvasRef} className="stage-canvas" data-testid="canvas-experience" />
      <div className="vignette" />
      <div className="grain" />
      <div key={effect.id} className="effect-flash" data-testid="effect-flash" data-effect={effect.id} />
      {secret.raving && <div key={`rave-${secret.hits}`} className="rave-layer" data-testid="rave-overlay"><div className="rave-flash" data-testid="rave-flash" /></div>}
      <ColourBloom />
      <canvas ref={fishRef} className="fish-canvas" data-testid="fish-canvas" />
      <DroneShade />
      <SoundHint muted={muted} />
      {sleep && <SleepFade mins={sleepMins} endsAt={nowSleep ? sleepMode.endsAt : undefined} onTick={setSleepLeft} onWake={() => setSleepOn(false)}
        onDone={() => {}} dreamAfter={dreamAfter} />}
      {dawn > 0 && !sleep && <DawnGlow key={`dawn-${dawn}`} onDone={endDawn} />}
      {/* Round 261: moon sync is always on; Eigengrau keeps its lighter grain */}
      <MoonVeil moon={moon} show={!morningSide && effect.id !== "eigengrau"} />
      <FullMoonGlow moon={moon} show={!morningSide} />
      <SkyArc moon={moon} />
      <JourneyEnd on={journeyEnded} onDone={() => setJourneyEnded(false)} />
      {/* Round 278: once an alarm is set, the picture and sound fade down to nothing until it rises */}
      <div className="alarm-dim" data-on={awake.waiting} data-testid="alarm-dim" aria-hidden="true" />
      {effect.id === "madeit" && <KindLine />}
      {wakeFade > 0 && <div key={wakeFade} className="morning-fade" data-testid="morning-fade" aria-hidden="true" />}

      <AboutText muted={muted} modeId={effect.id} />

      <footer className="hud hud-bottom" ref={footRef} data-modal={modalOpen ? "open" : "closed"} data-closing={closing} data-busy={effect.id === "milkyway" || sleepOn || !!awake.alarm || override}>
        {/* Round 284: every bottom control sits under one "options" link */}
        <button type="button" className="modal-link" aria-expanded={modalOpen} onPointerEnter={hoverOpen} onPointerLeave={hoverLeave}
          onClick={() => setModalOpen((o) => (o && Date.now() - hover.current.at < 800 ? true : !o))}
          aria-label={modalOpen ? "options: hide the options" : "options: create a sleep countdown, pause effects and noise, mute, cycle through zones, full screen, set a gentle wakeup alarm, add sunset & sunrise to calendar, story book, secrets"}
          data-testid="modal-options-link"><span className="ml-label">options</span></button>
        <CycleTimer journey={journey} hidden={modalOpen} />
        {secretsShown && !modalOpen && <SecretRow key={revealAt} activeId={effect.id} acid={acid} onSelect={pickMode} dimSecs={override || secretPeek ? 300 * (window.__secretScale || 1) : 0} />}
        <div className="modal-sheet" data-testid="modal-options-panel" onPointerEnter={hoverOpen} onPointerLeave={hoverLeave}>
        <div className="title-stack">
          {/* Round 270: a second tap turns the countdown off; the button keeps its size */}
          <NowSleepLink activeId={effect.id} onSelect={(i) => {
            awake.stop(); journey.stop();
            if (effect.id !== "milkyway" && awake.alarm) awake.setAlarm("");
            if (effect.id === "milkyway") leaveMilkyway();
            else if (morningSide) goSide(EFFECTS[i].id); else setIndex(i);
          }} />
          <SleepLength mins={sleepMins} setMins={setSleepMins} />
        </div>
        <div className="wait-pair" data-testid="wait-pair">
          {/* Round 253: "wait" mutes all sound, like the M key */}
          <button type="button" className="ml-item now-sleep-link wait-link" aria-pressed={muted} onClick={() => setMutedState((m) => !m)}
            title="pause effects and noise: silence all sound. tap again to bring it back." aria-label={muted ? "pause effects and noise is on: sound is silenced. Tap to bring it back." : "pause effects and noise: silence all sound. Tap again to bring it back."}
            data-testid="wait-button"><span className="ml-dot" /><span className="ns-sleep wait-word">pause effects and noise</span></button>
          {/* Round 357: mute silences the sound at once while the visuals keep moving; the alarm still rings */}
          <button type="button" className="ml-item now-sleep-link mute-link" aria-pressed={hushed} onClick={() => setHushedState((h) => !h)}
            title={hushed ? "unmute: bring Eigengrau's sound back" : "mute: silence Eigengrau's sound at once; the visuals keep moving and the wakeup alarm still rings"}
            aria-label={hushed ? "unmute: Eigengrau is muted. Tap to bring the sound back." : "mute: silence Eigengrau's sound at once. The visuals keep moving and the wakeup alarm still rings."}
            data-testid="mute-button"><span className="ml-dot" /><span className="ns-sleep mute-word">{hushed ? "unmute" : "mute"}</span></button>
          {/* Round 263: "rotate" drifts through every mode, from sleep to You Made It */}
          <span className="rotate-wrap">
          <button type="button" className="ml-item now-sleep-link rotate-link" aria-pressed={journey.on} onClick={() => { if (!journey.on) { awake.stop(); awake.setAlarm(""); setSleepOn(false); setJourneyEnded(false); } journey.toggle(); }}
            title={`cycle through zones: drift through every mode the sky is showing, one at a time, then fade out. ${journey.mins} min each. tap again to stop.`}
            aria-label={journey.on ? "cycle through zones is on: drifting through every mode. Tap to stop." : `cycle through zones: drift through every mode the sky is showing, one at a time, then fade out. ${journey.mins} minutes each.`}
            data-testid="rotate-button"><span className="ml-dot" /><span className="ns-sleep rotate-word">cycle through zones</span></button>
            <RotatePace journey={journey} />
          </span>
          {/* Round 254: turns full screen on and off; Round 266: reads "full screen" (was "keep") */}
          <button type="button" className="ml-item now-sleep-link keep-link" aria-pressed={isFull} onClick={toggleFull}
            title="full screen: fill the whole screen. tap again to return." aria-label={isFull ? "full screen is on. Tap again to return." : "full screen: fill the whole screen. Tap again to return."}
            data-testid="keep-button"><span className="ml-dot" /><span className="ns-sleep keep-word">full screen</span></button>
        </div>
        <SunPlace />
        <div className="bottom-right">
          <AwakeCorner awake={awake} />
        </div>
        <SunCalendar />
        <StoryBook />
        {/* Round 325: "secrets" sits at the bottom of the options list */}
        <button type="button" className="ml-item now-sleep-link keep-link override-link secrets-link" aria-pressed={override} onClick={() => setOverride((o) => !o)}
          title="secrets: show the secret modes in the footer and open every mode on both sides, for 5 minutes. tap again to let the sky decide."
          aria-label={override ? "secrets is on: the secret modes show in the footer and every mode is open. Tap to let the sky decide again." : "secrets: show the secret modes in the footer and open every mode on both sides, day or night, for 5 minutes."}
          data-testid="activate-everything-button"><span className="ml-dot" /><span className="ns-sleep keep-word override-word">secrets</span></button>
        </div>
      </footer>
      {/* Round 223: no more menu: sleep options down the left, wake options down the right */}
      {/* owner: only one side's options at a time, never both */}
      {((!wakeUi && sides.night && !peek) || peekSide === "night") && <aside className="side side-night" data-testid="side-night" aria-label="Sleep options" data-closing={sideClosing || undefined} onPointerMove={sideMove} onPointerLeave={sideGo}>
        <ModeList activeId={effect.id} faded={closedSide === "night" && peek} onSelect={(i) => (wakeUi && peekSide === "night" && EFFECTS[i].id !== "eigengrau" && !ACID_MODES.includes(EFFECTS[i].id) ? crossPick("night", i) : pickMode(i))} />
        {!peek && (sleep || effect.id === "milkyway") && <SleepPanel sleep={sleep} live={nowSleep} mins={sleepMins} setMins={setSleepMins} leftMs={nowSleep ? sleepMode.left : sleepLeft} onToggle={() => { if (!sleepOn) awake.setAlarm(""); setSleepOn((s) => !s); }} />}
      </aside>}
      <aside className="side side-wake" data-testid="side-wake" aria-label={wakeUi ? "Wake options" : "Morning modes"} data-closing={sideClosing || undefined} onPointerMove={sideMove} onPointerLeave={sideGo}>
        {!wakeUi && !peek && <DawnNote sync={sync} show={!safety.stopped} />}
        {peekSide === "morning" && <MorningList activeId={effect.id} faded={closedSide === "morning"} onSelect={(i) => (morningSide || EFFECTS[i].id === "eigengrau" || ACID_MODES.includes(EFFECTS[i].id) ? pickMode(i) : crossPick("morning", i))} />}
        {wakeUi && !peek && <>
          {/* Round 262: no "more..." on the morning side; the list ends with You Made It */}
          <MorningList activeId={effect.id} onSelect={(i) => (morningSide || EFFECTS[i].id === "eigengrau" || ACID_MODES.includes(EFFECTS[i].id) ? pickMode(i) : goSide(EFFECTS[i].id))} />
        </>}
      </aside>
      {/* Round 237: both side links always show, identical slim white; tap to show that side's options */}
      <div className="side-switch side-switch-left" data-testid="side-switch-left">
        {closedSide === "night"
          ? <button type="button" className="safety-stop side-switch-btn" data-stopped="false" data-faded="true" aria-expanded={peek} onClick={clickPeek} onPointerEnter={hoverSide("night")} onPointerLeave={hoverOff}
              aria-label="sleepless: the sleepless modes rest in daylight; show them faded" data-testid="sleepless-switch-button"><span className="ml-label">sleepless</span></button>
          : <button type="button" className="safety-stop side-switch-btn" data-stopped="false" aria-expanded={(!wakeUi && opts) || peekSide === "night"}
              onClick={() => tapSide("night")} onPointerEnter={hoverSide("night")} onPointerLeave={hoverOff} aria-label="sleepless: show the sleepless modes" data-testid="sleepless-switch-button"><span className="ml-label">sleepless</span></button>}
        {!morningSide && <NhsLink activeId={effect.id} />}
        {effect.id === "distraction" && <DistractionMix />}
      </div>
      <div className="side-switch" data-testid="side-switch">
        {safety.stopped
          ? <SafetyStop stopped={safety.stopped} onToggle={safety.toggle} checked={safety.checked} />
          : closedSide === "morning"
            ? <button type="button" className="safety-stop side-switch-btn sunrise-btn" data-stopped="false" aria-expanded={peek} onClick={clickPeek} onPointerEnter={hoverSide("morning")} onPointerLeave={hoverOff}
                aria-label="sunrise: the sunrise modes open an hour before sunrise; show them faded" data-testid="sunrise-button"><span className="ml-label">sunrise</span></button>
            : <button type="button" className="safety-stop side-switch-btn" data-stopped="false" aria-expanded={(wakeUi && opts) || peekSide === "morning"}
              onClick={() => tapSide("morning")} onPointerEnter={hoverSide("morning")} onPointerLeave={hoverOff} aria-label="sunrise: show the sunrise modes" data-testid="morning-switch-button"><span className="ml-label">sunrise</span></button>}
      </div>
      <AboutMark />
      {/* Round 337 / 350: notices (was legal & privacy), small and faint in the footer, always reachable */}
      <div className="legal-foot" data-testid="legal-foot"><LegalLink /></div>
      {/* Round 340: the charity spotlight, small and faint in the footer's left corner */}
      <div className="charity-foot" data-testid="charity-foot"><CharityFooter inline cycle /></div>
      <HomeScreenHint />
      {welcome && <div className="welcome-fade" data-testid="welcome-fade" aria-hidden="true" onAnimationEnd={() => setWelcome(false)} />}
    </main>
  );
};
