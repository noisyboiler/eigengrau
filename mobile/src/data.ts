// Modes, links and copy mirrored from the website (effects.js, ModeList.js, Guide.js, CharityFooter.js).
export type Mode = { id: string; name: string };

export const EFFECTS: Mode[] = [
  { id: "eigengrau", name: "Eigengrau" },
  { id: "eyelid", name: "Eyelid Hallucinations" },
  { id: "dream", name: "Insomnia" },
  { id: "paralysis", name: "Sleep Paralysis" },
  { id: "hypnagogic", name: "Hypnagogic Hallucinations" },
  { id: "exploding", name: "Exploding Head Syndrome" },
  { id: "pruritus", name: "Nocturnal Pruritus" },
  { id: "parasomnia", name: "Parasomnia" },
  { id: "phosphenes", name: "Phosphenes" },
  { id: "apnoea", name: "Sleep Apnoea" },
  { id: "rbd", name: "RBD" },
  // Round 334: background noises to let the mind drift (rain on a window, café murmur, distant traffic, fan)
  { id: "distraction", name: "Distraction" },
  // Round 324: the braindance secret mode (website braindance.js): its sound is the secret beat
  { id: "braindance", name: "braindance" },
  { id: "milkyway", name: "Sleep" },
  { id: "morning", name: "good morning" },
  { id: "stillwater", name: "still water" },
  { id: "hypnopompia", name: "Hypnopompia" },
  { id: "inertia", name: "Sleep Inertia" },
  { id: "chorus", name: "Dawn Chorus" },
  { id: "madeit", name: "You Made It" },
];
// Round 325: braindance is the one secret mode
export const ACID_MODES = ["braindance"];
// Round 262: Morning Walk, Kettle and Open Window are gone; the list ends on You Made It
export const MORNING_MODES = ["morning", "stillwater", "hypnopompia", "inertia", "chorus", "madeit"];
export const idx = (id: string) => EFFECTS.findIndex((e) => e.id === id);
export const nameOf = (id: string) => EFFECTS.find((e) => e.id === id)?.name || id;

const HALLUCINATIONS: [string, string] = ["hallucinations", "https://www.nhs.uk/mental-health/feelings-symptoms-behaviours/feelings-and-symptoms/hallucinations-hearing-voices/"];
export const NHS: Record<string, [string, string]> = {
  dream: ["insomnia", "https://www.nhs.uk/conditions/insomnia/"],
  paralysis: ["sleep paralysis", "https://www.nhs.uk/conditions/sleep-paralysis/"],
  hypnagogic: HALLUCINATIONS,
  eyelid: HALLUCINATIONS,
  parasomnia: ["sleepwalking", "https://www.nhs.uk/conditions/sleepwalking/"],
  phosphenes: ["floaters and flashes", "https://www.nhs.uk/symptoms/floaters-and-flashes-in-the-eyes/"],
  apnoea: ["sleep apnoea", "https://www.nhs.uk/conditions/sleep-apnoea/"],
  rbd: ["night terrors and nightmares", "https://www.nhs.uk/conditions/night-terrors/"],
  distraction: ["how to get to sleep", "https://www.nhs.uk/live-well/sleep-and-tiredness/how-to-get-to-sleep/"],
  pruritus: ["itchy skin", "https://www.nhs.uk/symptoms/itchy-skin/"],
  exploding: ["sleep problems", "https://www.nhs.uk/every-mind-matters/mental-health-issues/sleep/"],
};

// Round 221: the owner's own order of a sleepless night
export const GUIDE = [
  { id: "dream", mins: 3 },
  { id: "paralysis", mins: 3 },
  { id: "exploding", mins: 3 },
  { id: "chorus", mins: 3 },
];

export const CHARITIES: [string, string, string][] = [
  ["The Sleep Charity", "https://thesleepcharity.org.uk/", "charity-sleep-charity-link"],
  ["Mind", "https://www.mind.org.uk/", "charity-mind-link"],
  ["Sleep Action", "https://sleepaction.org/", "charity-sleep-action-link"],
  ["The Sleep Society", "https://www.sleepsociety.org.uk/", "charity-sleep-society-link"],
];
export const CHARITY_LINES: Record<string, string> = {
  "charity-sleep-charity-link": "helps children, young people and adults sleep better, with advice and a National Sleep Helpline.",
  "charity-mind-link": "offers information and support so no one has to face a mental health problem alone.",
  "charity-sleep-action-link": "gives practical sleep support and training to children, families and the people who care for them.",
  "charity-sleep-society-link": "promotes research and education into sleep and sleep disorders, for everyone's health.",
};

export const ABOUT =
  "Eigengrau is a peaceful, and atmospheric experience for those who cannot sleep.";
// Round 332: shown on two lines, breaking after "peaceful" (screen readers still get ABOUT as one sentence);
// Rounds 340/341/343: no full stop after "sleep" and no comma after "peaceful"
// Round 344: "and" starts the second line
// Round 348: the comma after "peaceful" is back (still no full stop)
// Round 349: the full stop is back at the end
export const ABOUT_LINES = ["Eigengrau is a peaceful,", "and atmospheric experience for those who cannot sleep."];
export const DEFAULT_LINE = "The night is over. You made it. Be gentle with yourself today.";
// Round 336: the plain privacy policy and support pages on the live site (also given to App Store Connect and Google Play)
export const PRIVACY_URL = "https://eigengrau.life/privacy.html";
export const SUPPORT_URL = "https://eigengrau.life/support.html";
export const OWNER_EMAIL = "noisyboiler@googlemail.com";

export const fmtLeft = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const mm = String(m).padStart(h ? 2 : 1, "0"), ss = String(sec).padStart(2, "0");
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
};
