import type { GameState, NewHero } from './types'
import { ROOMS_PER_FLOOR, CLASSES, POTIONS } from './data'
import { ri } from './dice'
import { HERO_GRIT, RECOVER_CFG, heroMod, lg } from './character'
import { newItem } from './items'

// ─── создание игры ───
export function newGame(opts: NewHero): GameState {
  const cls = CLASSES[opts.cls] ? opts.cls : 'fighter'
  const state: GameState = {
    ver: 1,
    seed: opts.seed | 0,
    uidSeq: 0,
    phase: 'explore',
    name: String(opts.name || 'Герой').slice(0, 24),
    cls,
    gender: opts.gender === 'f' ? 'f' : 'm',
    level: 1,
    xp: 0,
    stats: Object.assign({}, opts.stats),
    hp: 0,
    maxHp: 0,
    slotsUsed: [0, 0, 0],
    hdSpent: 0,
    lolLeft: 0,
    biLeft: 0,
    biMax: 0,
    sorcPts: 0,
    sorcPtsMax: 0,
    gold: 0,
    inv: [],
    eq: { weapon: null, armor: null, shield: null, cloak: null, ring: null },
    uses: { secondwind: true, actionsurge: true, flameblade: 2, quicken: true }, // flameblade — ЧИСЛО зарядов (v=20261215ab: 2 за привал)
    fx: {
      bless: 0,
      favor: 0,
      acSof: 0,
      invis: 0,
      fireShield: 0,
      shieldBuff: 0,
      images: 0,
      advNext: false,
      hidden: false,
      paralysis: 0,
      charm: 0,
      poison: 0,
      curse: 0,
      biHeld: null,
      concSpell: null,
      concLeft: 0,
      ccLock: false,
      cwUsed: false,
      ucUsed: false,
      reactor: null,
      quickenReady: false,
      luckUsed: false,
    },
    floor: 1,
    room: 0,
    roomType: null,
    enemies: [],
    turnQueue: [],
    turnIdx: 0,
    round: 0,
    target: null,
    merchant: null,
    held: null, // v=20261216j — вещь, придержанная торговцем («придержи вещь»); слот один
    soldBack: [],
    chestOpened: false,
    fountainUsed: false,
    roomCleared: false,
    roomCursed: false,
    curseDmg: 0,
    curseHist: [],
    curse: { streak: 0, pending: false },
    section: null,
    vaultChests: 0,
    dragonSlain: false,
    won: false, // победа: дракон убит И все 3 сундука (2026-12-13)
    deepestFloor: 1, // самый глубокий этаж (пикер этажей таверны)
    goldCloak: false, // золотой плащ: этаж ≥16 (визуал, не предмет; v=20261214c: сдвинут с 11-го)
    kills: 0,
    goldEarned: 0,
    dmgDealt: 0,
    asiLeft: 0,
    pendingFeat: false,
    feats: [],
    bonusUsed: false,
    extraAction: false,
    sneakUsed: false,
    smitedThisTurn: false,
    flameBlade: false, // «Пламенный клинок» (v=20261215ab): оружие пылает до конца боя (гаснет в beginCombat/endCombatVictory/fleeSuccess)
    cast2Offered: false,
    cast2Spent: false,
    cast2On: true,
    ericRoom: null,
    ericDone: false,
    ericStolen: 0, // секретный босс Эрик Пенисов
    log: [],
    recoverLeft: 0,
    lastRestRoom: -99,
    fleeStash: null,
  }
  // стартовое снаряжение
  const start = CLASSES[cls].start
  const w = newItem(state, 'weapon', start.weapon, 0)
  state.inv.push(w)
  state.eq.weapon = w.uid
  if (start.armor) {
    const a = newItem(state, 'armor', start.armor, 0)
    state.inv.push(a)
    state.eq.armor = a.uid
  }
  if (start.shield) {
    const s = newItem(state, 'shield', start.shield, 0)
    state.inv.push(s)
    state.eq.shield = s.uid
  }
  ;(start.extra || []).forEach((id) =>
    state.inv.push(newItem(state, POTIONS[id] ? 'potion' : 'weapon', id, 0)),
  )
  state.gold = start.gold
  // производные
  state.maxHp = CLASSES[cls].hd + heroMod(state, 'con') + HERO_GRIT
  state.hp = state.maxHp
  state.biMax = Math.max(1, heroMod(state, 'cha'))
  state.biLeft = state.biMax
  if (cls === 'paladin') state.lolLeft = 5 * state.level
  state.recoverLeft = RECOVER_CFG[cls].uses // «Медитация» (v-p: только маги 2/привал)
  state.lastRestRoom = -99 // таймер привала: первый доступен сразу
  const ericPool = []
  for (let f = 16; f <= 34; f++) {
    for (let inF = 1; inF <= 8; inF++) ericPool.push((f - 1) * ROOMS_PER_FLOOR + inF)
  }
  state.ericRoom = ri(state, 1, 100) <= 1 ? ericPool[ri(state, 0, ericPool.length - 1)] : null

  state.fleeStash = null
  lg(state, state.name + ' — ' + CLASSES[cls].name + ', 1-й уровень. Спуск в подземелье начинается…', 'sys')
  return state
}
