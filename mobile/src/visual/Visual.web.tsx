// Web preview: the same canvas page in an iframe.
import { createElement, forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from "react";
import { StyleSheet, View } from "react-native";
import { visualHtml } from "./visualHtml";
import { SITE } from "@/src/api";

export type VisualHandle = { send: (m: Record<string, unknown>) => void };
type Props = { onMessage?: (m: any) => void };

export const Visual = forwardRef<VisualHandle, Props>(({ onMessage }, ref) => {
  const frame = useRef<HTMLIFrameElement | null>(null);
  const queue = useRef<Record<string, unknown>[]>([]);
  const ready = useRef(false);
  const cb = useRef(onMessage);
  cb.current = onMessage;
  const html = useMemo(() => visualHtml(SITE), []);
  useImperativeHandle(ref, () => ({
    send: (m) => {
      if (ready.current) frame.current?.contentWindow?.postMessage(JSON.stringify(m), "*");
      else queue.current.push(m);
    },
  }));
  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return;
      let m: any;
      try { m = JSON.parse(e.data); } catch { return; }
      if (m.t === "ready") {
        ready.current = true;
        queue.current.forEach((q) => frame.current?.contentWindow?.postMessage(JSON.stringify(q), "*"));
        queue.current = [];
      }
      cb.current?.(m);
    };
    window.addEventListener("message", on);
    return () => window.removeEventListener("message", on);
  }, []);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" testID="canvas-experience">
      {createElement("iframe", { ref: frame, srcDoc: html, title: "eigengrau visuals", style: { border: 0, width: "100%", height: "100%", pointerEvents: "none", background: "#120f2a" } })}
    </View>
  );
});
Visual.displayName = "Visual";
