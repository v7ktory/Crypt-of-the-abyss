import { CLASS_MONSTERS } from '../content/enemies'
import type { GameState, Monster, Enemy } from './types'
import {
  ROOMS_PER_FLOOR,
  ROOM_BOSS_IN_FLOOR,
  ROOM_SANCTUARY_IN_FLOOR,
  ROOM_SPECIAL_CHANCE,
  VAULT_FLOOR,
  MAGIC_ENEMIES_PCT,
  MAGIC_EARLY_PCT,
  ABYSS_SPELLS,
  CLASS_ENEMY_PCT,
  CLASS_ENEMIES,
  ENEMIES,
  ETYPES,
  FLOORS,
  abyssBandFor,
  ABYSS,
  BOSS_NAMES,
  THREE_DOORS,
  CURSE,
  SHADOW_MIN_FLOOR,
  SHADOW_EXCESS_MIN,
  SHADOW_PCT_PER,
  SHADOW_MAX_PCT,
  SHADOW_HP_K,
  SHADOW_DMG_ADD,
  SHADOW_ATK_ADD,
} from './data'
import { ri, rfloat } from './dice'
import { slotsLeft } from './character'

export const SOLO_HP_EARLY = 0.5,
  SOLO_DMG_EARLY = 0.42
export const SOLO_HP = 0.6,
  SOLO_DMG = 0.5,
  BOSS_HP = 0.7
// Боссы ВСЕГДА на старой паре 0.5/0.42: их карточки индивидуально настроены (бенчмарк
// дракона L20, тюнинг глубины забестиария) — аудит 2026-12-13 трогает только обычных врагов.
// Урон по этажам (v-g-3): этажи 4–15 — аудиторские 0.5 (отпор в зоне «герой-бог»;
// до v=20261214c граница была 10); с 16-го — старые 0.42: глубина возвращается к
// настроенному урону v-f (симуляции 2026-12-13: 0.5 вместе с atkAdd/dmgAdd добили
// чародеев и бардов — пит-файэнд 4/15 побед)
export function soloHpFor(state: Pick<GameState, 'floor'>, isBoss: boolean) {
  return isBoss ? SOLO_HP_EARLY : state.floor < 4 ? SOLO_HP_EARLY : SOLO_HP
}
export function soloDmgFor(state: GameState, isBoss: boolean) {
  return isBoss || state.floor < 4 || state.floor > 15
    ? SOLO_DMG_EARLY
    : state.floor >= 6 && state.floor <= 13
      ? 1.0
      : SOLO_DMG
}
export function soloDmg(amt: number, state: GameState, isBoss: boolean) {
  return Math.max(1, Math.round(amt * soloDmgFor(state, isBoss)))
}
// уровней свыше базового 5-го: каждый усиливает способности героя на +1 кубик
// ─── комнаты и этажи ───
export function floorOf(n: number) {
  return Math.ceil(n / ROOMS_PER_FLOOR)
}
export function floorData(floor: number) {
  if (floor <= FLOORS.length) return FLOORS[floor - 1]
  const band = abyssBandFor(floor)
  return {
    name: 'Бездный разлом ' + floor,
    tint: '#1a1214',
    accent: '#a05a8a',
    roster: band.roster,
    boss: null,
    n: ABYSS.n,
    desc: 'Бесконечная тьма.',
  }
}
export function bossForFloor(floor: number) {
  if (floor <= FLOORS.length) return FLOORS[floor - 1].boss
  const bosses = abyssBandFor(floor).bosses
  return bosses[(floor - FLOORS.length - 1) % bosses.length]
}
export function miniBossForFloor(floor: number) {
  const fd = floorData(floor)
  const bosses = floor <= FLOORS.length ? [fd.boss] : abyssBandFor(floor).bosses
  const pool = fd.roster.filter((id) => !bosses.includes(id) && !ENEMIES[id].boss)
  if (!pool.length) return fd.roster[0]
  return pool.slice().sort((a, b) => ENEMIES[b].xp - ENEMIES[a].xp)[0]
}
export function bossNameFor(state: GameState, base: Monster) {
  const sex = rfloat(state) < 0.5 ? 'm' : 'f'
  const firsts = BOSS_NAMES.first[sex]
  const kinds =
    BOSS_NAMES.epithets[base.nameKind as keyof typeof BOSS_NAMES.epithets] || BOSS_NAMES.epithets.giant
  const epl = kinds[ri(state, 0, kinds.length - 1)]
  return firsts[ri(state, 0, firsts.length - 1)] + ' ' + epl[sex === 'm' ? 0 : 1]
}
export const HUMP_F6_13 = [0, 0, 0, 0, 0, 0, 0.3, 0.65, 1, 1.3, 1.4, 1.05, 0.7, 0.35]
export function scaleFor(state: Pick<GameState, 'floor'>) {
  const f = state.floor
  if (f < 4) return { mult: 1, multBoss: 1, dmgAdd: 0, atkAdd: 0 }
  const dmgAdd = f <= 10 ? 2 * (f - 3) : f - 3 // аудит F4–10 ×2; с 11-го — старая кривая (урок v-b)
  const mult = f <= 10 ? 1 + 0.3 * (f - 3) : 3.1 + 0.08 * (f - 10)
  const hump = f >= 6 && f <= 13 ? HUMP_F6_13[f] : 0
  return {
    mult: mult + hump,
    multBoss: 1 + 0.15 * (f - 3),
    dmgAdd,
    atkAdd:
      f <= 10 ? (f <= 5 ? Math.min(f - 3, 2) : 3) : f <= 13 ? 4 : Math.min(14, 5 + Math.floor((f - 13) / 2)),
  }
}
// ─── Кровавое проклятие (2026-12-12) ───
// «Легко» = за последние windowRooms комнат потеряно < maxLostPct макс. хитов
// и сейчас hp > minHpPct макс. хитов. Первая запись истории служебная (до первой комнаты),
// поэтому требуем windowRooms+1 записей — с 4-й комнаты, как «прошёл 3 комнаты».
export function curseEasy(state: GameState) {
  const hist = state.curseHist || []
  if (hist.length < CURSE.windowRooms + 1) return false
  const lost = hist.slice(-CURSE.windowRooms).reduce((a, b) => a + b, 0)
  return lost < CURSE.maxLostPct * state.maxHp && state.hp > CURSE.minHpPct * state.maxHp
}
export function curseProtected(state: GameState) {
  if (state.cls !== 'bard' && state.cls !== 'sorcerer') return false
  return slotsLeft(state).reduce((a, b) => a + b, 0) <= 1
}
// вызывается при входе в комнату: боль за ушедшую комнату — в историю, обновление «давления»
export function curseOnEnter(state: GameState) {
  state.curseHist = (state.curseHist || []).concat([state.curseDmg || 0]).slice(-8)
  state.curseDmg = 0
  state.curse = state.curse || { streak: 0, pending: false }
  if (curseEasy(state) && !curseProtected(state)) state.curse.pending = true
  else {
    state.curse.pending = false
    state.curse.streak = 0
  }
  return state.curse.pending
}
export function curseDmgFor(state: GameState) {
  return CURSE.dmg + Math.min(8, Math.floor(Math.max(0, state.floor - 3) / 2))
}
// усиление врагов проклятой комнаты (+атака, +урон по глубине, +40% макс. хитов)
export function curseBuffEnemy(state: GameState, e: Enemy) {
  e.curse = { atk: CURSE.atk, dmg: curseDmgFor(state) }
  const extra = Math.max(1, Math.round(e.maxHp * CURSE.hpPct))
  e.maxHp += extra
  e.hp += extra
}

export function roomInFloor(n: number) {
  return ((n - 1) % ROOMS_PER_FLOOR) + 1
}
export function roomDef(state: GameState, n: number): { type: string; cursed?: boolean } {
  const inFloor = roomInFloor(n)
  if (inFloor === ROOM_BOSS_IN_FLOOR) return { type: 'boss' }
  if (inFloor === ROOM_SANCTUARY_IN_FLOOR) return { type: floorOf(n) === VAULT_FLOOR ? 'vault' : 'sanctuary' }
  if (inFloor <= 8 && rfloat(state) < THREE_DOORS.chance) return { type: 'three_doors' }
  if (rfloat(state) < ROOM_SPECIAL_CHANCE) {
    const r = rfloat(state)
    let type = r < 0.34 ? 'chest' : r < 0.67 ? 'merchant' : 'fountain'
    // Только первая комната похода. Не перебрасываем тип и не меняем шансы других встреч.
    if (n === 1 && (type === 'fountain' || type === 'chest')) return { type: 'combat' }
    // Кровавое проклятие: под давлением торговец и фонтан не появляются (сундук остаётся)
    if (type !== 'chest' && state.curse && state.curse.pending) type = 'combat'
    return { type }
  }
  return { type: 'combat' }
}
export const rosterMaxCache: Record<string, number> = {}
export function rosterMaxEff(floor: number) {
  if (rosterMaxCache[floor] != null) return rosterMaxCache[floor]
  const fd = floorData(floor)
  const sc = scaleFor({ floor })
  const st = { floor }
  let mx = 0
  for (const id of fd.roster) {
    const b = ENEMIES[id]
    const ib = !!b.boss // твари с карточкой boss:1 в обычных залах спавнятся по боссовой формуле
    const e = Math.max(
      4,
      Math.round(b.hp * (ib ? sc.multBoss : sc.mult) * soloHpFor(st, ib) * (ib ? BOSS_HP : 1)),
    )
    if (e > mx) mx = e
  }
  return (rosterMaxCache[floor] = mx)
}
export function bossClampMin(floor: number) {
  return Math.round(rosterMaxEff(floor) * 1.2)
}

export function isClassEnemy(id: string) {
  return Object.hasOwn(CLASS_MONSTERS, id)
}

// Старые карточки хранят вид отдельно. Для новых он задаётся в самой карточке.
export function enemyType(id?: string) {
  return id ? ENEMIES[id]?.etype || ETYPES[id] || 'beast' : 'beast'
}

export function classEnemySwap(state: GameState, rosterId: string) {
  const roll = ri(state, 1, 100)
  const ce = CLASS_ENEMIES[state.cls]
  if (roll > CLASS_ENEMY_PCT || !ce) return rosterId
  if (state.floor < ce.from || state.floor > ce.to) return rosterId
  return ce.id
}

export const LEVEL_ANCHORS = [
  [5, 5],
  [15, 20],
  [85, 99],
] // [этаж, уровень]
export function expectLevel(floor: number) {
  if (floor <= LEVEL_ANCHORS[0][0]) return floor
  for (let i = 0; i < LEVEL_ANCHORS.length - 1; i++) {
    const a = LEVEL_ANCHORS[i],
      b = LEVEL_ANCHORS[i + 1]
    if (floor <= b[0]) return a[1] + ((b[1] - a[1]) * (floor - a[0])) / (b[0] - a[0])
  }
  return LEVEL_ANCHORS[LEVEL_ANCHORS.length - 1][1]
}
export function shouldSummonShadow(state: GameState) {
  if (state.floor < SHADOW_MIN_FLOOR) return false
  const ex = state.level - expectLevel(state.floor)
  if (ex < SHADOW_EXCESS_MIN) return false
  return ri(state, 1, 100) <= Math.min(SHADOW_MAX_PCT, (ex - 1) * SHADOW_PCT_PER)
}
export function spawnShadow(state: GameState) {
  const ros = floorData(state.floor).roster
  const e = spawnEnemy(state, ros[ri(state, 0, ros.length - 1)])
  e.shadow = 1
  e.name = 'Тень Бездны'
  e.hp = Math.max(4, Math.round(e.hp * SHADOW_HP_K))
  e.maxHp = e.hp
  e.dmgAdd += SHADOW_DMG_ADD
  e.atkAdd += SHADOW_ATK_ADD
  // тень — физическая копия: кастер-конверсия spawnEnemy откатывается (ри уже потрачен —
  // поток не сдвигается дополнительно; второе заклинание F6-13 тени не касается)
  if (e.caster) {
    delete e.caster
    delete e.spell
  }
  return e
}

export function rollAbyssSpell(state: GameState): NonNullable<Enemy['spell']> {
  const asp = ABYSS_SPELLS[ri(state, 0, ABYSS_SPELLS.length - 1)]
  const f = state.floor
  return {
    name: asp.name,
    t: asp.t,
    save: asp.save,
    dc: Math.min(19, 11 + Math.floor(f / 5)), // СЛ: эт.1→11 … эт.40+→19
    dice: (f <= 1 ? 1 : f === 2 ? 2 : Math.min(20, 2 + 2 * Math.floor(f / 3))) + 'd6',
  }
}

export function spawnEnemy(state: GameState, id: string, asBoss?: boolean, asMini?: boolean): Enemy {
  const base = ENEMIES[id]
  const sc = scaleFor(state)
  const isBoss = !!(asBoss || base.boss)
  let hp0 = Math.max(
    4,
    Math.round(
      base.hp *
        (isBoss ? sc.multBoss : sc.mult) *
        soloHpFor(state, isBoss) *
        (asMini ? 1.2 : 1) *
        (isBoss ? BOSS_HP : 1),
    ),
  )
  if (asBoss) hp0 = Math.max(hp0, bossClampMin(state.floor))
  const ac = Math.min(base.ac + Math.floor(state.floor / 5) + (!isBoss && state.floor >= 6 ? 4 : 0), 20)
  const e: Enemy = {
    uid: ++state.uidSeq,
    id,
    name: asBoss ? bossNameFor(state, base) : base.name,
    maxHp: hp0,
    hp: hp0,
    ac,
    init: base.init,
    alive: true,
    boss: !!(base.boss || asBoss),
    mini: !!asMini,
    disadNext: 0,
    advOn: 0,
    songUsed: false,
    breathCd: 0,
    gazeCd: 0,
    regenHit: false,
    dmgAdd: isBoss ? (state.floor >= 4 ? state.floor - 3 : 0) : sc.dmgAdd,
    atkAdd: isBoss ? 0 : sc.atkAdd,
    ocBonus: 0,
  }
  if (
    id !== 'eric_pinsow' &&
    ri(state, 1, 100) <= (state.floor <= 3 ? MAGIC_EARLY_PCT : MAGIC_ENEMIES_PCT) &&
    !isClassEnemy(id)
  ) {
    e.caster = 1
    e.spell = rollAbyssSpell(state)
  }
  if (isClassEnemy(id)) {
    const ros = floorData(state.floor).roster
    e.xp = Math.round(ros.reduce((a, r) => a + ENEMIES[r].xp, 0) / ros.length)
  }
  return e
}
