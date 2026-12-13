import React, { useSyncExternalStore } from "react";
import { AppState, Platform, View } from "react-native";
import Constants from "expo-constants";
import { ads, adRules as cfg } from "../../config/ads.config";
import { rules } from "../../config/levels.config";
type Kind = "rewarded" | "interstitial" | "appOpen";
type Slot = {
  instance: any;
  ready: boolean;
  loadedAt: number;
  finish?: (ok: boolean) => void;
  earned?: () => void;
};
let sdk: any,
  ready = false,
  busy = false,
  privacy = false,
  openUsed = false,
  revision = 0;
const loaded: Partial<Record<Kind, Slot>> = {},
  listeners = new Set<() => void>();
function notify() {
  revision++;
  listeners.forEach((f) => f());
}
function subscribe(f: () => void) {
  listeners.add(f);
  return () => {
    listeners.delete(f);
  };
}
export function useAds() {
  useSyncExternalStore(
    subscribe,
    () => revision,
    () => 0,
  );
  return { busy, privacy };
}
export function isAdsAvailable() {
  return ready;
}
export function adBusy() {
  return busy;
}
function preload(k: Kind, tries = 0) {
  if (!ready || !ads[k] || loaded[k] || (k === "appOpen" && openUsed)) return;
  const reward = k === "rewarded",
    events = sdk.AdEventType,
    klass = reward
      ? sdk.RewardedAd
      : k === "appOpen"
        ? sdk.AppOpenAd
        : sdk.InterstitialAd;
  const slot: Slot = { instance: null, ready: false, loadedAt: 0 };
  loaded[k] = slot;
  const finish = (failed = false) => {
    if (loaded[k] !== slot) return;
    delete loaded[k];
    slot.instance?.removeAllListeners();
    slot.finish?.(!failed);
    if (failed)
      setTimeout(
        () => preload(k, tries + 1),
        cfg.retry[Math.min(tries, cfg.retry.length - 1)],
      );
    else preload(k);
  };
  try {
    const ad = (slot.instance = klass.createForAdRequest(ads[k]));
    ad.addAdEventListener(
      reward ? sdk.RewardedAdEventType.LOADED : events.LOADED,
      () => {
        slot.ready = true;
        slot.loadedAt = Date.now();
      },
    );
    ad.addAdEventListener(events.CLOSED, () => finish());
    ad.addAdEventListener(events.ERROR, () => finish(true));
    if (reward)
      ad.addAdEventListener(sdk.RewardedAdEventType.EARNED_REWARD, () => {
        const fn = slot.earned;
        slot.earned = undefined;
        fn?.();
      });
    ad.load();
  } catch {
    finish(true);
  }
}
export async function initAds() {
  if (
    !ads.androidAppId ||
    (typeof __DEV__ !== "undefined" && __DEV__) ||
    Platform.OS !== "android" ||
    Constants.executionEnvironment === "storeClient"
  )
    return;
  try {
    sdk = require("react-native-google-mobile-ads");
    if (!sdk?.AdsConsent) {
      console.warn("Native AdMob SDK unavailable; no ad requests.");
      return;
    }
    const info = await sdk.AdsConsent.gatherConsent().catch(() =>
      sdk.AdsConsent.getConsentInfo(),
    );
    privacy =
      info.privacyOptionsRequirementStatus ===
      sdk.AdsConsentPrivacyOptionsRequirementStatus.REQUIRED;
    notify();
    if (!info.canRequestAds) return;
    const mobile = sdk.default();
    await mobile.setRequestConfiguration({
      tagForChildDirectedTreatment: false,
      tagForUnderAgeOfConsent: false,
      maxAdContentRating: sdk.MaxAdContentRating.PG,
    });
    await mobile.initialize();
    ready = true;
    notify();
    for (const k of ["rewarded", "interstitial"] as const) preload(k);
  } catch {
    console.warn("Ads could not be initialized. Gameplay remains available.");
    ready = false;
    notify();
  }
}
export async function privacyOptions() {
  if (!sdk || busy) return;
  busy = true;
  notify();
  try {
    await sdk.AdsConsent.showPrivacyOptionsForm();
    ready = false;
    notify();
    for (const key of Object.keys(loaded) as Kind[]) {
      loaded[key]?.instance.removeAllListeners();
      delete loaded[key];
    }
    await initAds();
  } finally {
    busy = false;
    notify();
  }
}
async function show(k: Kind, grant?: () => void) {
  const ad = loaded[k];
  if (!ready || !ad?.ready || busy || AppState.currentState === "background")
    return false;
  if (Date.now() - ad.loadedAt >= cfg.maxAge) {
    delete loaded[k];
    ad.instance.removeAllListeners();
    preload(k);
    return false;
  }
  busy = true;
  ad.ready = false;
  notify();
  try {
    return await new Promise<boolean>((resolve) => {
      ad.earned = grant;
      // Recover from a lost native close/error event instead of leaving input
      // and music muted indefinitely. Never grant on timeout.
      const watchdog = setTimeout(() => {
        if (loaded[k] !== ad) return;
        delete loaded[k];
        ad.earned = undefined;
        ad.instance.removeAllListeners();
        preload(k);
        resolve(false);
      }, cfg.showLimit);
      ad.finish = (ok) => {
        clearTimeout(watchdog);
        resolve(ok);
      };
      Promise.resolve()
        .then(() => ad.instance.show())
        .catch(() => {
          clearTimeout(watchdog);
          if (loaded[k] === ad) {
            delete loaded[k];
            ad.instance.removeAllListeners();
            preload(k);
          }
          resolve(false);
        });
    });
  } finally {
    busy = false;
    notify();
  }
}
export async function showRewarded(placement: string, grant: () => void) {
  let rewarded = false;
  const shown = await show("rewarded", () => {
    rewarded = true;
    grant();
  });
  return { placement, rewarded, shown };
}
export function showInterstitial(count: number, last: number) {
  if (count < cfg.after || Date.now() - last < cfg.cooldown)
    return Promise.resolve(false);
  return show("interstitial");
}
export async function showAppOpen(
  index: number,
  last: number,
  canShow = () => true,
) {
  if (
    openUsed ||
    !index ||
    !ready ||
    !ads.appOpen ||
    Date.now() - last < cfg.openCooldown
  )
    return false;
  preload("appOpen");
  openUsed = true;
  const end = performance.now() + cfg.timeout;
  while (
    canShow() &&
    loaded.appOpen &&
    !loaded.appOpen.ready &&
    performance.now() < end
  )
    await new Promise((r) => setTimeout(r, 100));
  if (!canShow() || !loaded.appOpen?.ready) {
    loaded.appOpen?.instance.removeAllListeners();
    delete loaded.appOpen;
    return false;
  }
  return show("appOpen");
}
export function BannerSlot({ onHeight }: { onHeight: (n: number) => void }) {
  useAds();
  const showBanner = ready && !!ads.banner;
  const [loaded, setLoaded] = React.useState(false),
    [height, setHeight] = React.useState<number>(rules.banner);
  const visible = loaded && showBanner;
  React.useLayoutEffect(() => {
    if (!showBanner && loaded) setLoaded(false);
    onHeight(visible ? height : 0);
  }, [visible, height, onHeight, showBanner, loaded]);
  if (!showBanner) return null;
  return (
    <View
      style={{
        alignItems: "center",
        width: "100%",
        height: visible ? height : 0,
        overflow: "hidden",
      }}
    >
      <sdk.BannerAd
        unitId={ads.banner}
        size={sdk.BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        onAdLoaded={() => setLoaded(true)}
        onSizeChange={(size: { height: number }) => {
          if (size?.height > 0) setHeight(size.height);
        }}
        onAdFailedToLoad={() => setLoaded(false)}
      />
    </View>
  );
}
