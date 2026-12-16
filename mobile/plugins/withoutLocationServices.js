// Round 329 (store readiness): the app only reads the location once, in the foreground, to place the sundial's sun and moon.
// expo-location's library manifest also declares two location foreground services (for background tracking, never used
// here); this removes them from the Android build so Google Play sees no location foreground service.
const { withAndroidManifest, AndroidConfig } = require("expo/config-plugins");

const SERVICES = [
  "expo.modules.location.services.LocationTaskService",
  "expo.modules.location.next.locationForegroundService.LocationForegroundService",
];

module.exports = (config) =>
  withAndroidManifest(config, (c) => {
    const manifest = c.modResults.manifest;
    manifest.$ = { ...manifest.$, "xmlns:tools": "http://schemas.android.com/tools" };
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(c.modResults);
    app.service = (app.service || []).filter((s) => !SERVICES.includes(s.$?.["android:name"]));
    SERVICES.forEach((name) => app.service.push({ $: { "android:name": name, "tools:node": "remove" } }));
    return c;
  });
