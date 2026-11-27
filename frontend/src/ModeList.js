import { EFFECTS, ACID_MODES } from "@/effects";

const Item = ({ e, i, activeId, onSelect, className = "ml-item" }) => (
  <button className={className} data-active={e.id === activeId} aria-current={e.id === activeId} onClick={() => onSelect(i)}
    data-testid={`mode-list-item-${e.id}`}>
    <span className="ml-dot" />{e.name}
  </button>
);

export const ModeList = ({ activeId, showAcid, onSelect }) => (
  <nav className="hud hud-modes" aria-label="Modes" data-testid="mode-list">
    <span className="ml-label">modes</span>
    <ul>
      {EFFECTS.map((e, i) => ((ACID_MODES.includes(e.id) && !showAcid) || e.id === "milkyway" ? null : (
        <li key={e.id}><Item e={e} i={i} activeId={activeId} onSelect={onSelect} /></li>
      )))}
    </ul>
  </nav>
);

export const NowSleepLink = ({ activeId, onSelect }) => {
  const i = EFFECTS.findIndex((e) => e.id === "milkyway");
  return <Item e={EFFECTS[i]} i={i} activeId={activeId} onSelect={onSelect} className="ml-item now-sleep-link" />;
};
