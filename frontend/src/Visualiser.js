import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUpRight, Eye, EyeOff, Maximize, Minimize } from "lucide-react";
import { INSOMNIA_HELP_URL } from "@/config";
import { EFFECTS } from "@/effects";
import { useCanvasEffect } from "@/useCanvasEffect";
import { pointer } from "@/vessels";
import { useHum } from "@/useHum";
import { SLEEP_OPTIONS, useSleepTimer } from "@/useSleepTimer";
import { SettingsBar } from "@/SettingsBar";
import { useSettings } from "@/useSettings";

export const Visualiser = () => {
  const canvasRef = useRef(null);
  const { index, setIndex, speed, setSpeed, timerPref, setTimerPref, breathing, setBreathing, fishMode, setFishMode } = useSettings();
  const [isFull, setIsFull] = useState(false);
  const [idle, setIdle] = useState(false);
  const [squeezing, setSqueezing] = useState(false);
  const [sound, setSound] = useState(false);
  const [sleepMin, setSleepMin] = useState(0);
  const [bedtime, setBedtime] = useState(false);
  const [flash, setFlash] = useState(false);
  const [sleepRun, setSleepRun] = useState(0);
  const prevBreathing = useRef(breathing);
  const pressureRef = useRef(0);
  const speedRef = useRef(speed);
  const lastTap = useRef(0);
  const effect = EFFECTS[index];
  useCanvasEffect(canvasRef, effect, pressureRef, speedRef);
  const { remaining, asleep } = useSleepTimer(sleepMin, sleepRun);
  useHum(sound, squeezing, asleep);

  useEffect(() => { speedRef.current = bedtime ? 0.1 : speed; }, [bedtime, speed]);
  useEffect(() => { pointer.mode = fishMode; }, [fishMode]);

  const onFishMode = () => setFishMode(-fishMode);
  const onSleep = () => {
    const m = asleep ? 0 : SLEEP_OPTIONS[(SLEEP_OPTIONS.indexOf(sleepMin) + 1) % SLEEP_OPTIONS.length];
    setSleepMin(m);
    if (m) setTimerPref(m);
  };
  const startBedtime = () => {
    prevBreathing.current = breathing;
    setBedtime(true);
    setBreathing(true);
    setSleepMin(timerPref);
    setSleepRun((r) => r + 1);
  };
  const exitBedtime = useCallback(() => {
    setBedtime((b) => {
      if (b) setBreathing(prevBreathing.current);
      return false;
    });
  }, [setBreathing]);
  const wakeUp = () => { setSleepMin(0); exitBedtime(); };
  const onStageDown = () => {
    if (!bedtime) return;
    const now = Date.now();
    if (now - lastTap.current < 400) exitBedtime();
    lastTap.current = now;
  };

  const squeeze = useCallback((on) => {
    pressureRef.current = on ? 1 : 0;
    setSqueezing(on);
  }, []);

  const next = useCallback(() => { setFlash(false); setIndex((i) => (i + 1) % EFFECTS.length); }, [setIndex]);
  const nextMode = () => { setFlash(true); setIndex((i) => (i + 1) % EFFECTS.length); };
  const toggleFull = useCallback(() => {
    const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
    p?.catch(() => {});
  }, []);

  useEffect(() => {
    let timer;
    const wake = () => {
      setIdle(false);
      clearTimeout(timer);
      timer = setTimeout(() => setIdle(true), 3000);
    };
    const onKey = (e) => {
      wake();
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "Escape") exitBedtime();
      if (e.code === "Space") { e.preventDefault(); next(); }
      if (e.key === "f" || e.key === "F") toggleFull();
      if ((e.key === "s" || e.key === "S") && !e.repeat) squeeze(true);
    };
    const onKeyUp = (e) => {
      if (e.key === "s" || e.key === "S") squeeze(false);
    };
    const release = () => squeeze(false);
    const track = (e) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.last = performance.now(); };
    const onFs = () => setIsFull(!!document.fullscreenElement);
    wake();
    window.addEventListener("mousemove", wake);
    window.addEventListener("pointermove", track);
    window.addEventListener("pointerdown", track);
    window.addEventListener("touchstart", wake);
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    window.addEventListener("blur", release);
    document.addEventListener("fullscreenchange", onFs);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("mousemove", wake);
      window.removeEventListener("pointermove", track);
      window.removeEventListener("pointerdown", track);
      window.removeEventListener("touchstart", wake);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      window.removeEventListener("blur", release);
      document.removeEventListener("fullscreenchange", onFs);
    };
  }, [next, toggleFull, squeeze, exitBedtime]);

  const cls = ["stage", "dark", idle && "is-idle", squeezing && "is-squeezing", bedtime && "is-bedtime", breathing && "is-breathing"].filter(Boolean).join(" ");

  return (
    <main className={cls} data-testid="visualiser-stage" data-bedtime={bedtime} onPointerDown={onStageDown}>
      <canvas ref={canvasRef} className="stage-canvas" data-testid="canvas-experience" onPointerDown={(e) => e.pointerType === "mouse" && !bedtime && squeeze(true)} />
      <div className="vignette" />
      <div className="grain" />
      <div className="dim-layer" />
      <div key={effect.id} className="effect-flash" />
      {breathing && !asleep && (
        <div className="breath-cue" data-testid="breathing-cue"><span>breathe in</span><span>breathe out</span></div>
      )}
      {bedtime && !asleep && <div className="bedtime-hint" data-testid="bedtime-hint">Double-tap or Esc to show controls</div>}
      <div className={`sleep-fade ${asleep ? "is-asleep" : ""}`} data-testid="sleep-fade-overlay" data-asleep={asleep} onClick={wakeUp} />

      <header className="hud hud-top">
        <span className="brand" data-testid="app-title"><Eye size={14} /> Closed Eyes</span>
        <div className="hud-top-right">
          <span className="hint" data-testid="keyboard-shortcut-badge">SPACE change · hold S or click to squeeze · move to guide fish · F full screen</span>
          <button className="btn-mode" onClick={nextMode} data-testid="mode-button">MODE</button>
        </div>
      </header>

      <footer className="hud hud-bottom">
        <div key={`${effect.id}-${flash}`} className={`label ${flash ? "label-flash" : ""}`} data-testid="effect-name-label">
          <span className="label-index">{String(index + 1).padStart(2, "0")} / {String(EFFECTS.length).padStart(2, "0")}</span>
          <h1 className="label-name">{effect.name}</h1>
          <p className="label-sub">{effect.subtitle}</p>
        </div>
        <div className="panel">
        <SettingsBar speed={speed} onSpeed={setSpeed} sound={sound} onSound={() => setSound((s) => !s)}
          fishMode={fishMode} onFishMode={onFishMode} sleepMin={sleepMin} onSleep={onSleep} remaining={remaining} asleep={asleep}
          breathing={breathing} onBreathing={() => setBreathing((b) => !b)} onBedtime={startBedtime} />
        <div className="controls">
          <button className="btn-icon btn-squeeze" onPointerDown={() => squeeze(true)} aria-label="Hold to squeeze eyes shut" data-testid="squeeze-button" data-active={squeezing}>
            <EyeOff size={18} />
          </button>
          <button className="btn-main" onClick={next} data-testid="effect-cycle-button">Change effect</button>
          <button className="btn-icon" onClick={toggleFull} aria-label="Toggle full screen" data-testid="fullscreen-toggle-button">
            {isFull ? <Minimize size={18} /> : <Maximize size={18} />}
          </button>
        </div>
        <a className="help-link" href={INSOMNIA_HELP_URL || "#"} target={INSOMNIA_HELP_URL ? "_blank" : undefined}
          rel="noopener noreferrer" data-testid="insomnia-help-link" aria-disabled={!INSOMNIA_HELP_URL} onClick={(e) => !INSOMNIA_HELP_URL && e.preventDefault()}>
          Can't sleep? Get help with insomnia <ArrowUpRight size={12} />
        </a>
        </div>
      </footer>
    </main>
  );
};
