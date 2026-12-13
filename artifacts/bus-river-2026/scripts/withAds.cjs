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
    console.warn(
      "[Bus River] AdMob SDK absent: preview/export without native ads.",
    );
    return config;
  }
  const { withPlugins } = require("expo/config-plugins");
  return withPlugins(config, [
    ["react-native-google-mobile-ads", { androidAppId: ads.androidAppId }],
  ]);
};
