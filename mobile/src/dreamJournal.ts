import { Platform } from "react-native";
import * as Sharing from "expo-sharing";
import { File, Paths } from "expo-file-system";

// DreamJournal.js: keep the current dreamscape as a postcard (share sheet: Save Image, Messages, Files…)
export const saveDream = async (dataUrl: string) => {
  const d = new Date();
  const name = `eigengrau-dream-${d.toISOString().slice(0, 16).replace(/[:T]/g, "-")}.png`;
  if (Platform.OS === "web") {
    const a = Object.assign(document.createElement("a"), { href: dataUrl, download: name });
    document.body.appendChild(a);
    a.click();
    a.remove();
    return true;
  }
  try {
    const f = new File(Paths.cache, name);
    await (f as any).write(dataUrl.replace(/^data:image\/png;base64,/, ""), { encoding: "base64" });
    if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(f.uri, { mimeType: "image/png", UTI: "public.png", dialogTitle: "keep this dream" });
    return true;
  } catch {
    return false;
  }
};
