# GAME SPEC

## 0. Originality
The gameplay is a parking-jam / bus-sort puzzle: vehicles with arrows sit on a grid, the player taps them to send them to waiting slots, and colored passengers board vehicles of the same color. Everything else must be 100% original: name, icon, art, sounds, level layouts, wording. Draw all art in code (SVG / Skia / Views). Never copy assets from any existing game.

## 1. Hard constraints
- Android only. Portrait only. Phones and tablets (responsive; on tablets keep the playfield centered with a max width).
- 100% offline and self-contained: no backend, accounts, analytics, Firebase, crash reporting, Play Games, remote config, or HTTP calls (no fetch/axios). The ONLY network use is the Google Mobile Ads SDK (AdMob + UMP consent) through react-native-google-mobile-ads.
- No in-app purchases of any kind. Coins come only from playing and rewarded ads.
- English-only UI. Every user-facing string lives in src/i18n/en.ts.
- TypeScript strict. Use the template's Expo SDK unless it is more than one major version behind the latest stable. Install packages with `npx expo install` so versions match the SDK.
- react-native-google-mobile-ads: choose the version compatible with the installed Expo SDK and React Native, and confirm its Expo config plugin loads (plugin errors have been reported with some version combinations). If it errors, change the version; never drop the plugin.
- Performance: smooth 60 fps on low-end Android (2 GB RAM). Never animate hundreds of nodes at once: draw the passenger queue as batched static art and animate only the first ~12 passengers and those currently boarding. Prefer Reanimated worklets; use React Native Skia where the queue or board needs it.
- The native ad module can be missing (Expo Go, web preview). Load it lazily inside try/catch so the app never crashes, and expose isAdsAvailable(). When unavailable, treat every ad request as 'not available' (toast). Do NOT build fake or mock ads.
- Structure: src/engine (pure TypeScript, no React imports: state, rules, reducer, events, snapshots), src/solver, src/generator, scripts (Node CLI), src/ui, src/services (ads, storage, audio, haptics, time), src/config (economy.config.ts, ads.config.ts, levels.config.ts), src/i18n. Navigation with expo-router. All tunable numbers (prices, rewards, intervals, quotas) live in config files.

## 2. Screen layout (portrait, top to bottom)
1. HUD: round Undo button (top-left), 'Level N' (center), round Pause button (top-right). A small round Hint button under Undo.
2. Passenger zone (~38% of height): grass park. A U-shaped road: two arms start at the top corners and curve inward into a loop around a central oval island. The queue stands along this path in contiguous color blocks. The HEAD of the queue is at the gate, a gap at the bottom-center of the loop that opens onto the parking strip. As passengers leave, the rest advance smoothly along the path.
3. Parking strip (asphalt) with 8 slanted slots in a row, left to right: [VIP] [S1] [S2] [S3] [S4] [E1] [E2] [E3].
   - VIP: orange outline, used only by the VIP booster.
   - S1-S4: standard waiting slots, always available.
   - E1-E3: extra slots, locked at the start of every level (green dashed outline with a '+'). Tapping one opens 'Unlock slot': watch a rewarded ad (one ad per slot) OR pay coins (E1 100, E2 150, E3 200). Unlocked extras last for the current level only and reset when the level ends or restarts.
   - Every parked vehicle shows a number badge under it (remaining seats), tinted with the vehicle color.
4. Board (~40% of height): light lavender-gray panel with the vehicle grid. No visible grid lines. Scale the grid to fit.
5. Booster bar: 3 large rounded blue buttons with count badges; locked ones show a padlock and 'Level N'.
6. Banner area: a fixed-height strip at the very bottom, always reserved even when no ad is loaded.
7. Pause popup: Resume, Restart, Home, Sound / Music / Vibration toggles.

## 3. Vehicles, colors, grid
- 8 colors: red #E53935, orange #FB8C00, yellow #FDD835, green #43A047, cyan #26C6DA, blue #1E88E5, purple #8E24AA, pink #EC407A.
- Color-blind option (Settings, default off): overlay a distinct symbol per color on every vehicle and passenger block (circle, triangle, square, star, diamond, cross, heart, hexagon).
- Vehicles are 1 cell wide, horizontal or vertical, with an arrow on the roof pointing along the long axis in one of 4 directions (up, down, left, right):
  - car: 2 cells, 4 seats
  - minibus: 2 cells, 6 seats
  - bus: 3 cells, 12 seats
  - coach: 4 cells, 20 seats
- Grid: from 5x5 up to 15 columns x 11 rows. Vehicles per level: 6 to 50. Cap board fill at about 62% of cells.
- Invariant: for every color, total passengers in the queue == total seats of that color's vehicles.

## 4. Core rules
- Tapping vehicle V is valid when (a) every cell from V's front to the board edge in its arrow direction is empty and (b) a free slot exists. Slot choice: S1..S4 left to right, then unlocked extras. The VIP slot is never auto-used.
- Invalid tap: short shake + light haptic; for (b) also toast 'No free slot'.
- Valid tap: V slides out along its arrow, then follows a curved road path to its slot and parks (about 600-800 ms). Input stays enabled during animations: the engine resolves each tap instantly (including the full boarding/departure cascade) and returns an ordered event list that the UI plays as a timeline.
- Boarding is a strict FIFO queue. While the head passenger's color equals the color of a parked vehicle that still has seats, that passenger walks from the gate to that vehicle (if several match, the one parked earliest) and boards; its seat badge counts down. Base interval 250 ms per passenger, accelerating to 100 ms after 6 consecutive boardings. If the head matches no parked vehicle, the queue waits.
- When a vehicle's seats reach 0 it drives away and frees its slot.
- WIN: all vehicles have departed.
- LOSE (checked after every resolved action): (no free slot AND the head matches no parked vehicle with seats) OR (no board vehicle can legally move AND the head matches no parked vehicle with seats).
- No timer, no move limit, no lives, no stars.
- Undo: restores the full previous state from a snapshot stack. 3 free per level, then each undo needs a rewarded ad. Disabled while boarding animates.
- Restart: the first 2 restarts of the same level are free; from the 3rd on, a rewarded ad is required. The counter resets when that level is won.
- Win reward: fixed 20 coins (config). Win popup: '+20', [Double coins - watch ad], [Next].
- Lose popup: [Revive - watch ad], [Restart], [Skip level - watch ad] (skip appears from the 3rd failed attempt of the same level and gives no coins). Revive = rewind the last 3 taps (or to the start) AND open the next locked extra slot if any remains.

## 5. Boosters (keep these exact names)
Booster bar, left to right: Jumble (unlocks at Level 5), Arrange (unlocks at Level 2), VIP (unlocks at Level 3). Unlocking grants 1 free charge. With 0 charges, tapping opens a popup: buy with coins (VIP 80, Arrange 60, Jumble 100) or watch a rewarded ad for +1 charge.
- VIP: pick mode; the player taps ANY vehicle on the board (even a blocked one) and it travels to the VIP slot (only if that slot is empty). A VIP vehicle boards like any other.
- Arrange: regroups the remaining queue so each color forms ONE contiguous block. Block order: colors of parked vehicles that still have seats first (in parked order), then the other colors by passenger count, descending. Animate the regrouping.
- Jumble: re-lays out the remaining board vehicles (same vehicles, colors, count) into a new arrangement that is solvable from the current slots and queue. Re-run the generator on the remaining set with a 400 ms budget; fallback: re-roll the directions of blocked vehicles until solvable.
- Hint (small button under Undo): highlights one vehicle that is safe to tap next according to the solver (300 ms budget, otherwise toast 'No hint available'). Costs one rewarded ad or 40 coins.

## 6. Levels
- 200 shipped levels in src/levels/levels.json plus endless generated levels after 200 (seed = level number, same generator, time-boxed; on timeout fall back to a smaller, easier valid level).
- Level 1 is a tiny hand-authored tutorial (3-4 vehicles) with a pulsing finger and 3 short text bubbles: tap a vehicle with a clear path / watch passengers board / a full vehicle leaves. No other tutorials.
- EVERY level must be solvable using only the 4 standard slots: no boosters, no undo, no extra slots. This is mandatory.
- Generator (reverse construction): pick a valid removal order; place vehicles by inserting them in reverse order so each has a clear path at its removal time; assign colors and seats; build the queue so a known winning line exists with at most 4 vehicles parked at once. Raise difficulty by making the winning line harder to find (more dead-end branches, many similar same-color vehicles, queue blocks that force an order).
- Solver: DFS/beam search with memoization on (departed set, parked vehicles and seats, queue index), a node cap, and a difficulty score (branching factor, dead-end count). The validator rejects any level the solver cannot solve.
- Scripts: `npm run gen:levels` and `npm run validate:levels` (Node, reusing src/engine). Validate prints per-level vehicles, colors, difficulty and ends with '200/200 solvable'.
- Difficulty curve (smooth increase inside each band): L1-10 easy (grid 5x5 to 7x7, 6-12 vehicles, 3-4 colors); L11-40 (7x7 to 9x9, 12-22 vehicles, 4-5 colors); L41-100 (9x9 to 12x10, 22-34 vehicles, 5-7 colors); L101-200 (12x10 to 15x11, 34-50 vehicles, 7-8 colors); after 200 stay near the maximum with small seeded variation.
- Background, effects and sounds are the same in every level; only grid size, vehicle count and layout change.

## 7. Meta features (all local, no server)
- Coins. Shop (large): booster packs, vehicle skins, themes, and a 'Free coins' tile (rewarded ad).
- Vehicle skins (e.g. Classic, Retro, Neon, Candy) change body style only; color identity must stay obvious. Themes (Day City, Night City, Spring, Summer, Autumn, Winter) change the park background and lighting. One default is fixed across levels; the player buys others in the Shop (300 to 1500 coins).
- Daily reward: 7-day cycle (50, 60, 80, 100, 120, 150, 250 + 1 booster charge). Claim x2 via rewarded ad.
- Lucky wheel: 1 free spin per day, unlimited extra spins via rewarded ad. Prizes: coins and booster charges.
- Daily missions: 3 per day, a seeded pick from about 10 templates. Achievements: about 20 lifetime milestones with coin rewards.
- All daily logic uses the device's local date. Clock-rollback guard: persist maxSeenTimestamp; if Date.now() is more than 5 minutes behind it, freeze daily features (reward, wheel, missions) and show a message until the clock catches up.
- Settings: Sound FX, Music, Vibration, Color-blind symbols, Privacy options (UMP; only when required), Privacy Policy (opens a URL constant), Support email (mailto constant), Reset progress (with confirm), app version.

## 8. Persistence
- AsyncStorage (or another storage that also works in Expo Go) behind a typed, versioned wrapper with migrations. Every read is try/catch with safe defaults.
- Save: level progress, coins, booster charges and unlocks, skins/themes, settings, daily/wheel/missions/achievements, restart counters, ad counters and cooldown timestamps, and a snapshot of the level in progress after EVERY tap. On cold start, resume the exact level state.

## 9. Audio, haptics, art
- Generate all audio yourself with a Node script that synthesizes short original sound effects (tap, blocked, move, board pop, vehicle full, win, lose, coin, button) and one looping music track. Keep the total under 1.5 MB. Use the audio library recommended for the installed Expo SDK. Music and SFX toggles in Settings; pause music during full-screen ads.
- Haptics with expo-haptics: light on tap, error on blocked, success on win; respects the Vibration toggle.
- Visual style: 2D vector with a toy-like 3/4 top-down look: soft gradients, glossy highlights, drop shadows, rounded bodies with windows and wheel hints, a white arrow badge on each roof, faceless bean-shaped passengers (capsule body + round head). Bright cheerful palette and a rounded bold display font bundled locally (no network font loading).
- Effects (medium): confetti on win, coin fly-ups, shake on blocked/lose, subtle bounce when a vehicle parks. Reduce effects automatically if frame time degrades.
- Generate an original app icon (1024x1024 + Android adaptive foreground/background) and splash with a Node script (SVG to PNG).

## 10. Ads (Google AdMob via react-native-google-mobile-ads) - four formats
- ONE source of truth: src/config/ads.config.ts exports the AdMob Android App ID and four unit IDs (appOpen, banner, interstitial, rewarded). app.config.ts reads the App ID from this file for the config plugin. The owner will paste real IDs into this file only. Until then fill it with Google's official sample IDs (verify them against the official AdMob docs) and a loud TODO comment: App ID ca-app-pub-3940256099942544~3347511713; unit IDs with prefix ca-app-pub-3940256099942544/ : App Open 9257395921, Banner (adaptive) 9214589741, Interstitial 1033173712, Rewarded 5224354917.
- Startup order: (1) UMP consent for all countries (the form shows only where required) -> (2) if ads may be requested, initialize the Mobile Ads SDK -> (3) preload ads. Request config: not child-directed, not under age of consent, max ad content rating PG. Settings shows 'Privacy options' when the UMP privacy-options entry point is required.
- App Open: cold start only. Show once after the splash if loaded, waiting at most 5 seconds for the load, otherwise continue silently. Skip on the very first launch (before Level 1 is completed). At least 4 minutes since any other full-screen ad.
- Banner: anchored adaptive banner at the bottom of Home and Game, always visible (including the tutorial). The reserved space never overlaps the board or the booster bar.
- Interstitial: every finished level counts +1 (win OR loss). Show when the counter reaches 2, the current level is 5 or higher, and at least 60 seconds have passed since any full-screen ad. Show it at the result-screen transition; never mid-play, never on app exit, never while boarding animations run. Reset the counter after showing and preload the next one.
- Rewarded (no daily cap) is used for: unlock extra slot, +1 booster charge, Undo after 3 free, Restart from the 3rd, Revive, Double coins, Double daily reward, extra Lucky Wheel spin, Hint, Shop free coins, Skip level.
- Rewarded rules: grant the reward ONLY inside the earned-reward callback and persist it immediately. Closing early gives nothing. NEVER reset or restart a level because an ad closed or failed. If no ad is ready, show 'Ad not available, try again' and keep retrying loads with backoff (5 s, 15 s, 30 s, then every 60 s). Keep one rewarded ad preloaded at all times and reload after each show.
- During any full-screen ad: pause music, SFX and game input; a global adBusy flag blocks double taps; resume cleanly afterwards.
- Never click live production ads on a development device unless it is registered as a test device.

## 11. Build and publishing support
- app.config.ts: name 'Bus River 2026', slug 'bus-river-2026', version 1.0.0, android versionCode 1, orientation portrait, userInterfaceStyle light, android package placeholder 'com.example.busriver2026' with a TODO to change it before publishing.
- eas.json profiles: development (developmentClient, APK, internal), preview (APK, internal), production (AAB).
- README.md with exact steps: install eas-cli, eas login, development build, `npx expo start --dev-client`, production AAB build, and where to paste AdMob IDs, package name, privacy policy URL and support email.
- docs/PRIVACY_POLICY.md template: the developer collects no personal data; Google AdMob / UMP may collect device identifiers and usage data; link to Google's policy; contact email placeholder.
- Play Console checklist in the README: Data safety (ads), Ads declaration = yes, content rating questionnaire, privacy policy URL.

# PHASES
- Phase 1 - Foundation + core gameplay: project setup and config, engine (state, rules, reducer, events, snapshots), rendering of board / slots / queue with clean vector art, tap-to-park, boarding, win/lose, undo, restart, hand-authored Level 1 plus 4 temporary test levels of growing size, HUD, Pause / Win / Lose popups. No ads, no meta yet.
- Phase 2 - Levels: solver, generator, scripts, 200 shipped levels, validation report, endless mode.
- Phase 3 - Meta and systems: Home, Settings, Shop, boosters, Hint, extra slots, daily reward, wheel, missions, achievements, skins/themes, tutorial, audio, haptics, persistence and resume.
- Phase 4 - Ads: ads service, UMP, four formats, every placement and rule from section 10.
- Phase 5 - Final polish and build: art/effects pass, performance pass, icon/splash, eas.json, README, privacy policy template, QA.

=== END OF SPEC ===
