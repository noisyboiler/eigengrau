# eigengrau

![Eigengrau: the dark opening screen with the about text, the sleep modes and awake modes links, the modal options link and the eigengrau mark](docs/eigengrau.png)

Eigengrau is a quiet, atmospheric experience for those who cannot sleep. This is a dreamlike interactive space that turns your strange experiences of sleeplessness into something to explore and not to be afraid of anymore.

**Visit: [eigengrau.life](https://eigengrau.life)**

---

## Sleepless modes

Eigengrau · Insomnia · Sleep Paralysis · Hypnagogic Hallucinations · Eyelid Hallucinations · Exploding Head Syndrome · Nocturnal Pruritus · Parasomnia · Phosphenes · Sleep Apnoea · RBD · Sleepwalking

## Morning modes

good morning · still water · Hypnopompia · Sleep Inertia · Dawn Chorus · You Made It

## Main features

- **Works without JavaScript.** With JavaScript turned off (and for search engines), the page shows a plain, readable version: the about text, every mode described in everyday words people search for (can't sleep, woke up and couldn't move, loud bang in my head...), each with its NHS advice link, the support charities near the top, and legal & privacy. With JavaScript on, the normal site replaces it.
- **A minimal screen.** Only the **sleep modes** link (top-left, the sleepless side) and the **awake modes** link (top-right, the morning side), a **modal options** link at the bottom centre and the eigengrau mark show. Modal options opens a small panel holding **sleep countdown**, **paused mode** (silences all sound, like the M key), **rotate through modes**, **full screen mode** (fills the whole screen; tap again to return) and **set alarm**; tap the link again or anywhere outside to close it. Opening it closes the about text, and showing the about text closes it, so the two never overlap. The sleepless modes are open when you arrive; tap a modes link to open or close that side's modes. Each side's list ends with its last mode (the morning list with You Made It); there is no "more..." menu. Choosing Eigengrau or tapping the eigengrau mark shows the about text, with the charity spotlight and legal & privacy as small links under it (legal & privacy describes Eigengrau as a voluntary sleep health portal: free, with no donations and no advertising). The playing mode's NHS link always shows under the sleep modes link.
- **Sleepwalking.** Dark paintings of sleepwalkers drift behind a dark figure walking slowly towards one of three dark doors; point (or tap) at the door it is heading for. Soft, distant footsteps follow it and stop as it fades through. When it gets there it quietly begins again, an endless calm wander. On phones the doors sit spaced apart, clear of the mode list and above the bottom buttons.
- **Night and morning sides.** You move between them with a gentle fade. Tap the links or double-tap the screen. Every visit starts on Eigengrau; after that the sides follow your real sunrise and sunset (worked out from your timezone, no location needed), and a choice you make by hand holds until the next sunrise or sunset.
- **Sundial.** A small, faint arc between the sleep modes and awake modes links. By day the sun travels from the right-hand (morning) link at sunrise, over the top, to the left-hand (sleepless) link at sunset; by night the moon, in its real phase, travels back from left to right. At sunrise and sunset the two cross-fade gently over a few minutes. It asks the browser for your location to place the sun; if you decline, it uses your timezone. Night modes other than Eigengrau grow a little darker towards new moon.
- **Music and about at once.** The music starts as the page loads wherever the browser allows, and every visit shows the about text straight away (it stays for 13 seconds and then fades gently; clicking it closes it sooner). The mode options stay hidden while the about text shows and fade in as it fades out. If the browser holds the sound back, a short note says "to hear eigengrau: click or tap anywhere, or press any key", with a follow-up on allowing sound in the site settings (Safari: "Allow All Auto-Play"; Chrome: Sound "Allow") if it stays silent.
- **sleep countdown:** the Milky Way sleep mode with a countdown; the sound fades to silence at the end. The small line under it shows the length (5 min to 3 h, default 60 min) and opens a slider. Tap sleep countdown again to turn it off.
- **set alarm:** choose or clear a wake time (the small "alarm off" / "alarm 07:15" line). Once an alarm is set, the picture and sound fade down to nothing until it rises. At that time the music starts very quietly, rises gently over the rise length ("rise over 10 min") and the morning side comes up. The page has to stay open. The alarm and the sleep countdown or rotate through modes are never on together: starting the countdown or rotate gently turns a set alarm off (and the dimming lifts), and setting an alarm turns them off.
- **rotate through modes:** a slow journey through every mode, one at a time with gentle fades (2 min each by default): every sleepless mode, then every morning mode, ending on You Made It, after which the whole site, picture and sound, fades out with one faint closing line: "goodnight" A tap or key brings it back. It never starts the sleep countdown. Tap it again or pick a mode to stop.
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
- `TIGRIS_ENDPOINT`, `TIGRIS_ACCESS_KEY_ID`, `TIGRIS_SECRET_ACCESS_KEY`, `TIGRIS_BUCKET`: file storage

**frontend/.env**
- `REACT_APP_BACKEND_URL`: address of the backend server
- `REACT_APP_GA_ID`: Google Analytics ID (optional)

**mobile/.env**
- `EXPO_PUBLIC_BACKEND_URL`: address of the backend server

There are no accounts, sign-in or payments.
