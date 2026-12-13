# Bus River 2026

Portrait Android puzzle for players aged 13 and up. Pick a clear arrow, park, and let the people at the gate board in order. Drag on the park to inspect the queue. Tap Back to front to return. The small stripe under the gate identifies the next rider color. The tutorial has four buses; all subsequent puzzles have 40–50 vehicles. Riders continuously circle the island clockwise, including between moves. The two inlets refill empty rows. Boarding stays in queue order, but groups can approach different doors at the same time. Continue reloads the saved puzzle. The main campaign is linear. Level 201 onward uses the level number as a seed. There is no server, login or real-money shop.

## Run and verify

Use the configured mobile preview in Replit. For local logic checks use Node 24 and the repository's pinned pnpm. Install at the workspace root with `pnpm install --frozen-lockfile`. From this directory:

- `pnpm run typecheck` and `pnpm test` for logic, animation geometry, controller and storage tests.
- `pnpm run validate:levels` checks the shipped puzzles and writes `docs/LEVELS_REPORT.md`. `pnpm run gen:levels` **replaces** all 200 layouts, then validates them. Do not reroll a published campaign without a save migration.
- `pnpm run art` draws the sprites, station scenery, icon and splash. The opening illustration is bundled separately as assets/images/home-hero.jpg. `node scripts/sound.mjs` synthesizes audio.
- `pnpm exec expo config --json` validates app configuration. `pnpm exec expo export --platform android --output-dir /tmp/bus-river-export` checks Android bundling. This exports code and assets, not an installable Android app or a store bundle.

## Testing ads

The owner's AdMob Android app and four unit identifiers live in `src/config/ads.config.ts`. The game requests **no live ads** in Expo Go, on the web, or in debug builds. `scripts/withAds.cjs` wires the Expo plugin when a standalone Android consumer supplies `react-native-google-mobile-ads`. The native module is not in this Expo Go project. The preview and the JS export alone cannot display ads. No runtime fake ads or preview rewards. `scripts/ad-events.cts` supplies test-only callbacks for deterministic controller tests.

- Advances: a win increments the saved interstitial counter. Only Next may show a preloaded interstitial after three wins, with a 60-second full-screen cooldown. If unavailable, keep the counter due for a later winning transition. No loss, replay or skip counts as a win.
- Rewarded: the earned event alone grants the advertised reward; double coins is once per win (20 to 40). Existing optional assists and in-session restart rules remain. Reopening after full termination with a lost board starts that same level with no app-open or restart video. Background/resume doesn't qualify. An unfinished board still resumes normally.
- Banner: reserve actual height only after load. App-open: skip before the first level completion, after a saved loss, within four minutes of another full-screen ad, when the user has already left Home, or after the launch window. A slow ad initialization must not block Play.
- Validate the native plugin and SDK, UMP consent and privacy settings, banner size, missed-load behavior, reward/close ordering, lifecycle and audio on registered Android test devices before release. Never click production ads for QA.

## Release gates

- Replace `com.example.busriver2026` in `app.json` with the permanent Android package before the first release. Verify the version, increment versionCode for each update, and check signing, target SDK, adaptive icon and splash. Static Expo configuration and the workspace-managed build workflow are used here, not a separate EAS CLI setup.
- Fill `contact.email` and `contact.policy` in `src/config/economy.config.ts`. Complete and host the reviewed privacy policy, then verify Settings links. The in-app offline summary does not replace a public policy.
- Play Console checklist: review Data safety against the final SDK disclosures, declare ads **Yes** for the advertising build, specify the actual audience (13+), complete the content rating questionnaire, provide public policy URL and support email, verify consent and ad placement compliance. Confirm the mandatory retry gate against current store and network policies before rollout.
- Run device QA in `docs/QA_REPORT.md` before any store submission. No APK/AAB, release signing or store submission has been performed here.
