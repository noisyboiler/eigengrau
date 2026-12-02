import React, { useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { EFFECTS, MORNING_MODES } from "@/effects";
import { useCanvasEffect } from "@/useCanvasEffect";
import { useHum } from "@/useHum";
import { useAcidSounds } from "@/useAcidSounds";
import { useMayday } from "@/mayday";
import { useAmbientBeat } from "@/ambientBeat";
import { useTinnitus } from "@/tinnitus";
import { hypno, useExplodingHead, useHypnagogia } from "@/hypnoSounds";
import { usePruritus } from "@/pruritusSounds";
import { useApnoea } from "@/apnoeaSounds";
import { useRbdThud } from "@/rbdSounds";
import { useEyelidChoir } from "@/eyelidChoir";
import { useBirdSounds } from "@/birdSounds";
import { useMorningSounds } from "@/morningSounds";
import { startWakeTune, stopWakeTune } from "@/wakeTune";
import { startBeat } from "@/tripHop";
import { startLullaby } from "@/lullaby";
import { playDawnBirdsong } from "@/Dawn";
import { getAudio } from "@/audio";

const q = new URLSearchParams(location.search);
const layer = q.get("layer");
window.__events = [];
window.__recStart = 0;

const Mode = ({ id }) => {
  const canvasRef = useRef(null), fishRef = useRef(null);
  const pressureRef = useRef(0), speedRef = useRef(1), stoppedRef = useRef(false);
  const effect = EFFECTS.find((e) => e.id === id);
  useCanvasEffect(canvasRef, effect, pressureRef, speedRef, fishRef, stoppedRef);
  const morningSide = MORNING_MODES.includes(id);
  const silent = morningSide || id === "paralysis" || id === "hypnagogic" || id === "exploding";
  useAmbientBeat(!silent || id === "exploding", 0);
  useTinnitus(id === "paralysis");
  useHypnagogia(id === "hypnagogic");
  useExplodingHead(id === "exploding");
  usePruritus(id === "pruritus");
  useApnoea(id === "apnoea");
  useBirdSounds(id === "stillwater");
  useMorningSounds(id, morningSide || id === "dreaming");
  useRbdThud(id === "rbd");
  useEyelidChoir(id === "eyelid");
  useMayday(id === "mayday");
  useEffect(() => { if (id !== "morning") return; startWakeTune(); return stopWakeTune; }, [id]);
  useEffect(() => {
    let seen = hypno.flashAt, jolts = window.__rbdJolts || 0;
    const t = setInterval(() => {
      if (!window.__recStart) return;
      const at = (performance.now() - window.__recStart) / 1000;
      if (hypno.flashAt !== seen) { seen = hypno.flashAt; window.__events.push({ t: +at.toFixed(2), k: "flash", strong: !!hypno.strong }); }
      if ((window.__rbdJolts || 0) !== jolts) { jolts = window.__rbdJolts; window.__events.push({ t: +at.toFixed(2), k: "jolt" }); }
    }, 25);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="stage" style={{ position: "fixed", inset: 0 }}>
      <canvas ref={canvasRef} />
      <canvas ref={fishRef} style={{ position: "absolute", inset: 0 }} />
    </div>
  );
};

const Layer = ({ name }) => {
  if (name === "hum") useHum(true); // eslint-disable-line
  if (name === "acid") useAcidSounds(true); // eslint-disable-line
  useEffect(() => {
    if (name === "beat") startBeat();
    if (name === "lullaby") startLullaby({ seconds: 60, direct: true });
    if (name === "dawn") playDawnBirdsong(9);
  }, [name]);
  return null;
};

getAudio();
const App = () => (EFFECTS.some((e) => e.id === layer) ? <Mode id={layer} /> : <Layer name={layer} />);
createRoot(document.getElementById("root")).render(<App />);
