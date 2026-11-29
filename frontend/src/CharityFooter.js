// Round 189: a dedicated charity footer; more charities can be added to this list
export const CHARITIES = [
  ["The Sleep Charity", "https://thesleepcharity.org.uk/", "charity-sleep-charity-link"],
  ["Mind", "https://www.mind.org.uk/", "charity-mind-link"],
  ["Sleep Action", "https://sleepaction.org/", "charity-sleep-action-link"],
  ["The Sleep Society", "https://www.sleepsociety.org.uk/", "charity-sleep-society-link"],
];

export const CharityFooter = () => (
  <nav className="charity-footer" aria-label="Charities" data-testid="charity-footer">
    <span className="cf-label">charities</span>
    {CHARITIES.map(([name, href, id]) => (
      <a key={id} href={href} target="_blank" rel="noopener noreferrer" data-testid={id}>{name}</a>
    ))}
  </nav>
);
