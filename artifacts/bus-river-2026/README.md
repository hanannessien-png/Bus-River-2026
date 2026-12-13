# Bus River 2026

Portrait Android puzzle for players aged 13 and up. Pick a clear arrow, park, and let the people at the gate board in order. Drag on the park to inspect the queue. Tap Back to front to return. The small stripe under the gate identifies the next rider color. The tutorial has four buses; all subsequent puzzles have 40–50 vehicles. Riders continuously circle the island clockwise, including between moves. The two inlets refill empty rows. Boarding stays in queue order, but groups can approach different doors at the same time. Continue reloads the saved puzzle. The main campaign is linear. Level 201 onward uses the level number as a seed. There is no server, login or real-money shop.

## Run and verify

Use the configured mobile preview in Replit. For local logic checks use Node 24 and the repository's pinned pnpm. Install at the workspace root with `pnpm install --frozen-lockfile`. From this directory:

- `pnpm run typecheck` and `pnpm test` for logic, animation geometry, controller and storage tests.
- `pnpm run validate:levels` checks the shipped puzzles and writes `docs/LEVELS_REPORT.md`. `pnpm run gen:levels` **replaces** all 200 layouts, then validates them. Do not reroll a published campaign without a save migration.
- `pnpm run art` draws the sprites, station scenery, icon and splash. The opening illustration is bundled separately as assets/images/home-hero.jpg. `node scripts/sound.mjs` synthesizes audio.
- `pnpm exec expo config --json` validates app configuration. `pnpm exec expo export --platform android --output-dir /tmp/bus-river-export` checks Android bundling. This exports code and assets, not an installable Android app or a store bundle.

## Testing ads

This Expo Go workspace intentionally contains **no ad identifiers**, not even test IDs. No ad requests or simulated rewards run in Expo Go or browser preview. Banner height is reserved only on a successful load. The ad adapter, placements, timing and consent checks live in `src/services/ads`. With no rewarded ad available, the third restart and all further restarts of that level are blocked. After exhausting retries on a loss this may leave no way forward. Do not release with this gate until native ads and the failure policy are reviewed.

For an Android distribution, a compatible native `react-native-google-mobile-ads` dependency and its Expo plugin must be integrated and tested in a supported native environment. They are **not** provided by Expo Go. `scripts/withAds.cjs` reads the same app ID as the runtime and skips the native plugin while empty. Supplying IDs alone does not add the SDK. Set all five owner-provided values only in `src/config/ads.config.ts` (Android app ID, app open, banner, interstitial, rewarded). Verify plugin resolution again with the SDK present. Configure consent in AdMob. Use registered test devices, never interact with live ads. Validate consent denial, options, first launch exclusion, 5-second load timeout, 4-minute cooldown, adaptive banner sizing, level-end cooldowns, reward vs early close, audio/input suspension, offline error/retry, pause and resume on a physical Android phone.

## Release gates

- Replace `com.example.busriver2026` in `app.json` with the permanent Android package before the first release. Verify the version, increment versionCode for each update, and check signing, target SDK, adaptive icon and splash. Static Expo configuration and the workspace-managed build workflow are used here, not a separate EAS CLI setup.
- Fill `contact.email` and `contact.policy` in `src/config/economy.config.ts`. Complete and host the reviewed privacy policy, then verify Settings links. The in-app offline summary does not replace a public policy.
- Play Console checklist: review Data safety against the final SDK disclosures, declare ads **Yes** for the advertising build, specify the actual audience (13+), complete the content rating questionnaire, provide public policy URL and support email, verify consent and ad placement compliance. Confirm the mandatory retry gate against current store and network policies before rollout.
- Run device QA in `docs/QA_REPORT.md` before any store submission. No APK/AAB, release signing or store submission has been performed here.
