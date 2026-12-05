// The same backend address the website uses; the app reads only the website's public files (paintings) from it.
// Round 281: sign-in, payments, the "memory" secret and the visitor count are gone, so the app makes no API calls.
export const SITE = `${process.env.EXPO_PUBLIC_BACKEND_URL}`;
