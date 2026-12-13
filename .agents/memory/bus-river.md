---
name: Bus River owner choices
description: Rules agreed before phase one, including exceptions to the original document.
---
Read docs/SPEC.md before working on each phase, and continue through all phases when completing the game. The user chose an Android-only game with a 13+ audience (ages 13 and up, not OS version), immediate loss with full parking and no matching passenger, draggable queue inspection, undo restores the consumed booster charge as well as board state, and linear progression only.

**Why:** The user confirmed these choices before implementation. The original document is intentionally verbatim, including a conflicting sample ID instruction.

**How to apply:** Treat these answers as overrides in later phases. Never import the sample identifiers from the source brief into the game.

The owner supplied production AdMob identifiers for this game. Interstitials belong only between stages after 3–4 wins, not on losses. For rewarded video they confirmed «المضاعفة والمساعدات زي الاتفاق السابق». After losing they chose «مجانية بعد الإغلاق الكامل».

**Why:** The owner clarified the difference between a full relaunch and returning from the background. A lost save must not trap someone behind a video.

**How to apply:** Keep the third-retry requirement in-session, but grant a fresh attempt on the same level on cold launch after loss, with no app-open or restart video. Do not use live ads for development testing.

The owner replaced the initial screen and difficulty brief: «الشاشة كاملة», «محطة متحركة وزر لعب», «تفاصيل أكتر وملابس وشنط», «مجموعات تركب كذا أتوبيس معًا», «٤٠–٥٠ زي الصورة فورًا» after the tutorial, «تخطيط الخروج وترتيب الألوان», and banner space «تظهر بس مع الإعلان». They prefer all consequential questions together before a coordinated implementation.

**Why:** The owner found the segmented layout, sparse garage and simple opening unconvincing. Their supplied screenshot and video show the two incoming arms, loop, open curb and slanted waiting bays as one physical scene.

**How to apply:** These choices override the original level-density bands and permanently reserved banner. Maintain accurate queue assignments and saved puzzles when evolving parallel boarding or changing level generation.

The owner specifically repeated that the people must actually go around the island («الأشخاص ... بيلفوا»), not merely follow curved paths when boarding.

**Why:** In the supplied recording, the crowd keeps making clockwise laps even between taps, and gaps travel to the feeder lanes after passengers leave.

**How to apply:** Check a complete idle lap and the transition into boarding; a still shot of a full ring is not evidence of this behavior.
