# Склеп Бездны · Crypt of the Abyss 3.0

A single-player, turn-based dungeon crawler in Russian and English. Choose one of five heroes, fight through fifteen named floors, and decide whether to return to the city or venture deeper into the Abyss. The portraits, articulated figures, scenery, music and sound are generated locally.

![Dungeon in high graphics mode](docs/screenshots/crypt-3d.webp)

**Settings → Graphics → High · 3D** uses WebGL 2 for the dungeon. The stonework, gate and steps cast shadows. The articulated heroes and enemies cast projected silhouettes during combat. **Low · 2D** keeps the original illustrated room and reduces GPU work. Devices without WebGL 2 use the illustrated room automatically.

[View the 38 enemy illustrations](docs/screenshots/bestiary.webp) · [Watch six attacks in slow motion](docs/screenshots/monster-attacks.gif)

## Quick start

Use Node.js 22.12 or newer and npm. The Cloud verification used Node 24.22.3. From the repository root run

```sh
npm ci
npm run dev
```

Open the URL Vite prints, normally [the local game](http://localhost:5173/Crypt-of-the-abyss/). For the static release run

```sh
npm run build
npm run preview
```

Open [the production preview](http://localhost:4173/Crypt-of-the-abyss/). Serve the **contents** of `dist/` under `/Crypt-of-the-abyss/`. The hosted build uses an internal screen switcher, hashed assets and no service worker, remote assets, account or backend. Development and preview ports have separate saves.

For a separate local copy, run `npm run build:portable` and open **portable/index.html** directly. This inlines the scripts and styles in one file. The repository entry point and hosted build need a server. File storage policies vary between browsers and moving the file may change its storage origin. Make a backup before moving or replacing it. The original double-click edition remains available at [the source revision](https://github.com/v7ktory/Crypt-of-the-abyss/tree/b23cf0b8a5bc2c1afe245c3f24f6f8a99de53fda).

## How to play

1. Switch **RU / EN** on the title screen. Choose an empty class slot or continue a saved expedition. The circular arrow starts a replacement with confirmation at launch.
2. Choose the class and appearance, assign 27 points or use the suggested scores, and try the attack preview. Start the expedition and leave Bran's tavern.
3. Select an enemy by clicking or tapping it. Choose an attack, spell, skill or item. Most actions advance initiative automatically. A sorcerer can decline the extra cast with End Turn. The journal shows the rolls and outcomes.
4. Equip gear outside combat. Check the merchant, rest when possible and use the contextual room controls. Defeat the dragon and open all three vault chests for victory. Death clears only the fallen class slot. Records survive.
5. The speed button cycles through 1×, 2.2× and instant. Skip finishes playback. Settings include motion, quality and sound. Try low graphics on slow devices. The game follows reduced motion by default.

The hero panel groups combat actions under the portrait. On narrow screens the panel sits above the arena, with the commands beside the portrait. Select a target to see the hit chance on **Attack**. Paladins can toggle **Smite** beside it. After combat, **Advance**, **Rest**, **Inventory** and room actions take the place of combat commands. Use the hero panel or tap the fountain, chest or other object directly in the room. The journal shows initiative and highlights the current turn. On small screens, open the journal to see the full order.

Use a shortcut to cast a spell or use a skill immediately. Swipe the shortcut row on small screens to see more. Numbers show remaining uses, Roman numerals show spell level and ∞ marks a cantrip. Open **Skills** or **Spells** for descriptions and additional options, including sorcerer overchannel.

On the keyboard, use Tab to focus controls, Enter or Space to activate them, I or Ш for inventory and Escape to dismiss ordinary dialogs. Enter or Space attacks when the battlefield has focus. Use **Menu → Save and exit** before closing. Some progression choices require an answer. On small screens the hero and journal controls expand into scrollable dialogs.

## Saves and backups

- Five slots share an IndexedDB archive with settings and per-class statistics. The first visit reads same-origin Living Heroes localStorage data without deleting it. A class-specific save wins over the older single slot. The original edition does not read later progress back.
- On the title screen, use **Settings → Export JSON** before changing devices, origins, browser profiles or file paths. Import accepts a single v1 run or a complete v2 backup up to 8 MiB. Confirming a full import replaces all slots, records and preferences. A single run replaces only its class.
- A different GitHub Pages host, browser or local file cannot read the old origin. If only the original edition is available, copy the JSON value of `dnd-crypt-save-v1-<class>` from that origin's browser storage into a local JSON file. Import each class separately. Keep the originals.
- Use one tab per game. If another tab saves first, the stale tab stops writing. Export any changes before reloading. A storage warning means the current session may be temporary. Export before leaving. For unreadable data, the warning also offers the original values for recovery.

## Verification and release

```sh
npm run typecheck
npm run lint
npm test
npx playwright install --with-deps chromium firefox webkit
npm run build
npm run test:e2e
```

See [test results and screenshots](docs/testing.md), [architecture](docs/architecture.md), [source parity](docs/legacy-parity.md) and [implementation status](docs/implementation-status.md).

GitHub Actions verifies pull requests targeting `feature/living-heroes-vctr`. Download the **living-heroes** artifact from the workflow run. Pages is optional. Only after review and permission to redistribute, configure Settings → Pages → GitHub Actions, protect the github-pages environment and make the workflow available on the default branch for manual dispatch. Select the reviewed `feature/living-heroes-vctr` branch in the Living Heroes workflow and opt into deployment. Only that ref in `v7ktory/Crypt-of-the-abyss` can deploy, after all checks pass. No automatic publication on push.

## Dependencies and assets

The procedural art, game data, translated text and synthesized music come from the Living Heroes branch. The gate illustration is local SVG. No third-party game artwork or recorded music is included. React, PixiJS, Three.js, Zustand, Tailwind CSS, Vite and Zod use MIT terms. Dexie and TypeScript use Apache-2.0. GSAP uses its [Standard License](https://gsap.com/standard-license/). See the lockfile and installed package notices for exact versions and terms. Dependency licenses grant no rights to the game itself.

## Права / Rights

© 2026 671Games. Все права защищены. Копирование, переиздание и распространение без разрешения автора не допускаются.

© 2026 671Games. All rights reserved. Copying, republication or distribution without the author's permission is not allowed.
