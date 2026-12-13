// Event-only SDK test double, never imported by the app. No network calls.
const assert = require("node:assert/strict");
const { ads } = require("../src/config/ads.config.ts");
const requests = [],
  shows = [];
const control = {
  allowed: true,
  mode: "close",
  pending: null,
  interstitialAvailable: true,
};
function format(kind) {
  return {
    createForAdRequest(unit) {
      assert.equal(unit, ads[kind]);
      requests.push(kind);
      const listeners = new Map();
      return {
        addAdEventListener(name, callback) {
          listeners.set(name, callback);
        },
        removeAllListeners() {
          listeners.clear();
        },
        load() {
          const notify = () => listeners.get("loaded")?.();
          if (kind === "interstitial" && !control.interstitialAvailable)
            control.pending = notify;
          else notify();
        },
        async show() {
          shows.push(kind);
          if (control.mode === "failed") throw new Error("display failed");
          if (kind === "rewarded" && control.mode === "earned") {
            listeners.get("earned")();
            listeners.get("earned")();
          }
          listeners.get("closed")();
        },
      };
    },
  };
}
const sdk = {
  default: () => ({
    setRequestConfiguration: async () => {},
    initialize: async () => {},
  }),
  AdsConsent: {
    gatherConsent: async () => ({ canRequestAds: control.allowed }),
  },
  AdsConsentPrivacyOptionsRequirementStatus: { REQUIRED: "required" },
  MaxAdContentRating: { PG: "PG" },
  AdEventType: { LOADED: "loaded", CLOSED: "closed", ERROR: "error" },
  RewardedAdEventType: { LOADED: "loaded", EARNED_REWARD: "earned" },
  RewardedAd: format("rewarded"),
  AppOpenAd: format("appOpen"),
  InterstitialAd: format("interstitial"),
};
module.exports = { sdk, control, requests, shows };
