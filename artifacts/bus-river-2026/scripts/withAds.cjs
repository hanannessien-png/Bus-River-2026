// Keep the Expo Go build native-module free. The separate Android distribution
// supplies the native dependency and the owner's ID together.
const { ads } = require("../src/config/ads.config.ts");
module.exports = (config) => {
  if (!ads.androidAppId) return config;
  // Expo resolves config plugins even for preview and export. The AdMob
  // plugin is only available in the separate native Android distribution.
  try {
    require.resolve("react-native-google-mobile-ads");
  } catch (error) {
    if (error.code !== "MODULE_NOT_FOUND") throw error;
    if (process.env.REQUIRE_ADS) {
      throw new Error(
        "[Bus River] react-native-google-mobile-ads is missing: release build would ship without ads.",
      );
    }
    console.warn(
      "[Bus River] AdMob SDK absent: preview/export without native ads.",
    );
    return config;
  }
  const { withPlugins, withDangerousMod } = require("expo/config-plugins");
  return withPlugins(config, [
    ["react-native-google-mobile-ads", { androidAppId: ads.androidAppId }],
    withRoomKeepRule(withDangerousMod),
  ]);
};

// The ads SDK pulls in WorkManager, whose Room database is created by
// reflection. Without this rule R8 breaks it and release builds crash at launch.
const ROOM_KEEP = `
-keep class * extends androidx.room.RoomDatabase { <init>(); }
`;
function withRoomKeepRule(withDangerousMod) {
  return (config) =>
    withDangerousMod(config, [
      "android",
      (c) => {
        const fs = require("fs");
        const path = require("path");
        const file = path.join(
          c.modRequest.platformProjectRoot,
          "app",
          "proguard-rules.pro",
        );
        const rules = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
        if (!rules.includes("androidx.room.RoomDatabase")) {
          fs.writeFileSync(file, rules + ROOM_KEEP);
        }
        return c;
      },
    ]);
}
