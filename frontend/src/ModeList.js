import { useEffect } from "react";
import { ArrowUpRight } from "lucide-react";
import { EFFECTS, ACID_MODES, MORNING_MODES } from "@/effects";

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
  sleepwalking: ["sleepwalking", "https://www.nhs.uk/conditions/sleepwalking/"],
  pruritus: ["itchy skin", "https://www.nhs.uk/symptoms/itchy-skin/"],
  exploding: ["sleep problems", "https://www.nhs.uk/every-mind-matters/mental-health-issues/sleep/"],
};

const Item = ({ e, i, activeId, onSelect, className = "ml-item", label, style, title, ariaLabel }) => (
  <button className={className} style={style} title={title} aria-label={ariaLabel} data-active={e.id === activeId} aria-current={e.id === activeId} onClick={() => onSelect(i)}
    data-testid={`mode-list-item-${e.id}`}>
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

export const ModeList = ({ activeId, showAcid, onSelect }) => {
  useActiveInView(activeId);
  return (
  <nav className="hud hud-modes" aria-label="Modes" data-testid="mode-list">
    <span className="ml-label">sleepless modes</span>
    <ul>
      {EFFECTS.map((e, i) => ((ACID_MODES.includes(e.id) && !showAcid) || e.id === "milkyway" || MORNING_MODES.includes(e.id) ? null : (
        <li key={e.id}><Item e={e} i={i} activeId={activeId} onSelect={onSelect} /></li>
      )))}
    </ul>
    {/* the START / wake up button is placed over this slot (it's fixed so it stays above the stopped screen) */}
    <div className="wake-slot" aria-hidden="true" data-testid="wake-slot" />
  </nav>
);
};

// Round 259: the playing mode's NHS link is always on screen, under the top-left MODES link
export const hasNhs = (id) => !!NHS[id];
export const NhsLink = ({ activeId }) => (NHS[activeId] ? (
  <a className="help-link nhs-mode-link" href={NHS[activeId][1]} target="_blank" rel="noopener noreferrer" data-testid="nhs-mode-link">
    NHS: {NHS[activeId][0]} <ArrowUpRight size={12} />
  </a>
) : null);

// Round 182: the right-hand "morning modes" list
export const MorningList = ({ activeId, onSelect, onSleep }) => {
  useActiveInView(activeId, ".hud-morning");
  return (
  <nav className="hud hud-morning" aria-label="Morning modes" data-testid="morning-list">
    <span className="ml-label">morning modes</span>
    <ul>
      {EFFECTS.map((e, i) => (MORNING_MODES.includes(e.id) ? (
        <li key={e.id}><Item e={e} i={i} activeId={activeId} onSelect={onSelect} /></li>
      ) : null))}
    </ul>
    {onSleep && <button type="button" className="fs-link morning-sleep" onClick={onSleep} data-testid="morning-sleep-button">sleep</button>}
  </nav>
  );
};

export const NowSleepLink = ({ activeId, onSelect, scale = 1 }) => {
  const i = EFFECTS.findIndex((e) => e.id === "milkyway");
  return <Item e={EFFECTS[i]} i={i} activeId={activeId} onSelect={onSelect} className="ml-item now-sleep-link" style={{ "--ns-scale": scale }}
    title="sleep countdowner: drift off into the night sky; the sound fades to silence when the countdown ends" ariaLabel="sleep countdowner: the Milky Way sleep mode with a countdown"
    label={<span className="ns-sleep" data-testid="now-sleep-word">sleep countdowner</span>} />;
};
