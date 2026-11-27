const { withAndroidManifest } = require('expo/config-plugins');

/**
 * Hardware features Google Play would otherwise treat as required, which hides Talino from devices that lack them
 * (Play Console, 2026-11-20, on Pawfetti: "android.hardware.screen.portrait" restricted availability; Ulamin and CarMind
 * also got "android.hardware.wifi". The same fix, applied here before Talino's first upload).
 * Neither is a real need: portrait is implied by the activities' `screenOrientation="portrait"` (the app just locks to
 * portrait where it can; a device that only does landscape, such as a desktop window, may still install it), and Wi-Fi
 * by a library's ACCESS_WIFI_STATE permission (expo-network; Talino works on any connection). Declaring them with
 * required=false overrides what Android and the build tools would infer.
 */
const OPTIONAL_FEATURES = ['android.hardware.screen.portrait', 'android.hardware.wifi'];

module.exports = function withOptionalFeatures(config) {
  return withAndroidManifest(config, (mod) => {
    const manifest = mod.modResults.manifest;
    const features = manifest['uses-feature'] ?? [];
    for (const name of OPTIONAL_FEATURES) {
      const existing = features.find((feature) => feature.$['android:name'] === name);
      if (existing) existing.$['android:required'] = 'false';
      else features.push({ $: { 'android:name': name, 'android:required': 'false' } });
    }
    manifest['uses-feature'] = features;
    return mod;
  });
};
