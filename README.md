# eigengrau

![Eigengrau: the dark opening screen with the about text, the two MODES links, sleep, wait, keep, awake and the eigengrau mark](docs/eigengrau.png)

Eigengrau is a quiet, atmospheric experience for those who cannot sleep. This is a dreamlike interactive space that turns your strange experiences of sleeplessness into something to explore and not to be afraid of anymore.

**Visit: [eigengrau.life](https://eigengrau.life)**

---

## Sleepless modes

Eigengrau · Insomnia · Sleep Paralysis · Hypnagogic Hallucinations · Eyelid Hallucinations · Exploding Head Syndrome · Nocturnal Pruritus · Parasomnia · Phosphenes · Sleep Apnoea · RBD · Sleepwalking · Dreaming

## Morning modes

good morning · still water · Hypnopompia · Sleep Inertia · Dawn Chorus · You Made It

## Main features

- **A minimal screen.** Only the two **MODES** links (top-left for the sleepless side, top-right for the morning side), **sleep**, **wait** (silences all sound, like the M key), **rotate**, **keep** (fills the whole screen; tap again to return), **awake** and the eigengrau mark show. The sleepless modes are open when you arrive; tap a MODES link to open or close that side's modes. Each side's list ends with its last mode (the morning list with You Made It); there is no "more..." menu. Choosing Eigengrau or tapping the eigengrau mark shows the about text, with the charity spotlight and legal & privacy as small links under it. The playing mode's NHS link always shows under the left MODES link.
- **Night and morning sides.** You move between them with a gentle fade. Tap the links or double-tap the screen. Every visit starts on Eigengrau; after that the sides follow your real sunrise and sunset (worked out from your timezone, no location needed), and a choice you make by hand holds until the next sunrise or sunset.
- **Sky arc.** A small, faint arc across the top shows the real sun by day or the moon, in its real phase, by night. Night modes other than Eigengrau grow a little darker towards new moon.
- **sleep:** the Milky Way sleep mode, with a countdown that fades the site to silence and dark.
- **awake:** the morning side comes up and the music rises slowly over the time you set.
- **rotate:** a slow journey through every mode, about 2 minutes each with gentle fades: sleep (Milky Way), every sleepless mode, then every morning mode, resting on You Made It. Tap it again or pick a mode to stop.
- **Keys:** M mutes and unmutes. Esc closes panels, leaves full screen or wakes you gently.
- **Site-made sound and visuals.** Everything is generated in the browser.
- **An iPhone app** built from the same experience (`mobile/`).

## Charities

Eigengrau shines a quiet spotlight on charities that help with sleep and mental health. One charity is shown per visit, as a small link under the about text, next to legal & privacy:

- [The Sleep Charity](https://thesleepcharity.org.uk/)
- [Mind](https://www.mind.org.uk/)
- [Sleep Action](https://sleepaction.org/)
- [The Sleep Society](https://www.sleepsociety.org.uk/)

## Not medical advice

Eigengrau is an artistic experience, not a medical service. If sleep problems are affecting your life, speak to your GP or visit the NHS pages linked in each mode. In an emergency call 999, or 111 for urgent advice.

## Photosensitivity

Some modes use flashing light, sudden sounds and screen shake. Flashing is kept at or below 3 flashes per second. If you have photosensitive epilepsy or feel unwell, stop using the site. Wake up or Esc stops a mode at once.

---

## What's in each folder

| Folder | What it is | How to start it |
| --- | --- | --- |
| `frontend/` | The website (React) | `yarn install`, then `yarn start` (build with `yarn build`) |
| `backend/` | The server (Python FastAPI with MongoDB). Every API route starts with `/api` | `pip install -r requirements.txt`, then `uvicorn server:app --host 0.0.0.0 --port 8001` |
| `mobile/` | The iPhone app (Expo / React Native) | `yarn install`, then `npx expo start` |
| `docs/` | The picture at the top of this page | |

## Settings needed to run it

Put these in a `.env` file in each folder. This list gives the names only: never commit the values.

**backend/.env**
- `MONGO_URL`: MongoDB connection string
- `DB_NAME`: database name
- `CORS_ORIGINS`: website addresses allowed to call the server
- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PUBLISHABLE_KEY`, `STRIPE_ACCOUNT_ID`, `STRIPE_MODE`: donations
- `TIGRIS_ENDPOINT`, `TIGRIS_ACCESS_KEY_ID`, `TIGRIS_SECRET_ACCESS_KEY`, `TIGRIS_BUCKET`: file storage

**frontend/.env**
- `REACT_APP_BACKEND_URL`: address of the backend server
- `REACT_APP_GA_ID`: Google Analytics ID (optional)

**mobile/.env**
- `EXPO_PUBLIC_BACKEND_URL`: address of the backend server

Sign-in uses Emergent-managed Google login. On another host, it may need to be swapped for that host's own service.
