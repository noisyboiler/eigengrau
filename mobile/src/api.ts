// Where the app reads the website's public files from at run time (only the Eyelid Hallucinations paintings,
// /eyelid/rel1.jpg ... rel50.jpg, loaded by the visuals' WebView). The app makes no API calls.
// Round 330: published store builds (release, not __DEV__) load them from the live site, so they keep working after the
// preview address is gone; the preview and development keep using EXPO_PUBLIC_BACKEND_URL. A missing value also uses the live site.
export const LIVE_SITE = "https://eigengrau.life";
const env = (process.env.EXPO_PUBLIC_BACKEND_URL || "").replace(/\/+$/, "");
const isPreview = /preview\.emergentagent\.com|emergent\.(host|sh)/i.test(env);
export const SITE = !env || (isPreview && !__DEV__) ? LIVE_SITE : env;
