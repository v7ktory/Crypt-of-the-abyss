# Living Heroes 3.0 implementation report

Based on `v7ktory/Crypt-of-the-abyss` branch `feature/living-heroes-vctr`, commit `b23cf0b8a5bc2c1afe245c3f24f6f8a99de53fda`. The desktop branch `feature/desktop-fullhd-ru` starts at `68c77a5` on `feature/living-heroes-web-modernization`. No other game variant is part of the baseline.

## Changelog

- Migrated the rules and data into strict TypeScript modules and added a typed command dispatcher, reproducible source snapshots and read-only attack odds.
- Built a Vite application with React, Tailwind, fixed desktop CSS, Zustand and Russian text. Added a new gate illustration, class-slot interface, creation and preview controls, hero and journal panels, equipment, settings and backup transfer.
- Added PixiJS actor atlases and scene sizing, GSAP travel, bounded playback, skip, reduced motion and a shared audio mixer. Preserved procedural models and synthesis. Corrected duplicate extra-damage feedback and the displayed result of a deflected critical.
- Migrated same-origin slots and records to IndexedDB with validation, revision checks, rolling backup and temporary-session warnings.
- Added static hosted and portable builds, browser tests, performance probes, screenshot references and CI with an opt-in release path.
- Filled the browser window at a uniform scale, kept the hero controls and journal on either side of the arena and applied the same screen-to-game conversion to effects, shadows and popups.
- Removed the translation runtime and alternate layouts. Kept the archive fields needed to read previous saves.

## Verification

See [test instructions](testing.md). Automated browser checks do not substitute for profiling physical GPUs, testing assistive technology or playing every high-level encounter.
