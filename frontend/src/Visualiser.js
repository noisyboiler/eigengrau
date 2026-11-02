import { useCallback, useEffect, useRef, useState } from "react";
import { Eye, EyeOff, Maximize, Minimize } from "lucide-react";
import { EFFECTS } from "@/effects";
import { useCanvasEffect } from "@/useCanvasEffect";
import { pointer } from "@/vessels";
import { useHum } from "@/useHum";
import { SLEEP_OPTIONS, useSleepTimer } from "@/useSleepTimer";
import { SettingsBar } from "@/SettingsBar";

export const Visualiser = () => {
  const canvasRef = useRef(null);
  const [index, setIndex] = useState(0);
  const [isFull, setIsFull] = useState(false);
  const [idle, setIdle] = useState(false);
  const [squeezing, setSqueezing] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [sound, setSound] = useState(false);
  const [fishMode, setFishMode] = useState(1);
  const [sleepMin, setSleepMin] = useState(0);
  const pressureRef = useRef(0);
  const speedRef = useRef(1);
  const effect = EFFECTS[index];
  useCanvasEffect(canvasRef, effect, pressureRef, speedRef);
  const { remaining, asleep } = useSleepTimer(sleepMin);
  useHum(sound, squeezing, asleep);

  const onSpeed = (v) => { speedRef.current = v; setSpeed(v); };
  const onFishMode = () => { pointer.mode = -fishMode; setFishMode(-fishMode); };
  const onSleep = () => setSleepMin((m) => (asleep ? 0 : SLEEP_OPTIONS[(SLEEP_OPTIONS.indexOf(m) + 1) % SLEEP_OPTIONS.length]));

  const squeeze = useCallback((on) => {
    pressureRef.current = on ? 1 : 0;
    setSqueezing(on);
  }, []);

  const next = useCallback(() => setIndex((i) => (i + 1) % EFFECTS.length), []);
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
  }, [next, toggleFull, squeeze]);

  return (
    <main className={`stage dark ${idle ? "is-idle" : ""} ${squeezing ? "is-squeezing" : ""}`} data-testid="visualiser-stage">
      <canvas ref={canvasRef} className="stage-canvas" data-testid="canvas-experience" onPointerDown={(e) => e.pointerType === "mouse" && squeeze(true)} />
      <div className="vignette" />
      <div className="grain" />
      <div key={effect.id} className="effect-flash" />
      <div className={`sleep-fade ${asleep ? "is-asleep" : ""}`} data-testid="sleep-fade-overlay" data-asleep={asleep} onClick={() => setSleepMin(0)} />

      <header className="hud hud-top">
        <span className="brand" data-testid="app-title"><Eye size={14} /> Closed Eyes</span>
        <span className="hint" data-testid="keyboard-shortcut-badge">SPACE change · hold S or click to squeeze · move to guide fish · F full screen</span>
      </header>

      <footer className="hud hud-bottom">
        <div key={effect.id} className="label" data-testid="effect-name-label">
          <span className="label-index">{String(index + 1).padStart(2, "0")} / {String(EFFECTS.length).padStart(2, "0")}</span>
          <h1 className="label-name">{effect.name}</h1>
          <p className="label-sub">{effect.subtitle}</p>
        </div>
        <div className="panel">
        <SettingsBar speed={speed} onSpeed={onSpeed} sound={sound} onSound={() => setSound((s) => !s)}
          fishMode={fishMode} onFishMode={onFishMode} sleepMin={sleepMin} onSleep={onSleep} remaining={remaining} asleep={asleep} />
        <div className="controls">
          <button className="btn-icon btn-squeeze" onPointerDown={() => squeeze(true)} aria-label="Hold to squeeze eyes shut" data-testid="squeeze-button" data-active={squeezing}>
            <EyeOff size={18} />
          </button>
          <button className="btn-main" onClick={next} data-testid="effect-cycle-button">Change effect</button>
          <button className="btn-icon" onClick={toggleFull} aria-label="Toggle full screen" data-testid="fullscreen-toggle-button">
            {isFull ? <Minimize size={18} /> : <Maximize size={18} />}
          </button>
        </div>
        </div>
      </footer>
    </main>
  );
};
