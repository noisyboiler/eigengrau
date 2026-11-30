// Round 189: a dedicated charity footer; more charities can be added to this list
export const CHARITIES = [
  ["The Sleep Charity", "https://thesleepcharity.org.uk/", "charity-sleep-charity-link"],
  ["Mind", "https://www.mind.org.uk/", "charity-mind-link"],
  ["Sleep Action", "https://sleepaction.org/", "charity-sleep-action-link"],
  ["The Sleep Society", "https://www.sleepsociety.org.uk/", "charity-sleep-society-link"],
];

// Round 194: one charity per visit, with a kind line about their work
const LINES = {
  "charity-sleep-charity-link": "helps children, young people and adults sleep better, with advice and a National Sleep Helpline.",
  "charity-mind-link": "offers information and support so no one has to face a mental health problem alone.",
  "charity-sleep-action-link": "gives practical sleep support and training to children, families and the people who care for them.",
  "charity-sleep-society-link": "promotes research and education into sleep and sleep disorders, for everyone's health.",
};
const KEY = "eigengrau-charity-visit";
const pick = () => {
  try {
    const n = (Number(localStorage.getItem(KEY)) || 0) + 1;
    localStorage.setItem(KEY, String(n));
    return n % CHARITIES.length;
  } catch {
    return Math.floor(Math.random() * CHARITIES.length);
  }
};
const SPOT = CHARITIES[pick()];

export const CharityFooter = ({ inline = false }) => {
  const [name, href, id] = SPOT;
  return (
    <nav className={inline ? "charity-footer cf-inline" : "charity-footer"} aria-label="Charity spotlight" data-testid="charity-footer">
      <span className="cf-label">charity</span>
      <a href={href} target="_blank" rel="noopener noreferrer" data-testid={id}>{name}</a>
      <span className="cf-line" data-testid="charity-spotlight-line">{LINES[id]}</span>
    </nav>
  );
};
