# Architecture

[Карта проекта и игровых команд](../ARCHITECTURE.md)

## Run lifecycle

The Vite entry loads the local styles, opens the vault, applies the saved mix and session preferences, then imports the React screen tree. The game has no server-side runtime or URL router. The normal build splits rules, art, renderer and application code. Portable mode inlines the bundle.

1. The Zustand session contains screen, playback, preferences, warnings, class slots and read models for the journal and hero. The creation draft is independent. A memoized figure is keyed by class and appearance so changing an ability does not restart idle motion.
2. Creation seeds a new GameState only after confirmation. A resumed slot is cloned and normalized for legacy equipment and blade charges. The presenter retains the one active mutable run and invokes typed commands. This preserves the source's in-place operations, actor IDs and draw order.
3. The domain in `src/engine` imports no browser, persistence, audio or rendering APIs. Command tuples are derived from rule signatures. The dispatcher returns the updated state and ordered events. A command determines results once, including dice and damage. An attack preview uses only the model and motion code.
4. Playback locks input while resolving the batch. The enemy pump advances initiative until control returns, combat ends or the defensive iteration limit is hit. Playback owns no game RNG. The journal and sheet take snapshots at rest. The vault copies run state for queued writes at action boundaries.
5. The game menu can return to the title. Death writes records and removes that class from the current archive. The city route and victory modal use source progression flags.

## Desktop coordinates

`src/app/desktop.ts` uses 1920×1080 as a reference for uniform scaling. It divides the browser dimensions by that scale to obtain the logical workspace size. The origin stays at the upper left. The two side columns keep their logical widths and the arena fills the remaining space. Only a viewport resize changes this layout. Use `gameRect` for element positions and `gameMatrix` for SVG joint transforms when placing effects, tooltips, shadows and Pixi sprites. The chest and fountain directors already convert both endpoints using a shared measured unit. Native settings use the browser dialog layer.

All displayed game text is Russian. The v2 archive still writes `lang: "ru"` for compatibility. Reading another value normalizes this field and leaves the rest of the archive intact. While a save is pending the root carries `data-saving` and the browser can warn about closing the tab.

## Combat controls and motion

The arena fills the only grid cell in `#stage-col`. The hero panel owns the room actions and the journal owns initiative, the selected target and expedition totals. The two side panels remain in their own columns. Skip is positioned inside the arena. Appearing and disappearing controls have no effect on the space available to the renderers.

CSS sizes the PixiJS and Three.js canvases to the scene. The renderers update their backing buffers when the logical scene bounds or rendering quality change. A new light color or curse can redraw the crypt without allocating a new buffer. The hero panel contains `Commands`, which keeps the same native buttons in the left column and switches between combat and exploration. The main attack slot doubles as End Turn during a second cast offer. A reserved status line keeps new effects from displacing the buttons.

`HeroActions` renders quick buttons using the same availability checks as the full menus in `combatOptions.ts`. Callbacks delegate to the presenter so actions follow the usual targeting, dispatch, playback and save path. These controls live only in session state.

`travel.ts` measures distance in actor heights and plans one to three strides. The stage samples joint tracks by distance travelled in both directions. The same eased position drives the actor and its projected shadow. Limiting the amount of time consumed by one frame prevents a delayed paint from skipping the approach. Weapon contact is still timed from the start of the swing.

## UI ownership

React owns the screens, creation controls, settings, slot rows, inventory, journal and HUD structure. Tailwind supplies utilities. The original styles retain the artwork and theme. The scene, action, dialog and journal scroll areas are independent. Native dialogs and the legacy modal focus handler handle keyboard navigation separately.

The source-specific JS presenter still binds actions and populates parts of the HUD, shop, encounter, progression and modal bodies. Original JS art builders and Web Audio routines remain imported ES modules. TypeScript strict checks apply to TS/TSX, with JavaScript imports allowed. Keep React children out of imperatively replaced subtrees. Generated SVG comes from project templates. Names and journal lines use React text or textContent. Imported model and equipment IDs are validated against the game tables.

## Dungeon rendering

High quality loads Three.js on demand when the game scene becomes visible. The 3D room and PixiJS use separate transparent and opaque layers. Three.js draws the opaque room on resize or theme changes. The fixed light positions let the renderer reuse its shadow maps until the floor geometry changes. Each floor has its own lighting and reliefs. Wall niches share the same procedural canvas in WebGL and in the lightweight scene. Geometry batches share materials. A local generator varies stone textures and rubble without consuming the expedition seed. Depth-tested slices sample light passing through the iron gate.

The SVG and PixiJS actors remain articulated illustrations. Floor shadows reference the SVG model groups and follow the same horizontal travel offset during a PixiJS attack. Projected silhouettes are clipped inside the room to keep the controls and viewport bounds unchanged. Graphics settings, resizing and context recovery are handled by the stage. Low quality, unavailable WebGL 2 and a lost room context leave the original illustrated scene visible.

## Animation and sound

- The stage requests PixiJS WebGL. It can use the Pixi canvas renderer or live SVG. A ResizeObserver coalesces updates. Resolution is capped by quality, device pixel ratio and the longest edge. A lost context stops motion, reveals the vectors and reports SVG in settings. Restoration resizes the stage without loading the save again.
- Each actor keeps a foot anchor, a locomotion container and a pose container. Static runs of SVG paint are split at articulated joints into frames of a single actor atlas. The pose follows the original SVG joint matrices, including inherited rotations and weapon grips. The atlas is retained for the lifetime of that actor. Removing the source element frees its Pixi resources. CSS animates particles behind the models. The Pixi ticker runs at up to 60 ticks per second while a projected actor moves and stops on return or cancellation.
- The original live vectors remain authoritative for idle motion, preview, reactions, death, props, town and casting. Once ready, the atlas takes over during melee travel and swing. The same GSAP motion coordinates drive a CSS translate fallback when graphics are low or the atlas is unavailable. Critical hits and fireballs play local effects. The camera stays fixed. The director uses the actual roll, discarded dice and result. Presentation HP can lag final engine HP while events are being shown.
- A single Playback object rejects overlapping batches. Waits have fixed deadlines. Each step forward on the GSAP ticker refreshes the motion timeout so slow frames can still complete the stride. An interrupted ticker still lands on its endpoint unless cancellation advanced the generation. Skip drains the remainder of the turn, including AI. Changes to stage dimensions, visibility, motion or quality cancel active movement. Duplicate size notifications leave movement intact. Local CSS and Web Animations effects keep their own short lifetimes. They never determine rules or rewards.
- The mixer shares a single AudioContext and master gain across music and effects. Unlock happens on interaction. Visibility changes suspend and resume the mix. The source music has a separate procedural stream.
- In development append `?debug` to see renderer, dimensions, DPR, motion, speed, event and storage warning. Use the browser console for exceptions. There is no telemetry.

## Storage protocol

Dexie opens the `living-heroes` database, schema 1, table `saves`. A row holds an ID, monotonic revision and a v2 envelope with settings, records and v1 runs. On a new database the same transaction reads legacy storage and creates the current row. This row is the migration marker. Failed creation can retry. No legacy key is deleted.

| Source | Destination |
| --- | --- |
| dnd-crypt-save-v1-{fighter,paladin,rogue,bard,sorcerer} | Per-class run, including signed seed, gender, equipment, resources, room and initiative |
| dnd-crypt-save-v1 | Fallback only for a class without a valid regular slot |
| dnd-crypt-records-v1 | Per-class records, independent of death |
| dnd-music, dnd-muted, dnd-log-h | Music enabled, sound enabled, legacy journal height preserved for archive compatibility |
| No persisted Living Heroes motion key | System motion preference, normal speed, high quality and master gain 0.8 by default |

Each write snapshots its data, checks the current revision, copies the prior row to previous and replaces current in a transaction. The previous row is a rolling technical backup, not another slot. A stale writer switches to memory and warns. Export before closing that tab. Import validates the size, tree shape, catalog IDs, run schema, class ownership and preferences before confirmation. A warning exposes original values where available. JSON files are plaintext. No cloud synchronization is performed.

## Enemy art and actions

The game keeps 36 sprite keys for save compatibility. `src/renderer/enemies.js` dispatches to the TypeScript drawing routines in `bestiary/` and caches 38 plates. The encounter ID selects a distinct duelist and elder dragon. Every plate faces left on a 300-unit grid, anchored at (150, 286). Draw joints around explicit pivots and keep fixed placement on a separate group so the animation can replace a joint transform safely.

`enemy-motion.ts` indexes gestures in the same order as the attacks in the monster definition. The presenter resolves the engine event against that list before rendering. Add a gesture for each new attack slot. The 260 ms projectile release and 430 ms impact share the director's tempo. The siren stays in place to launch shards, while the rules retain her original attack classification. Ranged gear stays on the live SVG and is excluded from melee atlases. Breath, gaze and voice effects follow the moving head using its screen matrix. The stage removes effects on interruption.

Run `npm run test:e2e -- bestiary.spec.ts` after building to exercise all attack slots, active specials, speed settings and an actual dragon encounter. The animation sample in the README shows the joint tracks at about half speed, isolated from travel and hit effects.
