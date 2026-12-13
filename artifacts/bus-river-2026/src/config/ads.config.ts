// Owner-supplied Android identifiers only. Empty values disable ad requests.
export const ads = {
  androidAppId: "",
  appOpen: "",
  rewarded: "",
  interstitial: "",
  banner: "",
};
export const adRules = {
  cooldown: 60000,
  openCooldown: 240000,
  after: 2,
  minimum: 5,
  timeout: 5000,
  retry: [5000, 15000, 30000, 60000],
};
