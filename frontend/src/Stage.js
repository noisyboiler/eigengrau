import { useCallback, useEffect, useRef, useState } from "react";
import { Maximize, Minimize, Moon, Volume2, VolumeX, Zap } from "lucide-react";
import { ColourBloom } from "@/ColourBloom";
import { AboutMark, AboutText } from "@/About";
import { SafetyStop, useSafetyStop } from "@/SafetyStop";
import { ModeList, MorningList, NowSleepLink } from "@/ModeList";
import { useMorningSounds } from "@/morningSounds";
import { KindLine } from "@/KindLine";
import { AlarmChip, AwakeCorner, useAwake } from "@/Awake";
import { NotesChip, NotesDrift, NotesPanel } from "@/NightNotes";
import { ScreenOffChip, ScreenOffLayer, useScreenOff } from "@/ScreenOff";
import { useDoubleTap } from "@/doubleTap";
import { DreamJournal } from "@/DreamJournal";
import { HomeScreenHint } from "@/HomeScreenHint";
import { stopBeat, toggleBeat } from "@/tripHop";
import { startWakeTune, stopWakeTune } from "@/wakeTune";
import { enterFull, exitFull, fullElement, onFullChange } from "@/fullscreen";
import { RotateControl, useRotate } from "@/Rotate";
import { DawnNote, SunSyncControl, useSunSync } from "@/sunSync";
import { MoonInSky, MoonSyncControl, MoonVeil, useMoonSync } from "@/moon";
import { useBirdSounds } from "@/birdSounds";
import { SleepFade, SleepPanel } from "@/SleepFade";
import { DawnGlow } from "@/Dawn";
import { DroneShade } from "@/DroneShade";
import { VisitorCount } from "@/VisitorCount";
import { LegalLink } from "@/Legal";
import { GuideControl, GuideStatus, useGuide } from "@/Guide";
import { CharityFooter } from "@/CharityFooter";
import { DriftControl, DriftStop, useDrift } from "@/drift";
import { useDrip, useDripSettings } from "@/drip";
import { DripChip, DripPanel } from "@/DripPanel";
import { humFlags } from "@/humSurprise";
import { useTinnitus } from "@/tinnitus";
import { hypno, useExplodingHead, useHypnagogia } from "@/hypnoSounds";
import { usePruritus } from "@/pruritusSounds";
import { useApnoea } from "@/apnoeaSounds";
import { useRbdThud } from "@/rbdSounds";
import { useEyelidChoir } from "@/eyelidChoir";
import { useSleepModeCountdown } from "@/SleepModeCountdown";
import { AudioToggle } from "@/AudioToggle";
import { useSecret } from "@/SecretLink";
import { EFFECTS, ACID_MODES, MORNING_MODES } from "@/effects";
import { useCanvasEffect } from "@/useCanvasEffect";
import { pointer, rave } from "@/vessels";
import { useHum } from "@/useHum";
import { getAudio, setMuted } from "@/audio";
import { useAcidSounds } from "@/useAcidSounds";
import { useMayday } from "@/mayday";
import { setAmbientLevel, useAmbientBeat } from "@/ambientBeat";

const NS_MAX = 8;
import { useMemory } from "@/useMemory";
import { api, useAuth } from "@/auth";
import { SecretGate } from "@/SecretGate";
import { useHiddenTriggers } from "@/useHiddenTriggers";

const loadIndex = () => {
  return EFFECTS.findIndex((e) => e.id === "eigengrau");
};

export const Stage = () => {
  const canvasRef = useRef(null);
  const fishRef = useRef(null);
  const pressureRef = useRef(0);
  const speedRef = useRef(1);
  const [index, setIndex] = useState(loadIndex);
  const [idle, setIdle] = useState(false);
  const [hum, setHum] = useState(false);
  const [acidOn, setAcidOn] = useState(false);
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
  const acidRef = useRef(false);
  acidRef.current = acidUnlocked;
  const [isFull, setIsFull] = useState(false);
  const toggleFull = () => (fullElement() ? exitFull() : enterFull());
  useEffect(() => onFullChange((f) => { if (!f) window.__fsExitAt = Date.now(); setIsFull(f); }), []);
  const effect = EFFECTS[index];
  // footer height as a CSS variable, so the mode list can stop above it on short screens
  const footRef = useRef(null);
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
        // everything in the nav except the scrolling list (label, wake + full screen slot, NHS link, padding)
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
  const awake = useAwake(sleep, () => { setSleepOn(false); leaveMilkyway(); });
  useEffect(() => { if (never) setSleepOn(false); }, [never]);
  const silent = MORNING_MODES.includes(effect.id) || effect.id === "paralysis" || effect.id === "hypnagogic" || effect.id === "exploding" || sleepMode.done;
  const secret = useSecret();
  const [wakeFade, setWakeFade] = useState(0);
  // Round 182: wake up / Esc stops this mode at once and fades gently into "good morning"
  // only one side shows at a time: the sleepless list + wake up, or the morning list + sleep
  const morningSide = MORNING_MODES.includes(effect.id);
  const goSide = (id) => { setIndex(EFFECTS.findIndex((e) => e.id === id)); setWakeFade(Date.now()); };
  const safety = useSafetyStop(() => setHum(true), () => { if (!morningSide) goSide("morning"); });
  // Round 217: a double-tap anywhere (not on a control) switches gently between night and morning
  // drift lives on the night side; switching sides settles everything back in place
  useEffect(() => { setDrift(false); if (morningSide) stopBeat(); }, [morningSide]); // eslint-disable-line react-hooks/exhaustive-deps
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
  const wasStopped = useRef(true);
  useEffect(() => {
    if (wasStopped.current && !safety.stopped) setIndex(0);
    wasStopped.current = safety.stopped;
  }, [safety.stopped]);
  const [muted, setMutedState] = useState(false);
  useEffect(() => () => stopBeat(0.5), []);
  useEffect(() => { setMuted(muted); }, [muted]);
  useEffect(() => {
    // M toggles mute, A surfaces the about text; wait briefly so typing a word like "memory" or "acid" doesn't trigger them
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
    };
    window.addEventListener("keydown", onKey);
    return () => { clearTimeout(pending); window.removeEventListener("keydown", onKey); };
  }, []);
  const [nsClicks, setNsClicks] = useState(0);
  useEffect(() => { setAmbientLevel(1 - 0.08 * nsClicks); }, [nsClicks]);
  const rotate = useRotate({ index, setIndex, acid: acidUnlocked, stopped: safety.stopped, sleep });
  const morningRotate = useRotate({ index, setIndex, stopped: safety.stopped, morning: true });
  const sync = useSunSync({ stopped: safety.stopped, morningSide, goSide });
  const moon = useMoonSync();
  const [drift, setDrift] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const screen = useScreenOff();
  // Round 232: "tingle" shows every option from both sides at once, smaller; tap again or Esc to hide
  const [tingle, setTingle] = useState(false);
  // Round 237: tapping a side link shows that side's options; tap again (or Esc) to hide
  const [optsSide, setOptsSide] = useState(null);
  const opts = optsSide === (morningSide ? "morning" : "night");
  const anyOpen = tingle || opts;
  useEffect(() => { setOptsSide((o) => (o === (morningSide ? "morning" : "night") ? o : null)); }, [morningSide]);
  useEffect(() => {
    window.__moreOpen = tingle;
    if (!anyOpen) return;
    const onKey = (e) => { if (e.key === "Escape" && !(window.__modals > 0)) { e.stopImmediatePropagation(); setTingle(false); setOptsSide(null); } };
    window.addEventListener("keydown", onKey, true);
    return () => { window.removeEventListener("keydown", onKey, true); setTimeout(() => { window.__moreOpen = false; }, 0); };
  }, [anyOpen]);
  const tapSide = (side) => {
    setTingle(false);
    if ((side === "morning") === morningSide) { setOptsSide((o) => (o === side ? null : side)); return; }
    setOptsSide(side);
    if (side === "night") goSide("eigengrau"); else safety.toggle();
  };
  const NARROW = "(max-width: 640px), (max-height: 460px)";
  const [narrow, setNarrow] = useState(() => window.matchMedia(NARROW).matches);
  useEffect(() => {
    const m = window.matchMedia(NARROW);
    const on = () => setNarrow(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  useDrift(drift && !safety.stopped && !sleep);
  const guide = useGuide({ goSide, effectId: effect.id, rotate });
  const [welcome, setWelcome] = useState(true);
  const stoppedRef = useRef(false);
  stoppedRef.current = safety.stopped;
  useCanvasEffect(canvasRef, effect, pressureRef, speedRef, fishRef, stoppedRef);
  useHum(hum && !silent);
  useAcidSounds(acidOn && !silent);
  useMayday(effect.id === "mayday" && acidUnlocked);
  // Exploding Head Syndrome keeps the music (Round 171), steady, but no hum
  useAmbientBeat(!silent || effect.id === "exploding", 0);
  useTinnitus(effect.id === "paralysis");
  hypno.sleep = sleep;
  useHypnagogia(effect.id === "hypnagogic" && !sleep);
  useExplodingHead(effect.id === "exploding" && !sleep);
  usePruritus(effect.id === "pruritus" && !sleep);
  useApnoea(effect.id === "apnoea" && !sleep);
  useBirdSounds(effect.id === "stillwater" && !safety.stopped);
  useMorningSounds(effect.id, (morningSide || effect.id === "dreaming") && !safety.stopped);
  useRbdThud(effect.id === "rbd" && !sleep);
  useEyelidChoir(effect.id === "eyelid" && !sleep);
  useEffect(() => {
    // RBD snaps back level when stopped mid-jolt
    if (safety.stopped && effect.id === "rbd") {
      const st = document.querySelector(".stage");
      if (st) st.style.transform = "";
    }
  }, [safety.stopped, effect.id]);
  const memory = useMemory(canvasRef, fishRef);
  const auth = useAuth();
  const [gate, setGate] = useState(null);
  const unlocked = !!auth.user?.unlocked;
  // Round 191: global drip mode for signed-in visitors
  const drip = useDripSettings(auth.user);
  const [dripOn, setDripOn] = useState(false);
  const [dripOpen, setDripOpen] = useState(false);
  useDrip(dripOn && !!auth.user && !safety.stopped, drip.s, () => setDripOn(false));
  useHiddenTriggers({
    onAcid: () => {
      if (sleep) return;
      setAcidUnlocked(true);
      secret.reveal();
    },
    onMemory: () => (unlocked ? memory.record() : setGate("locked")),
  });

  useEffect(() => {
    const { pathname, search } = window.location;
    if (!pathname.startsWith("/payment/")) return;
    const sessionId = new URLSearchParams(search).get("session_id");
    window.history.replaceState(null, "", "/");
    if (!pathname.includes("success") || !sessionId) { setGate("locked"); return; }
    setGate("checking");
    let tries = 0, stop = false;
    const poll = async () => {
      if (stop) return;
      const r = await api(`/payments/status/${sessionId}`).catch(() => null);
      if (r && r.status === 404) { setGate("failed"); return; }
      const d = r && r.ok ? await r.json() : null;
      if (d?.payment_status === "paid") { await auth.refresh(); setGate("thanks"); return; }
      if (d && ["expired", "failed"].includes(d.payment_status)) { setGate("failed"); return; }
      if (++tries < 15) setTimeout(poll, 2000);
      else setGate("failed");
    };
    poll();
    return () => { stop = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { rave.on = secret.raving; }, [secret.raving]);
  useEffect(() => {
    humFlags.quiet = sleep;
    if (!sleep) return;
    setAcidOn(false);
    setAcidUnlocked(false);
    secret.calm();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sleep]);
  useEffect(() => {
    if (!acidUnlocked && ACID_MODES.includes(effect.id)) setIndex(0);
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
      if (e.code === "Space") { e.preventDefault(); if (!e.repeat && acidRef.current) setAcidOn((a) => !a); }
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

  const cls = ["stage", "dark", effect.id === "dream" && "is-dream", effect.id === "hypnagogic" || effect.id === "exploding" ? "is-black" : null, (effect.id === "phosphenes" || MORNING_MODES.includes(effect.id)) && "is-bright", idle && !drift && !anyOpen && "is-idle", tingle && "is-tingle", anyOpen && "is-opts", drift && "is-drifting", sleep && "is-sleeping", secret.raving && "is-raving", safety.stopped && "is-stopped", morningSide && "is-morning", isFull && "is-full"].filter(Boolean).join(" ");

  // charity, visitor count and legal: a quiet line above the eigengrau mark, or at the end of the left side on phones
  const neutral = (
    <div className="neutral-foot" data-testid="neutral-foot">
      <CharityFooter inline />
      <VisitorCount />
      <LegalLink />
    </div>
  );
  return (
    <main className={cls} data-testid="visualiser-stage">
      <h1 className="sr-only">Eigengrau</h1>
      <canvas ref={canvasRef} className="stage-canvas" data-testid="canvas-experience" />
      <div className="vignette" />
      <div className="grain" />
      <div key={effect.id} className="effect-flash" data-testid="effect-flash" data-effect={effect.id} />
      {secret.raving && <div key={`rave-${secret.hits}`} className="rave-layer" data-testid="rave-overlay"><div className="rave-flash" data-testid="rave-flash" /></div>}
      {memory.recording && (
        <div className="memory-indicator" data-testid="memory-indicator"><span className="rec-dot" /> {memory.left}</div>
      )}
      <SecretGate state={gate} user={auth.user} onOpenChange={(o) => !o && setGate(null)} />
      <ColourBloom />
      <canvas ref={fishRef} className="fish-canvas" data-testid="fish-canvas" />
      <DroneShade />
      {sleep && <SleepFade mins={sleepMins} endsAt={nowSleep ? sleepMode.endsAt : undefined} onTick={setSleepLeft} onWake={() => setSleepOn(false)}
        onDone={() => { if (!nowSleep && !morningSide) { setIndex(EFFECTS.findIndex((e) => e.id === "dreaming")); setDreamAfter(true); } }} dreamAfter={dreamAfter} />}
      {dawn > 0 && !sleep && <DawnGlow key={`dawn-${dawn}`} onDone={endDawn} />}
      <MoonVeil moon={moon} show={!morningSide} />
      <MoonInSky moon={moon} show={effect.id === "eigengrau" && !safety.stopped} />
      {effect.id === "madeit" && <KindLine />}
      {wakeFade > 0 && <div key={wakeFade} className="morning-fade" data-testid="morning-fade" aria-hidden="true" />}

      <AboutText />

      <NotesPanel open={notesOpen} onClose={() => setNotesOpen(false)} user={auth.user} />
      <NotesDrift show={effect.id === "eigengrau" && !morningSide && !sleep} />
      <DripPanel open={dripOpen} onClose={() => setDripOpen(false)} user={auth.user} drip={drip} on={dripOn} setOn={setDripOn} />
      <footer className="hud hud-bottom" ref={footRef}>
        <div className="title-stack">
          <NowSleepLink activeId={effect.id} scale={1 + 0.08 * nsClicks} onSelect={(i) => {
            awake.stop();
            if (morningSide) goSide(EFFECTS[i].id); else setIndex(i);
            setNsClicks((c) => Math.min(NS_MAX, c + 1));
          }} />
        </div>
        <div className="bottom-right">
          <AwakeCorner awake={awake} disabled={sleep} onToggle={() => { if (!awake.on) leaveMilkyway(); awake.toggle(); }} />
        </div>
      </footer>
      {/* Round 223: no more menu: sleep options down the left, wake options down the right */}
      {/* owner: only one side's options at a time, never both */}
      {(!morningSide || tingle) && <aside className="side side-night" data-testid="side-night" aria-label="Sleep options">
        <ModeList activeId={effect.id} showAcid={acidUnlocked} onSelect={(i) => { setIndex(i); if (EFFECTS[i].id === "eigengrau" && safety.stopped) safety.toggle(); }} />
        <GuideStatus guide={guide} />
        {(sleep || effect.id === "milkyway") && <SleepPanel sleep={sleep} live={nowSleep} mins={sleepMins} setMins={setSleepMins} leftMs={nowSleep ? sleepMode.left : sleepLeft} onToggle={() => setSleepOn((s) => !s)} />}
        <DriftStop on={drift && !safety.stopped} onStop={() => setDrift(false)} />
        <div className="more-chips side-chips">
          <AudioToggle on={sleep} disabled={never} onClick={() => setSleepOn((s) => !s)} testId="sleep-button"
            ariaLabel="Sleep: no acid or loud surprises, fade to black" icon={<Moon size={14} />} label="sleep" />
          <RotateControl rotate={rotate} />
          <AudioToggle on={hum && !silent} disabled={silent} onClick={() => setHum((h) => !h)} testId="hum-button" ariaLabel="Hum forever"
            icon={hum && !silent ? <Volume2 size={14} /> : <VolumeX size={14} />} label="hum" />
          <MoonSyncControl moon={moon} />
          <DriftControl on={drift} toggle={() => setDrift((d) => !d)} />
          <DripChip on={dripOn && !!auth.user} onOpen={() => setDripOpen(true)} />
          <NotesChip onOpen={() => setNotesOpen(true)} />
          <ScreenOffChip onOff={screen.turnOff} />
          <AlarmChip awake={awake} />
          {effect.id === "dreaming" && <DreamJournal />}
          {acidUnlocked && (
            <AudioToggle on={acidOn} testId="acid-sounds-button" ariaLabel="Random acid sounds" icon={<Zap size={14} />} label="303"
              onClick={() => setAcidOn(!acidOn)} />
          )}
        </div>
        <GuideControl guide={guide} />
        {narrow && !morningSide && neutral}
      </aside>}
      <aside className="side side-wake" data-testid="side-wake" aria-label={morningSide ? "Wake options" : "Morning modes"}>
        {!morningSide && <DawnNote sync={sync} show={!safety.stopped} />}
        {(morningSide || tingle) && <>
          <MorningList activeId={effect.id} onSelect={setIndex} />
          <div className="more-chips side-chips">
            <RotateControl rotate={morningRotate} prefix="morning-rotate" label="morning dream" className="morning-rotate" />
            <SunSyncControl sync={sync} />
          </div>
          {narrow && morningSide && neutral}
        </>}
      </aside>
      {/* Round 237: both side links always show, identical slim white; tap to show that side's options */}
      <div className="side-switch side-switch-left" data-testid="side-switch-left">
        <button type="button" className="safety-stop side-switch-btn" data-stopped="false" aria-expanded={!morningSide && opts}
          onClick={() => tapSide("night")} aria-label="sleepless modes: show the sleepless options" data-testid="sleepless-switch-button"><span className="ml-label">sleepless modes</span></button>
      </div>
      <div className="side-switch" data-testid="side-switch">
        {safety.stopped
          ? <SafetyStop stopped={safety.stopped} onToggle={safety.toggle} checked={safety.checked} />
          : <button type="button" className="safety-stop side-switch-btn" data-stopped="false" aria-expanded={morningSide && opts}
              onClick={() => tapSide("morning")} aria-label="morning modes: show the morning options" data-testid="morning-switch-button"><span className="ml-label">morning modes</span></button>}
      </div>
      <div className="centre-links" data-testid="centre-links">
        <button type="button" className="tingle-btn" aria-pressed={tingle} onClick={() => setTingle((t) => !t)}
          aria-label={tingle ? "Hide all options" : "tingle: show every option from both sides"} data-testid="tingle-button">tingle</button>
        {/* Round 239: "spangle" goes straight to Eyelid Hallucinations */}
        <button type="button" className="tingle-btn spangle-btn" aria-pressed={effect.id === "eyelid"} onClick={() => {
          setTingle(false); setOptsSide(null);
          if (morningSide) goSide("eyelid"); else setIndex(EFFECTS.findIndex((e) => e.id === "eyelid"));
        }} aria-label="spangle: go to Eyelid Hallucinations" data-testid="spangle-button">spangle</button>
      </div>
      <AboutMark />
      {!narrow && neutral}
      <ScreenOffLayer off={screen.off} />
      <HomeScreenHint />
      <div className="corner corner-tc" data-testid="corner-fullscreen">
        <button type="button" className="safety-stop corner-full" data-stopped="false" onClick={toggleFull} aria-pressed={isFull}
          aria-label={isFull ? "Leave full screen" : "Full screen"} data-testid="fullscreen-top-button">
          {isFull ? <Minimize size={13} /> : <Maximize size={13} />}<span>{isFull ? "exit full screen" : "full screen"}</span>
        </button>
      </div>
      {welcome && <div className="welcome-fade" data-testid="welcome-fade" aria-hidden="true" onAnimationEnd={() => setWelcome(false)} />}
    </main>
  );
};
