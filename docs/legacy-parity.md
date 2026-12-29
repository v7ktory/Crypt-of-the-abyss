# Living Heroes parity ledger

Source of record is [v7ktory/Crypt-of-the-abyss at b23cf0b8a5bc2c1afe245c3f24f6f8a99de53fda](https://github.com/v7ktory/Crypt-of-the-abyss/tree/b23cf0b8a5bc2c1afe245c3f24f6f8a99de53fda), the tip of `feature/living-heroes-vctr` at checkout. The original had a single HTML entry, four stylesheets and 15 classic scripts. All 15 passed Node syntax checks. No package manifest or automated suite was present. A Chromium run covered the original title, creation, preview, tavern and game. The parent revision remains playable from Git.

## Source map

| Original | Implementation | Evidence and scope |
| --- | --- | --- |
| js/data.js | src/engine/data.ts | Converted source tables. Counts and identifiers below |
| js/engine.js | src/engine/{rules,dice,creation,character,items,combat,actions,enemyTurn,dungeon,exploration,merchant}.ts | Deterministic snapshots, direct rules tests, high-floor and trade round trips |
| index.html, js/ui.js | src/app/App.tsx, src/ui, src/engine/dispatch.ts | New React screen tree, title and creation, inventory, settings, log and sheet. Existing presenters still manage battle, encounter and several dialog bodies |
| js/ui.js storage, js/i18n.js | src/persistence, src/i18n/i18n.js | Migration, corruption, contention, language reload, JSON transport |
| js/heroes.js, js/hero-motion.js | src/renderer/heroes.js, hero-motion.ts | Ten previews, all weapon combinations generated, real attacks by all five classes |
| js/enemies.js, js/materials.js, js/sprites.js | src/renderer files of the same names, atlas.ts | Unique sprite and pivot checks. Same procedural paths, palettes and materials |
| js/tavern.js, js/townsfolk.js | src/renderer/tavern.js, townsfolk.js | Bran's toast and mug angle, merchant scale and shop in the dungeon and tavern |
| js/presentation.js, js/fx.js, js/ui.js | src/renderer/{stage,atlas,playback}.ts, presentation.js, fx.js, src/ui/presenters.js | Sampled movement, spell, ranged, skip, resize and reduced motion |
| js/music.js, js/sound.js | src/audio | Original synthesis, shared context, persisted mix. No perceptual audio comparison |
| css/{style,heroes,anim,tavern}.css | src/styles plus web.css | Responsive overrides, mobile sheets and desktop grid. Combat bounds checked in Chromium |

## Content inventory

- Fighter, paladin, rogue, bard and sorcerer have two appearance variants each. Strength, dexterity, constitution, intelligence, wisdom and charisma use a 27-point budget with initial scores 8–15. Level cap 99. The ten feat IDs are master_armor, alert, tough, weapon_master, elemental_tough, mage_slayer, keen_caster, armor_light, armor_medium and armor_heavy.
- The 17 spell entries are firebolt, viciousmockery, healingword, curewounds, dissonantwhispers, bless, shieldoffaith, divinefavor, shield, burninghands, shatter, mirrorimage, mistystep, abysschains, invisibility, flameshield and fireball. The four Abyss spell templates are separate.
- Weapons (11) are dagger, rapier, battleaxe, longsword, warhammer, greataxe, shortbow, longbow, staff, scepter and abyss_scepter. Armor (5) covers leather, studded, scale, chainmail and plate. Other tables contain shield, cloak, ringprot, immortal, three healing potions and three scrolls. Silver keys come from sections. Loot preserves level-based enchantment limits, rarity rolls, ten weapon and five gear properties, potion limits, merchant hold and buyback.
- The 38 enemy definitions reference 36 distinct drawings. The roster includes rat, kobold, bandit, skeleton, zombie, goblin, orc, hobgoblin, ghoul, harpy, anaconda, specter, erinni, ghast, mummy, basilisk, troll, fire_elemental, ogre, werewolf, young_white_dragon, ancient_white_dragon, fire_giant, eric_pinsow, vrock, hezrou, cornugon, glabrezu, nalfeshnee, ice_devil, marilith, death_knight, pit_fiend, padalshchik, sirena, ashworm, rustedbaron and erarkh. Class substitutions, boss names, cursed rooms, shadows, elemental traits, phase changes and the secret encounter use the original tables.
- Each floor has ten rooms. The ninth is the guardian. The tenth is a sanctuary except the floor 15 vault. For the first eight, roomDef first checks the 7% three-door chance, then a 20% special-room draw with chest, merchant and fountain thresholds. Curse, secret, slot and return-from-flight handling in enterRoom can override this. Side sections have 3–5 rooms, a miniboss and key route. Floor 16 starts the golden cloak and endless bands through floors 22, 29 and beyond. The rest tavern is available outside battle and sections every tenth floor starting at 20.
- Victory requires both the dragon and all three vault chests. Returning to the city and continuing are distinct choices. The source includes statistics, rules, enemy information and a combat journal. No separate trial, campaign selection, subclass, quest, achievement, relic or chronicle system was present.

## Rule boundaries

The typed command table in [dispatch.ts](../src/engine/dispatch.ts) covers attacks, abilities, spells, end turn, enemy AI, potions, scrolls, escape, exploration, sections, bets, chests, fountains, town, floor selection, merchant trades, equipment, rest, feats, ability increases and second-cast preference. [types.ts](../src/engine/types.ts) lists every event tag. Attack and health payloads carry the rolled dice and intermediate values where available. Less frequent narrative and room payloads retain extensible fields.

The original generator advances a signed 32-bit seed by 0x6D2B79F5 and applies the same Mulberry32 operations. UI seeds a new run once. Initiative, enemy AI, combat and rewards consume that stream. Portraits, previews, music, scenery, effect particles and read-only odds do not. In particular a weapon roll consumes both d20 draws even without advantage. The second die is displayed only when applicable.

[The replay driver](../tests/fixtures/trace.js) was run against the original data and engine in a Node VM before migration. [The fixture](../tests/fixtures/legacy.json) records the seed, ordered event tags and SHA-256 of the entire serialized save concatenated with JSON events at each transition. The comparator removes additive presentation metadata only. Each of five classes and two appearances starts after rooms 0, 8, 58, 148, 348 and 988. Advanced probes set level and HP explicitly. They are bounded checks of rule parity, not a balance study. Death has a trace but no resumable slot.

The original extra-damage preview could display a second number for one HP change. An image could also deflect a natural 20 while the display said critical. Dispatch drops the duplicate preview and labels deflected attacks as misses. Both have dedicated assertions. Neither changes HP, rewards, the seed or the underlying rule outcome. No balance adjustments were intended.
