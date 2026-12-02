# eigengrau

![Eigengrau: the dark opening screen with the about text, the two MODES links, pillfill, sleep, awake, spangle and the eigengrau mark](docs/eigengrau.png)

Eigengrau is a quiet, atmospheric experience for those who cannot sleep. This is a dreamlike interactive space that turns your strange experiences of sleeplessness into something to explore and not to be afraid of anymore.

**Visit: [eigengrau.life](https://eigengrau.life)**

---

## Sleepless modes

Eigengrau · Insomnia · Sleep Paralysis · Hypnagogic Hallucinations · Eyelid Hallucinations · Exploding Head Syndrome · Nocturnal Pruritus · Parasomnia · Phosphenes · Sleep Apnoea · RBD · Sleepwalking · Dreaming

## Morning modes

good morning · still water · Hypnopompia · Sleep Inertia · Dawn Chorus · Open Window · Kettle · Morning Walk · You Made It

## Main features

- **A minimal screen.** Only the two **MODES** links (top-left for the sleepless side, top-right for the morning side), **pillfill** (full screen), **sleep**, **awake**, **spangle** and the eigengrau mark show. The sleepless modes are open when you arrive; tap a MODES link to open or close that side's modes. Every other option sits under **more...** below the mode list. **spangle** goes straight to Eyelid Hallucinations. Choosing Eigengrau shows the about text.
- **Night and morning sides.** You move between them with a gentle fade. Tap the links, double-tap the screen or use sun sync.
- **sleep:** the Milky Way sleep mode with a countdown. The SLEEP timer fades the site to silence and dark.
- **awake:** music rises slowly at a time you set, and the wake alarm can be set from the night side.
- **guided night:** a gentle journey through the modes that ends at Dawn Chorus.
- **Calm controls:** HUM, moon sync, sun sync, drift, drip, screen off and morning dream. **pillfill** at the top centre turns full screen on and off.
- **Night Notes:** leave a kind, anonymous note. Notes are private until the owner approves them, then they may drift faintly through the dark.
- **Keys:** M mutes and unmutes. Esc closes panels, leaves full screen or wakes you gently.
- **Site-made sound and visuals.** Everything is generated in the browser.
- **An iPhone app** built from the same experience (`mobile/`).

## Charities

Eigengrau shines a quiet spotlight on charities that help with sleep and mental health. The spotlight sits under **more...** below each side's mode list, with the visitor count and legal & privacy:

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
- `NOTES_OWNER_EMAIL`: who approves Night Notes
- `EMERGENT_EMAIL_KEY`, `EMAIL_FROM_NAME`: the owner's note alert emails

**frontend/.env**
- `REACT_APP_BACKEND_URL`: address of the backend server
- `REACT_APP_GA_ID`: Google Analytics ID (optional)

**mobile/.env**
- `EXPO_PUBLIC_BACKEND_URL`: address of the backend server

Sign-in uses Emergent-managed Google login, and the note alerts use an Emergent email key. On another host, these two may need to be swapped for that host's own services.
