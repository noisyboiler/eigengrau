// Same backend and endpoints as the website (/app/frontend/src/auth.js).
// The backend keeps the sign-in session in a cookie (session_token); the phone's own cookie jar
// keeps it. A token saved under "session_token" is also sent as a Bearer header when present.
import { Platform } from "react-native";
import { storage } from "@/src/utils/storage";

export const API = `${process.env.EXPO_PUBLIC_BACKEND_URL}/api`;
export const SITE = `${process.env.EXPO_PUBLIC_BACKEND_URL}`;
export const TOKEN_KEY = "session_token";

const readToken = async (): Promise<string> => {
  if (Platform.OS === "web") {
    try {
      const v = window.localStorage.getItem(TOKEN_KEY);
      return v ? v.replace(/^"|"$/g, "") : "";
    } catch {
      return "";
    }
  }
  return (await storage.secureGet(TOKEN_KEY, "")) || "";
};

export const api = async (path: string, opts: RequestInit = {}) => {
  const token = await readToken();
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  // the web preview signs in with the Bearer token only (the backend's CORS rules do not allow credentialed calls from another origin)
  return fetch(`${API}${path}`, { credentials: Platform.OS === "web" ? "omit" : "include", ...opts, headers: { ...headers, ...((opts.headers as any) || {}) } });
};
