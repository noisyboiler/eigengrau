import { useEffect } from "react";
import { ArrowUpRight } from "lucide-react";
import { EFFECTS, ACID_MODES, MORNING_MODES } from "@/effects";
import { toggleBeat, useBeatOn } from "@/tripHop";

const HALLUCINATIONS = ["hallucinations", "https://www.nhs.uk/mental-health/feelings-symptoms-behaviours/feelings-and-symptoms/hallucinations-hearing-voices/"];
const NHS = {
  dream: ["insomnia", "https://www.nhs.uk/conditions/insomnia/"],
  paralysis: ["sleep paralysis", "https://www.nhs.uk/conditions/sleep-paralysis/"],
  hypnagogic: HALLUCINATIONS,
  eyelid: HALLUCINATIONS,
  parasomnia: ["sleepwalking", "https://www.nhs.uk/conditions/sleepwalking/"],
  phosphenes: ["floaters and flashes", "https://www.nhs.uk/symptoms/floaters-and-flashes-in-the-eyes/"],
  apnoea: ["sleep apnoea", "https://www.nhs.uk/conditions/sleep-apnoea/"],
  rbd: ["night terrors and nightmares", "https://www.nhs.uk/conditions/night-terrors/"],
  pruritus: ["itchy skin", "https://www.nhs.uk/symptoms/itchy-skin/"],
  exploding: ["sleep problems", "https://www.nhs.uk/every-mind-matters/mental-health-issues/sleep/"],
};

const Item = ({ e, i, activeId, onSelect, className = "ml-item", label, style, title, ariaLabel, faded, testId }) => (
  <button className={className} style={style} title={title} aria-label={ariaLabel} data-active={e.id === activeId} aria-current={e.id === activeId} onClick={() => !faded && onSelect(i)}
    aria-disabled={faded || undefined} tabIndex={faded ? -1 : undefined} data-faded={faded || undefined}
    data-testid={testId || `mode-list-item-${e.id}`}>
    <span className="ml-dot" />{label || e.name}
  </button>
);

const useActiveInView = (activeId, list = ".hud-modes") => useEffect(() => {
  // keep the active mode visible when the list scrolls on short screens
  const go = () => document.querySelector(`${list} ul [data-active="true"]`)?.scrollIntoView({ block: "nearest" });
  // again after the list height settles
  const t = [setTimeout(go, 0), setTimeout(go, 250)];
  return () => t.forEach(clearTimeout);
}, [activeId, list]);

// Round 310: the secret B beat sits with the secret modes and, once shown, can be turned on or off at any time
const BeatItem = ({ where }) => {
  const on = useBeatOn();
  return (
    <li><button type="button" className="ml-item ml-secret" aria-pressed={on} data-active={on} onClick={toggleBeat}
      title={on ? "beats: fade the trip-hop beat out" : "beats: slowly bring in the trip-hop beat (or press B)"}
      aria-label={on ? "beats is on: tap to fade the trip-hop beat out" : "beats: slowly bring in the trip-hop beat"} data-testid={`${where}-beat-item`}>
      <span className="ml-dot" />beats</button></li>
  );
};

export const ModeList = ({ activeId, showAcid, secretHour, onSelect, faded }) => {
  useActiveInView(activeId);
  return (
  <nav className="hud hud-modes" aria-label="Modes" data-testid="mode-list" data-faded={faded || undefined}>
    {faded && <p className="ml-faded-note" data-testid="sleepless-faded-note">opens an hour before sunset</p>}
    <span className="ml-label">sleepless modes</span>
    <ul>
      {EFFECTS.map((e, i) => ((ACID_MODES.includes(e.id) && !showAcid) || e.id === "milkyway" || MORNING_MODES.includes(e.id) ? null : (
        <li key={e.id}><Item e={e} i={i} activeId={activeId} onSelect={onSelect} faded={faded && e.id !== "eigengrau"} className={secretHour && ACID_MODES.includes(e.id) ? "ml-item ml-secret" : "ml-item"} /></li>
      )))}
      {showAcid && !faded && <BeatItem where="night" />}
    </ul>
    {/* the START / wake up button is placed over this slot (it's fixed so it stays above the stopped screen) */}
    <div className="wake-slot" aria-hidden="true" data-testid="wake-slot" />
  </nav>
);
};

// Round 259: the playing mode's NHS link is always on screen, under the top-left MODES link
export const hasNhs = (id) => !!NHS[id];

// Round 306: override hides everything but the secret modes; tap override, Esc, or anywhere else to come back
export const OverrideScreen = ({ activeId, onSelect, onClose }) => (
  <div className="override-screen" data-testid="override-screen" onClick={(ev) => { if (!ev.target.closest(".override-list, .override-off")) onClose(); }}>
    <nav className="override-list" aria-label="Secret modes" data-testid="override-list">
      <p className="override-title">secret modes</p>
      <ul>
        {ACID_MODES.map((id) => { const i = EFFECTS.findIndex((e) => e.id === id); return (
          <li key={id}><Item e={EFFECTS[i]} i={i} activeId={activeId} onSelect={onSelect} className="ml-item ml-secret" testId={`override-item-${id}`} /></li>
        ); })}
        <BeatItem where="override" />
      </ul>
    </nav>
    <button type="button" className="override-off" aria-pressed="true" onClick={onClose} title="override: tap to bring everything back"
      aria-label="override is on: only the secret modes show. Tap to bring everything back." data-testid="override-off-button">override</button>
  </div>
);
export const NhsLink = ({ activeId }) => (NHS[activeId] ? (
  <a className="help-link nhs-mode-link" href={NHS[activeId][1]} target="_blank" rel="noopener noreferrer" data-testid="nhs-mode-link">
    NHS: {NHS[activeId][0]} <ArrowUpRight size={12} />
  </a>
) : null);

const EIG = EFFECTS.findIndex((e) => e.id === "eigengrau");

// Round 182: the right-hand "morning modes" list
export const MorningList = ({ activeId, onSelect, onSleep, showSecret, faded }) => {
  useActiveInView(activeId, ".hud-morning");
  return (
  <nav className="hud hud-morning" aria-label="Morning modes" data-testid="morning-list" data-faded={faded || undefined}>
    {faded && <p className="ml-faded-note" data-testid="wakened-faded-note">opens an hour before sunrise</p>}
    <span className="ml-label">morning modes</span>
    <ul>
      {/* Round 300: Eigengrau is in both lists and never faded */}
      <li><Item e={EFFECTS[EIG]} i={EIG} activeId={activeId} onSelect={onSelect} testId="morning-list-item-eigengrau" /></li>
      {EFFECTS.map((e, i) => (MORNING_MODES.includes(e.id) ? (
        <li key={e.id}><Item e={e} i={i} activeId={activeId} onSelect={onSelect} faded={faded} /></li>
      ) : null))}
      {/* Round 298: by day the secret modes' hourly 30 seconds show here */}
      {showSecret && EFFECTS.map((e, i) => (ACID_MODES.includes(e.id) ? (
        <li key={e.id}><Item e={e} i={i} activeId={activeId} onSelect={onSelect} className="ml-item ml-secret" /></li>
      ) : null))}
      {showSecret && !faded && <BeatItem where="morning" />}
    </ul>
    {onSleep && <button type="button" className="fs-link morning-sleep" onClick={onSleep} data-testid="morning-sleep-button">sleep</button>}
  </nav>
  );
};

export const NowSleepLink = ({ activeId, onSelect, scale = 1 }) => {
  const i = EFFECTS.findIndex((e) => e.id === "milkyway");
  return <Item e={EFFECTS[i]} i={i} activeId={activeId} onSelect={onSelect} className="ml-item now-sleep-link" style={{ "--ns-scale": scale }}
    title="create a sleep countdown: drift off into the night sky; the sound fades to silence when the countdown ends" ariaLabel="create a sleep countdown: the Milky Way sleep mode with a countdown"
    label={<span className="ns-sleep" data-testid="now-sleep-word">create a sleep countdown</span>} />;
};
