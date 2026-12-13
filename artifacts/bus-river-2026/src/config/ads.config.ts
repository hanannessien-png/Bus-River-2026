// Public Android AdMob identifiers, supplied by the owner. Never request
// production ads in Expo Go, web, or a debug build.
export const ads = {
  androidAppId: "ca-app-pub-6225158226956884~5746587901",
  appOpen: "ca-app-pub-6225158226956884/5004865228",
  rewarded: "ca-app-pub-6225158226956884/3756342679",
  interstitial: "ca-app-pub-6225158226956884/3470236363",
  banner: "ca-app-pub-6225158226956884/2135480102",
};
export const adRules = {
  cooldown: 60000,
  openCooldown: 240000,
  after: 3,
  timeout: 5000,
  maxAge: 55 * 60 * 1000,
  showLimit: 180000,
  retry: [5000, 15000, 30000, 60000],
};
