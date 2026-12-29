# Living Heroes 3.0 implementation report

Based on `v7ktory/Crypt-of-the-abyss` branch `feature/living-heroes-vctr`, commit `b23cf0b8a5bc2c1afe245c3f24f6f8a99de53fda`. The implementation branch is `feature/living-heroes-web-modernization`. No other game variant is part of the baseline.

## Changelog

- Migrated the rules and data into strict TypeScript modules and added a typed command dispatcher, reproducible source snapshots and read-only attack odds.
- Built a Vite application with React, Tailwind, responsive CSS, Zustand and the original Russian and English text. Added a new gate illustration, class-slot interface, creation and preview controls, mobile hero and journal dialogs, equipment, settings and backup transfer.
- Added PixiJS actor atlases and scene sizing, GSAP travel, bounded playback, skip, reduced motion and a shared audio mixer. Preserved procedural models and synthesis. Corrected duplicate extra-damage feedback and the displayed result of a deflected critical.
- Migrated same-origin slots and records to IndexedDB with validation, revision checks, rolling backup and temporary-session warnings.
- Added static hosted and portable builds, browser tests, performance probes, screenshot references and CI with an opt-in release path.

## Verification record

Node syntax checks covered the 15 original scripts. The following commands were run from the project root. Temporary output paths and environment-specific browser library directories are omitted. The browser commands ran in separate invocations against production previews on ports 4173 and 4174.

```sh
npm ci
npm run typecheck
npm run lint
npm test
node tests/check-baseline.mjs
npm run build
npm run build:portable
npm run preview -- --port 4174 --host 127.0.0.1 --strictPort
CAPTURE=1 PREVIEW_PORT=4174 npm run test:e2e -- --project=chromium --project=touch
PREVIEW_PORT=4174 npm run test:e2e -- --project=chromium --grep 'a new expedition|room nine'
PREVIEW_PORT=4174 npm run test:e2e -- --project=firefox
npm run test:e2e -- --project=webkit --project=mobile-webkit
PREVIEW_PORT=4174 node tests/performance.mjs
PREVIEW_PORT=4174 node tests/performance.mjs --endurance
git diff --cached --check
```

All package checks passed, including 74 Vitest tests, 793 baseline transitions and the 47 Playwright cases across the project runs. The instant feedback and mobile button style adjustment received additional targeted Chromium and touch checks. Both hosted and portable builds passed. See [testing](testing.md) for reproduction, timings, coverage and limitations, [architecture](architecture.md) for boundaries and [legacy parity](legacy-parity.md) for feature mapping.

## Remaining work

- Verify Windows and macOS CI, physical mobile devices, real GPU recovery, zoom, assistive technology and long sessions. Profile frame times on target devices. The Cloud animated probe averaged 30.5–36.1 fps.
- The complete gameplay path still uses a hybrid renderer. Idle, reactions, death, spells, NPCs and environmental effects retain SVG, CSS and Web Animations. Some visual cleanup uses short timers. The JS presenters, art builders, translation layer and synths remain outside strict TypeScript checks. Further decomposition of the presenter and stronger payload types for secondary events would improve maintainability.
- Review rare encounters, old saves beyond the fixtures and dynamic translations with players. No exhaustive playthrough to level 99 or full hardware compatibility claim is made.
- Review rights and the release branch before any deployment. No live Pages configuration was changed.
