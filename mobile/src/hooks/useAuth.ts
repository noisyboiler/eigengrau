import { useCallback, useEffect, useRef, useState } from "react";
import { Platform } from "react-native";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { api } from "@/src/api";

export type User = { user_id: string; email: string; name: string; picture?: string; unlocked?: boolean } | null;

WebBrowser.maybeCompleteAuthSession();

const exchange = async (sessionId: string): Promise<User> => {
  const r = await api("/auth/session", { method: "POST", body: JSON.stringify({ session_id: sessionId }) }).catch(() => null);
  return r && r.ok ? r.json() : null;
};

export const loginWithGoogle = async (onUser: (u: User) => void) => {
  // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
  if (Platform.OS === "web") {
    const redirectUrl = window.location.origin + "/";
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
    return;
  }
  const redirectUrl = Linking.createURL("/");
  const res = await WebBrowser.openAuthSessionAsync(`https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`, redirectUrl);
  if (res.type !== "success") return;
  const m = res.url.match(/session_id=([^&#]+)/);
  if (m) onUser(await exchange(m[1]));
};

export const useAuth = () => {
  const [user, setUser] = useState<User>(null);
  const [loading, setLoading] = useState(true);
  const processed = useRef(false);
  const refresh = useCallback(async () => {
    const r = await api("/auth/me").catch(() => null);
    const u = r && r.ok ? await r.json() : null;
    setUser(u);
    setLoading(false);
    return u;
  }, []);
  useEffect(() => {
    const fromUrl = (url: string | null) => url?.match(/session_id=([^&#]+)/)?.[1];
    const run = async () => {
      const initial = Platform.OS === "web" ? window.location.href : await Linking.getInitialURL();
      const sid = fromUrl(initial);
      if (!sid || processed.current) { refresh(); return; }
      processed.current = true;
      if (Platform.OS === "web") window.history.replaceState(null, "", window.location.pathname);
      setUser(await exchange(sid));
      setLoading(false);
    };
    run();
  }, [refresh]);
  return { user, loading, refresh, setUser };
};
