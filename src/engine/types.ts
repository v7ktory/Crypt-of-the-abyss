import type { MonsterDefinition } from '../content/enemies'
import type { HeroClass } from '../content/classes'

export type { HeroClass }
export type { SpellDefinition as Spell } from '../content/spells'
export type Monster = MonsterDefinition
export type Gear = { kind: string; id: string; plus: number; rarity?: string | null; props?: string[] | null }
export type Item = Gear & { uid: number }
export type Offer = Gear & { price: number; held?: boolean; offered?: boolean }
export type Turn = { who: 'hero' | number; init: number }
export type Options = {
  target?: number | null
  smite?: boolean
  crit?: boolean
  saved?: boolean
  note?: string
  amount?: number
  attack?: boolean
  fromWeapon?: boolean
  overchannel?: number
}
export type Bet =
  { kind: 'gold'; amt: number } | { kind: 'item'; slot: string; uid: number; item: Item; amt?: never }
export interface GameState {
  ver: number
  seed: number
  uidSeq: number
  phase: 'combat' | 'explore' | 'dead'
  name: string
  cls: HeroClass
  gender: 'm' | 'f'
  level: number
  xp: number
  stats: Record<string, number>
  hp: number
  maxHp: number
  slotsUsed: Array<number>
  hdSpent: number
  lolLeft: number
  biLeft: number
  biMax: number
  sorcPts: number
  sorcPtsMax: number
  gold: number
  inv: Item[]
  eq: Record<string, number | null>
  uses: { secondwind: boolean; actionsurge: boolean; flameblade: number; quicken: boolean }
  fx: {
    bless: number
    favor: number
    acSof: number
    invis: number
    fireShield: number
    shieldBuff: number
    images: number
    advNext: boolean
    hidden: boolean
    paralysis: number
    charm: number
    poison: number
    curse: number
    biHeld: string | null
    concSpell: string | null
    concLeft: number
    ccLock: boolean
    cwUsed: boolean
    ucUsed: boolean
    reactor: string | null
    quickenReady: boolean
    luckUsed: boolean
  }
  floor: number
  room: number
  roomType: string | null
  enemies: Enemy[]
  turnQueue: Turn[]
  turnIdx: number
  round: number
  target: number | null
  merchant: { stock: Offer[] } | null
  held: Offer | null
  soldBack: { item: Item; price: number }[]
  chestOpened: boolean
  fountainUsed: boolean
  roomCleared: boolean
  roomCursed: boolean
  curseDmg: number
  curseHist: Array<number>
  curse: { streak: number; pending: boolean }
  section: {
    active: boolean
    len: number
    idx: number
    keyTaken: boolean
    slotIdx?: number
    slotBet?: number
  } | null
  vaultChests: number
  dragonSlain: boolean
  won: boolean
  deepestFloor: number
  goldCloak: boolean
  kills: number
  goldEarned: number
  dmgDealt: number
  asiLeft: number
  pendingFeat: boolean
  feats: string[]
  bonusUsed: boolean
  extraAction: boolean
  sneakUsed: boolean
  smitedThisTurn: boolean
  flameBlade: boolean
  cast2Offered: boolean
  cast2Spent: boolean
  cast2On: boolean
  ericRoom: number | null
  ericDone: boolean
  ericStolen: number
  log: Array<{ text: string; c: string }>
  recoverLeft: number
  lastRestRoom: number
  fleeStash: { room: number; enemies: Enemy[] } | null
  adaptAC?: number
  vaultLeft?: number
  deathCause?: string
}
export type NewHero = Pick<GameState, 'cls' | 'stats' | 'gender' | 'name' | 'seed'>
export type Enemy = {
  uid: number
  id: string
  name: string
  maxHp: number
  hp: number
  ac: number
  init: number
  alive: boolean
  boss: boolean
  mini: boolean
  disadNext: number
  advOn: number
  songUsed: boolean
  breathCd: number
  gazeCd: number
  regenHit: boolean
  dmgAdd: number
  atkAdd: number
  ocBonus: number
} & {
  xp?: number
  caster?: number
  spell?: { name: string; t: string; save: string; dc: number; dice: string }
  shadow?: number
  curse?: { atk: number; dmg: number }
  luckyUsed?: boolean
  paralyzed?: number
}

export type Attack = {
  roll: number
  bonus: number
  total: number
  ac: number
  res: 'crit' | 'miss' | 'hit'
  dice?: number[]
  ranged?: boolean
}
export type GameEvent =
  | (Attack & {
      t: 'atk'
      target: number
      who: string
      parts?: string[]
      spell?: string
      sid?: string
      first?: boolean
      weapon?: string
    })
  | (Attack & { t: 'eatk'; uid: number; name: string; attack: string; cw: number; deflected?: boolean })
  | {
      t: 'dmg' | 'heal'
      target: 'hero' | number
      amt: number
      dtype?: string
      hp?: number
      before?: number
      preview?: boolean
      crit?: boolean
      saved?: boolean
      note?: string
    }
  | { t: 'loot'; item: Item; from: string }
  | { t: 'gold'; amt: number; note?: string }
  | { t: 'levelup'; level: number; gains: string[] }
  | { t: 'err'; msg: string }
  | {
      t:
        | 'cast2'
        | 'boss9slain'
        | 'back'
        | 'bossTaunt'
        | 'bossVoice'
        | 'bought'
        | 'castOffer'
        | 'combatStart'
        | 'dead'
        | 'die'
        | 'doorLocked'
        | 'doorPass'
        | 'enemyAct'
        | 'equip'
        | 'esave'
        | 'extraTurn'
        | 'featOverflow'
        | 'fled'
        | 'fleeRoll'
        | 'fxnote'
        | 'held'
        | 'jump'
        | 'longrest'
        | 'merchantTalk'
        | 'overchannel'
        | 'react'
        | 'reels'
        | 'revive'
        | 'room'
        | 'round'
        | 'santa'
        | 'save'
        | 'sectionEnter'
        | 'sectionExit'
        | 'sectionRoom'
        | 'skip'
        | 'slot'
        | 'smite'
        | 'sold'
        | 'spellDmg'
        | 'status'
        | 'tavern'
        | 'tavernInvite'
        | 'toCity'
        | 'turn'
        | 'victory'
        | 'victoryModal'
        | 'xp'
      [key: string]: unknown
    }
