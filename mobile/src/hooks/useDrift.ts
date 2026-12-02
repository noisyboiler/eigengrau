import { useEffect, useRef } from "react";
import { Animated, Platform } from "react-native";
import { useUiScale } from "./useUiScale";

// drift.js: "sleep" and "wake" glide slowly (about 14 px/s) around the screen, turning back softly at the edges
export const useDrift = (on: boolean, seed: number, box: { w: number; h: number }) => {
  const { w: width, h: height } = useUiScale(); // phone points, inside the scaled controls layer
  const v = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const off = useRef({ x: 0, y: 0 });
  useEffect(() => {
    if (!on) {
      Animated.timing(v, { toValue: { x: 0, y: 0 }, duration: 1600, useNativeDriver: Platform.OS !== "web" }).start();
      off.current = { x: 0, y: 0 };
      return;
    }
    let ang = seed * 2.1 + 0.4;
    const ph = seed * 1.3, t0 = Date.now();
    let last = t0, raf = 0;
    // resting position is a bottom corner; how far it may travel each way
    const limX = seed === 0 ? [0, width - box.w - 16] : [-(width - box.w - 16), 0];
    const limY = [-(height - box.h - 120), 0];
    const frame = () => {
      const now = Date.now(), dt = Math.min(100, now - last) / 1000, s = (now - t0) / 1000;
      last = now;
      const speed = 14 * Math.min(1, s / 5);
      ang += Math.sin(s * 0.11 + ph) * 0.35 * dt;
      let x = off.current.x + Math.cos(ang) * speed * dt, y = off.current.y + Math.sin(ang) * speed * dt;
      if (x < limX[0] || x > limX[1]) { x = Math.max(limX[0], Math.min(limX[1], x)); ang = Math.PI - ang; }
      if (y < limY[0] || y > limY[1]) { y = Math.max(limY[0], Math.min(limY[1], y)); ang = -ang; }
      off.current = { x, y };
      v.setValue(off.current);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [on, seed, width, height, box.w, box.h, v]);
  return v;
};
