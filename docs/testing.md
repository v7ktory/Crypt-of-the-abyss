# Release verification

## Combat regression checks

Run `npm run test:e2e -- combat-ui.spec.ts rest.spec.ts treasure.spec.ts` after building. The tests compare the arena and its container on every animation frame, including the first and final states. They cover melee and fireball turns, the second cast offer, victory, camping, fountains, chests and exiting the secret corridor. A stable but unused strip under the arena fails this check too. They check travel in both directions, compare shortcuts with the full menus and verify that the center of each enabled command is clickable before scrolling. They also check the attack position after a buff and when End Turn takes its place. The desktop suite checks keyboard control of Divine Smite in English. The unit suite includes a simulated 240 ms between frames.

## Environment and reproduction

Cloud Linux ran Debian 13 on a two-CPU quota with an 8 GiB limit and Node 24.22.3. No physical Windows, macOS, Android or iOS devices were attached. Headless Playwright 1.66 used Chromium 160.0.8195.19, Firefox 162.0 and WebKit 27.2. Chromium enabled SwiftShader for the desktop project. No separate installed branded Chrome was available. Firefox needed a process environment that permitted its sandbox initialization. WebKit used local Debian runtime libraries. These are environment details, not application dependencies.

Run from the root with Node 22.12 or newer.

```sh
npm ci
npm run typecheck
npm run lint
npm test
npm run build
npm run build:portable
npx playwright install --with-deps chromium firefox webkit
npm run test:e2e
```

All package checks and both production builds passed. The compiler runs in strict mode. Rollup removes misplaced pure annotations from Zod with a nonfatal warning. npm also warned about the maintenance status of ESLint 9. The hosted release uses 16 hashed assets totaling about 1.72 MB uncompressed, including optional renderer chunks. The portable document is about 1.72 MB. Opening it via file URL in Chromium and WebKit, creating a hero, previewing, leaving the tavern, entering room one and reloading showed a resumable slot.

## Rule and storage checks

Vitest passed **74 tests in three files**. With the base commit present, `node tests/check-baseline.mjs` also independently matched 793 original transitions against the fixture. The 60 deterministic cases span all five classes, both appearances and six start depths, with at most 16 combat iterations per case. The tests compare the signed seed, event order and combined state/event digest at every step. Live states also pass the save boundary. See [the source map](legacy-parity.md).

Additional coverage includes all weapon and hero combinations, all 38 enemy definitions on floors 1, 15 and 40, critical/advantage rolls, odds purity, enemy reflection, damage accounting, combat legality, bonus actions, one-time rewards, three-door restrictions, victory, trade, slot isolation, corrupted or oversized imports, quota failure, migration rollback, stale tabs and playback deadlines. These simulations do not predict win rates.

## Browser results

All 47 cases passed across the final project runs. The shared six play the migration, attack, inventory, creation, settings, shop, skip, resize and JSON flows. Extended cases run only on desktop Chromium. The two newest progression probes ran as a separate filtered Chromium invocation. The suite starts a production preview under `/Crypt-of-the-abyss/`. Use PREVIEW_PORT to select another port when multiple test runs share a machine.

| Playwright project | CSS viewport | Passed | Largest observed hero displacement in the normal melee test |
| --- | --- | ---: | ---: |
| chromium | 1280 × 720 | 23 | 405.06 px |
| firefox | 1280 × 720 | 6 | 405.04 px |
| webkit | 1280 × 720 | 6 | 405.06 px |
| touch, Pixel 7 emulation | 412 × 839 | 6 | 190.33 px |
| mobile-webkit, iPhone 13 emulation | 390 × 664 | 6 | 188.28 px |

All five reported the Pixi actor layer and returned to zero. The test samples the locomotion container through a test-only data attribute, separately from screenshots. Screen-space pixel motion is not inferred from the final frame. The test allows SVG fallback on environments without a usable renderer. The individual-model probe runs the real presentation director against each of 36 SVG drawings and checks pivot geometry, attack and death animation durations at 1× and 2.2× and suppression at instant speed. It is not a complete encounter for each model.

Desktop checks include ten repeated previews, fast melee and enemy responses with every class, bow and spell projectiles, area casting and declining an extra cast, the guardian of room nine, Second Wind, item holds in the floor 20 tavern, mobile keyboard dismissal, a seeded new expedition through rewards and room two, instant combat, permadeath and a prepared vault victory. A screenshot cannot verify sequencing. Tests fail on uncaught page errors, error console output or HTTP errors.

The combat viewport check inspects visible button, stage, sprite and HUD bounds and horizontal scroll widths at 320×568, 360×800, 390×844, 430×932, 531×800, 568×320, 844×390, 740×508, 768×1024, 901×658, 1024×768, 1101×650, 1280×720, 1366×768, 1440×900, 1920×1080, 2560×1440, 3440×1440 and 3840×2160. It caught an overflowing action hint and fog bounds. Under CPU contention WebKit exposed a travel deadline that could stop short of contact. The fix completes travel on timeout while preserving genuine cancellation. A separate mobile test caught a legacy close handler attached to native dialogs.

## Captures

Run `CAPTURE=1 npm run test:e2e -- --project=chromium --project=touch` in a POSIX shell. Screenshots are saved under test-results. These review copies use WebP compression. The hero, encounter and merchant are controlled by fixtures or the launch seed. Screenshots suppress animations. Decorative random details may differ.

| View | Desktop | Phone |
| --- | --- | --- |
| Gate and slots | [Desktop](screenshots/desktop-menu.webp) | [Phone](screenshots/mobile-menu.webp) |
| Creation | [Desktop](screenshots/desktop-creation.webp) | [Phone](screenshots/mobile-creation.webp) |
| Tavern | [Desktop](screenshots/desktop-tavern.webp) | [Phone](screenshots/mobile-tavern.webp) |
| Combat | [Desktop](screenshots/desktop-combat.webp) | [Phone](screenshots/mobile-combat.webp) |
| Equipment | [Desktop](screenshots/desktop-inventory.webp) | [Phone](screenshots/mobile-inventory.webp) |
| Merchant | [Desktop](screenshots/desktop-merchant.webp) | [Phone](screenshots/mobile-merchant.webp) |

## Performance probe

Start `npm run preview` after building, then run `node tests/performance.mjs` in another shell. The Cloud run used port 4174. This exercises 20 consecutive attacks with enemy responses at 2.2× using the fighter fixture and a single durable enemy. Both HP pools are raised to keep the workload stable. It samples requestAnimationFrame intervals at 1366×768 in headless Chromium, including forced stalls and idle time between effects.

Two animated runs took 37.22 and 37.91 seconds. The first sampled 1,343 frames, averaging 36.1 fps with a 17.3 ms median and 73.5 ms p95. The second averaged 30.5 fps with an 18.0 ms median and 90.4 ms p95 while other work shared the instance. Both used the Pixi layer. This falls short of a consistent 60 fps. It measures page callbacks in a constrained software-rendering environment, not physical GPU throughput.

Run `node tests/performance.mjs --endurance` for 200 instant actions. The probe originally left 142 short-lived text nodes at the final click. Instant feedback now keeps only the last label per target and the journal retains the details. A repeat took 3.94 seconds, with two labels at the final click and none after 2.5 seconds. The stage still had two actors and one canvas, 160 visible journal entries, enabled actions and no storage warning. The animated timings were collected before this instant-only label change. The endurance run is a burst test, not a multi-hour soak.

## Limits

The physical Windows/macOS Chrome behavior, browser zoom and display scaling matrix, real mobile GPUs, accessibility with assistive technology, background-tab throttling, forced GPU loss on real hardware and exhaustive bilingual review remain unverified. The browser suite targets representative scenarios. It does not prove every branch of every encounter or visual equivalence at every frame. CI is configured separately. No CI or deployment result is implied by these local runs.
