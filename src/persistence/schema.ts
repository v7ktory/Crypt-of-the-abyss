import { z } from 'zod'
import { ARMORS, ENEMIES, ODDMENTS, POTIONS, SCROLLS, SHIELDS, TALISMANS, WEAPONS } from '../engine/data'
import type { GameState } from '../engine/types'

export const classes = z.enum(['fighter', 'paladin', 'rogue', 'bard', 'sorcerer'])
const int = z.int().min(-2147483648).max(2147483647)
const key = z.string().regex(/^[\w-]{1,60}$/)
const gear = z.looseObject({
  kind: key,
  id: key,
  plus: int,
  rarity: key.nullish(),
  props: z.array(key).nullish(),
})
const catalog: Record<string, object> = {
  weapon: WEAPONS,
  armor: ARMORS,
  shield: SHIELDS,
  potion: POTIONS,
  scroll: SCROLLS,
  cloak: ODDMENTS,
  ring: ODDMENTS,
  talisman: TALISMANS,
  key: { silverkey: 1 },
}
const known = (it: z.infer<typeof gear>) =>
  Object.hasOwn(catalog, it.kind) && Object.hasOwn(catalog[it.kind], it.id)
const item = gear.extend({ uid: int.positive() }).refine(known)
const offer = gear.extend({ price: int }).refine(known)
const foe = z.looseObject({
  id: key.refine((k) => Object.hasOwn(ENEMIES, k)),
  name: z.string(),
  uid: int.positive(),
  hp: int,
  maxHp: int.positive(),
  ac: int,
  alive: z.boolean(),
  init: int,
  atkAdd: int,
  dmgAdd: int,
  mini: z.boolean(),
  boss: z.boolean(),
  disadNext: int,
  advOn: int,
  ocBonus: int,
  songUsed: z.boolean(),
  furyCd: z.int().min(0).max(2).optional(),
  breathCd: int,
  gazeCd: int,
  regenHit: z.boolean(),
  curse: z.object({ atk: int, dmg: int }).optional(),
  spell: z
    .looseObject({ dice: z.string().regex(/^([1-9]\d?)d6$/), dc: int, name: z.string(), t: key, save: key })
    .optional(),
})
const foes = z.array(foe).max(16)
const turn = z.object({ who: z.union([int, z.literal('hero')]), init: int })
const safeText = z.string().max(8000)
const stats = z.object({ str: int, dex: int, con: int, int, wis: int, cha: int })
const uid = int.nullable()
const schema = z
  .looseObject({
    hdSpent: int,
    lolLeft: int,
    biLeft: int,
    biMax: int,
    sorcPts: int,
    sorcPtsMax: int,
    curseDmg: int,
    vaultChests: int,
    kills: int,
    goldEarned: int,
    dmgDealt: int,
    asiLeft: int,
    ericStolen: int,
    recoverLeft: int,
    lastRestRoom: int,
    searchedRooms: z.record(z.string().regex(/^[1-9]\d*$/), z.enum(['open', 'salvage'])).optional(),
    chestOpened: z.boolean(),
    fountainUsed: z.boolean(),
    roomCleared: z.boolean(),
    roomCursed: z.boolean(),
    dragonSlain: z.boolean(),
    won: z.boolean(),
    goldCloak: z.boolean(),
    pendingFeat: z.boolean(),
    bonusUsed: z.boolean(),
    extraAction: z.boolean(),
    sneakUsed: z.boolean(),
    smitedThisTurn: z.boolean(),
    flameBlade: z.boolean().optional(),
    cast2Offered: z.boolean(),
    cast2Spent: z.boolean(),
    cast2On: z.boolean(),
    ericDone: z.boolean(),
    adaptAC: int.optional(),
    vaultLeft: int.optional(),
    target: uid,
    ericRoom: uid,
    ver: z.literal(1),
    cls: classes,
    gender: z.enum(['m', 'f']).optional(),
    name: safeText.max(24),
    seed: int,
    uidSeq: int,
    level: int.min(1).max(99),
    xp: int,
    hp: int,
    maxHp: int.positive(),
    gold: int,
    stats,
    phase: z.enum(['combat', 'explore']),
    room: int.nonnegative(),
    floor: int.positive(),
    deepestFloor: int.positive().max(100000),
    roomType: key.nullable(),
    enemies: foes,
    turnQueue: z.array(turn).max(17),
    turnIdx: int,
    round: int,
    inv: z.array(item).max(10000),
    eq: z.looseObject({ weapon: uid, armor: uid, shield: uid, cloak: uid, ring: uid }),
    merchant: z.looseObject({ stock: z.array(offer) }).nullable(),
    held: offer.nullish(),
    soldBack: z.array(z.object({ item, price: int })).optional(),
    log: z.array(z.looseObject({ text: safeText.optional(), c: key })).max(220),
    feats: z.array(key),
    slotsUsed: z.array(int),
    uses: z.looseObject({
      flameblade: int.optional(),
      secondwind: z.boolean(),
      actionsurge: z.boolean(),
      quicken: z.boolean(),
    }),
    fx: z.looseObject({
      bless: int,
      favor: int,
      acSof: int,
      invis: int,
      fireShield: int,
      shieldBuff: int,
      images: int,
      advNext: z.boolean(),
      hidden: z.boolean(),
      paralysis: int,
      charm: int,
      poison: int,
      curse: int,
      biHeld: key.nullable(),
      concSpell: key.nullable(),
      concLeft: int,
      ccLock: z.boolean(),
      cwUsed: z.boolean(),
      ucUsed: z.boolean(),
      reactor: key.nullable(),
      quickenReady: z.boolean(),
      luckUsed: z.boolean(),
    }),
    curseHist: z.array(int),
    curse: z.looseObject({ streak: int, pending: z.boolean() }),
    fleeStash: z.looseObject({ room: int, enemies: foes }).nullish(),
    section: z.looseObject({ idx: int, len: int, active: z.boolean() }).nullish(),
  })
  .refine(
    (s) =>
      s.phase !== 'combat' ||
      (s.enemies.some((e) => e.alive) &&
        s.turnQueue.some((t) => t.who === 'hero') &&
        !!s.turnQueue[s.turnIdx]),
  )
  .refine((s) =>
    Object.entries(s.eq).every(
      ([slot, id]) => id == null || s.inv.some((i) => i.kind === slot && i.uid === id),
    ),
  )
// Only free text rendered by React can contain markup characters. Reject prototype
// keys, nested payloads, and strings that could become attributes in v1 templates.
export function checkTree(value: unknown, depth = 0, field = '') {
  if (depth > 20) throw Error('depth')
  if (
    typeof value === 'string' &&
    !['name', 'text', 'bestHero', 'lastHero'].includes(field) &&
    /[<>"]/.test(value)
  )
    throw Error('markup')
  if (value && typeof value === 'object')
    for (const [k, v] of Object.entries(value)) {
      if (['__proto__', 'constructor', 'prototype'].includes(k)) throw Error('key')
      checkTree(v, depth + 1, k)
    }
}
export function parseRun(value: unknown): GameState {
  checkTree(value)
  const run = schema.parse(value)
  // All the non-player names are generated from the game's tables.
  if (new Set(run.inv.map((it) => it.uid)).size !== run.inv.length) throw Error('duplicate item')
  if (
    [...run.enemies, ...(run.fleeStash?.enemies ?? [])].some((e) =>
      /[<>]/.test(e.name + (e.spell?.name ?? '')),
    )
  )
    throw Error('enemy')
  return { ...(value as GameState), gender: run.gender ?? 'm' }
}
export const preferences = z.object({
  // Keep the v2 backup shape, including when importing an older language setting.
  lang: z.literal('ru').catch('ru'),
  speed: z.union([z.literal(1), z.literal(2.2), z.literal(0)]),
  motion: z.enum(['system', 'on', 'off']),
  quality: z.enum(['high', 'low']),
  master: z.number().min(0).max(1),
  music: z.boolean(),
  sound: z.boolean(),
  logHeight: int.nonnegative(),
})
export type Preferences = z.infer<typeof preferences>
export const defaults: Preferences = {
  lang: 'ru',
  speed: 1,
  motion: 'system',
  quality: 'high',
  master: 0.8,
  music: true,
  sound: true,
  logHeight: 0,
}
const record = z.partialRecord(
  classes,
  z
    .object({
      bestHero: safeText.optional(),
      lastHero: safeText.optional(),
    })
    .catchall(int),
)
export const archive = z
  .object({
    version: z.literal(2),
    settings: preferences,
    records: record,
    slots: z.partialRecord(classes, z.unknown().transform(parseRun)),
  })
  .refine((data) => Object.entries(data.slots).every(([key, v]) => v?.cls === key))
export type Archive = z.infer<typeof archive>
export const maxBytes = 8 * 1024 * 1024
export function decode(json: string, current: Archive): Archive {
  if (new TextEncoder().encode(json).length > maxBytes) throw Error('size')
  const value = JSON.parse(json)
  checkTree(value)
  if (value?.ver === 1) {
    const run = parseRun(value)
    return { ...current, slots: { ...current.slots, [run.cls]: run } }
  }
  return archive.parse(value)
}
