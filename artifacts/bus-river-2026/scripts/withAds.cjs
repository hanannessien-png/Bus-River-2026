// Keep the Expo Go build native-module free. The separate Android distribution
// supplies the native dependency and the owner's ID together.
const { ads } = require("../src/config/ads.config.ts");
module.exports = (config) => {
  if (!ads.androidAppId) return config;
  const { withPlugins } = require("expo/config-plugins");
  return withPlugins(config, [
    ["react-native-google-mobile-ads", { androidAppId: ads.androidAppId }],
  ]);
};
