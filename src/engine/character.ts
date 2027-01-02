import { VAULT_CHESTS } from './roomRules'
import type { GameEvent, GameState, Spell } from './types'
import {
  ABIL,
  ABIL_RU,
  ABIL_SHORT,
  mod,
  MAX_LEVEL,
  MAX_HARD_LEVEL,
  xpForLevel,
  profBonus,
  CLASSES,
  FEATS,
  FEAT_CLASS_BAN,
  WEAPONS,
  ARMORS,
  SHIELDS,
  ODDMENTS,
} from './data'

export const HERO_GRIT = 4 // «крутость» героя: +4 макс. хитов на каждом уровне (включая 1-й); с замедленной кривой опыта — доп. живучесть
export const overLv = (state: GameState) => Math.max(0, state.level - MAX_LEVEL)
export function scaleDie(expr: string, extra: number) {
  // «8d6» +extra костей → «(8+extra)d6»; работает и для «1d8+»
  if (!extra) return expr
  return expr.replace(/(\d+)d(\d+)/, (s, n, d) => parseInt(n, 10) + extra + 'd' + d)
}
export function healingDice(state: GameState, expression: string) {
  const dice = scaleDie(expression.replace(/[+-]?@\w+/, ''), overLv(state))
  const ability = /@(\w+)/.exec(expression)?.[1] ?? null
  return { dice, ability }
}
export function healPreview(state: GameState, sp: Spell) {
  if (!sp?.heal) return null
  const { dice, ability } = healingDice(state, sp.heal)
  return { dice, ab: ability ? ABIL_SHORT[ability] : null }
}
export function slotTable(state: GameState) {
  return CLASSES[state.cls].slots[Math.min(state.level, MAX_LEVEL)] || []
}
export const RECOVER_CFG = {
  fighter: { uses: 0, cha: false, slot: false, resetUses: true },
  paladin: { uses: 0, cha: false, slot: false, resetUses: false },
  rogue: { uses: 0, cha: false, slot: false, resetUses: false },
  bard: { uses: 2, cha: true, slot: true, resetUses: false },
  sorcerer: { uses: 2, cha: true, slot: true, resetUses: false },
}

// Привал (короткий отдых) не может разбиваться чаще, чем раз в REST_CD комнат —
// иначе герой «на шару» сбрасывает Second Wind / Всплеск действий / Медитацию между боями.
// Длинный отдых (фонтан) сбрасывает этот таймер.
export const REST_CD = 4

// ─── производные параметры героя ───
export function heroMod(state: GameState, ab: string) {
  return mod(state.stats[ab])
}
export function heroSaveBonus(state: GameState, ab: string) {
  return heroMod(state, ab) + (CLASSES[state.cls].saves.includes(ab) ? profBonus(state.level) : 0)
}
export function invFind(state: GameState, uid: number | null | undefined) {
  return state.inv.find((i) => i.uid === uid) || null
}
export function weaponOf(state: GameState) {
  return state.eq.weapon ? invFind(state, state.eq.weapon) : null
}
export function armorOf(state: GameState) {
  return state.eq.armor ? invFind(state, state.eq.armor) : null
}
export function oddOf(state: GameState, slot: string) {
  return state.eq[slot] ? invFind(state, state.eq[slot]) : null
}

export function hasProp(state: GameState, p: string) {
  const w = weaponOf(state)
  if (w && (w.props || []).includes(p)) return true
  for (const slot of ['armor', 'shield', 'cloak', 'ring']) {
    const it = oddOf(state, slot)
    if (it && (it.props || []).includes(p)) return true
  }
  return false
}
// «Крепость» (свойство брони/аксессуара): +4 макс. хитов — дельта при экипировке/снятии/продаже
export const ARMOR_FEATS: Record<string, string> = {
  light: 'armor_light',
  medium: 'armor_medium',
  heavy: 'armor_heavy',
}
export const ARMOR_CHAIN = ['light', 'medium', 'heavy']
export function knowsArmorCat(state: GameState, cat: string) {
  return ((CLASSES[state.cls] || {}).armors || []).includes(cat) || hasFeat(state, ARMOR_FEATS[cat])
}
export function canWearArmor(state: GameState, id: string) {
  const a = ARMORS[id]
  if (!a || !a.cat) return true
  return knowsArmorCat(state, a.cat)
}
// Категория брони для id черты брони (null — для прочих черт)
export function armorCatOfFeat(id: string) {
  return Object.keys(ARMOR_FEATS).find((c) => ARMOR_FEATS[c] === id) || null
}
// Название черты предыдущего шага цепочки — чего ждёт заблокированная черта (null — первый шаг)
export function armorFeatPrevName(id: string) {
  const i = ARMOR_CHAIN.indexOf(armorCatOfFeat(id) ?? '')
  return i > 0 ? FEATS[ARMOR_FEATS[ARMOR_CHAIN[i - 1]]].name : null
}
// Заблокирована ли черта брони: герой не знает ни её категорию, ни предыдущую
export function armorFeatLocked(state: GameState, id: string) {
  const cat = armorCatOfFeat(id)
  if (!cat) return false
  const i = ARMOR_CHAIN.indexOf(cat)
  return i > 0 && !knowsArmorCat(state, cat) && !knowsArmorCat(state, ARMOR_CHAIN[i - 1])
}
export function featClassLock(state: GameState, id: string) {
  const ban = FEAT_CLASS_BAN[id]
  return ban && ban.includes(state.cls) ? (CLASSES[state.cls] || {}).name || state.cls : null
}
// Сколько черт доступно классу (переполнение наград): все минус классовые баны
// (с v=20261213m: воин/паладин/плут 6, бард 8, чародей 8 — вместо прежних 10 у всех)
export function featPoolFor(state: GameState) {
  return Object.keys(FEATS).filter((id) => !featClassLock(state, id)).length
}
// Есть ли ещё черта, доступная для награды (не запрещена классом, не взята, не закрыта цепочкой)
export function featChoiceAvailable(state: GameState) {
  return Object.keys(FEATS).some(
    (id) => !featClassLock(state, id) && !(state.feats || []).includes(id) && !armorFeatLocked(state, id),
  )
}

// КД: броня (+ЛОВ, если позволяет), плюс щит/плащ/кольцо/стиль и активный «Щит» чародея
export function adaptACBase(state: GameState) {
  const dexM = heroMod(state, 'dex')
  let base
  const ar = armorOf(state)
  if (ar) {
    const a = ARMORS[ar.id]
    base = a.base + (a.dex ? Math.min(dexM, a.dexmax || 9) : 0) + (ar.plus || 0)
  } else {
    base = 10 + dexM
  }
  let ac = base
  const cl = oddOf(state, 'cloak')
  if (cl) ac += (ODDMENTS[cl.id].ac || 0) + (cl.plus || 0)
  const rg = oddOf(state, 'ring')
  if (rg) ac += (ODDMENTS[rg.id].ac || 0) + (rg.plus || 0)
  ac += CLASSES[state.cls].style?.ac || 0
  if (state.fx.acSof > 0) ac += 2
  if (state.fx.shieldBuff) ac += 2 // активный «Щит»: +2 КД до конца боя
  if (hasFeat(state, 'master_armor')) ac += 1 // черта «Мастер брони»
  // избыточные броневые черты: если класс уже владеет категорией, черта даёт +1 КД
  for (const cat of Object.keys(ARMOR_FEATS)) {
    if (hasFeat(state, ARMOR_FEATS[cat]) && ((CLASSES[state.cls] || {}).armors || []).includes(cat)) ac += 1
  }
  return ac
}
export function heroAC(state: GameState) {
  const shield = oddOf(state, 'shield')
  return adaptACBase(state) + (shield ? SHIELDS[shield.id].ac + shield.plus : 0)
}
export function heroAtkAbility(state: GameState) {
  const w = weaponOf(state)
  if (!w) return 'str'
  const wd = WEAPONS[w.id]
  if (wd.finesse || wd.ranged) return heroMod(state, 'dex') > heroMod(state, 'str') ? 'dex' : 'str'
  return 'str'
}
export function heroAttackBonus(state: GameState) {
  const w = weaponOf(state)
  const ab = heroAtkAbility(state)
  return heroMod(state, ab) + profBonus(state.level) + (w && w.plus ? w.plus : 0)
}
// кубик урона оружия (versatile: двумя руками, если нет щита)
export function heroDmgExpr(state: GameState) {
  const w = weaponOf(state)
  if (!w) return { d: '1d4', t: 'bludgeoning' }
  const wd = WEAPONS[w.id]
  let d = wd.dmg
  if (wd.versatile && !state.eq.shield) d = wd.versatile
  d = scaleDie(d, overLv(state)) // свыше 5-го уровня оружие растёт вместе с героем
  return { d, t: wd.t }
}
export function sneakDice(state: GameState) {
  if (state.cls !== 'rogue') return null
  // свыше 5-го уровня засада растёт: +1d6 за каждый уровень (5 ур. → 3d6, 8 ур. → 6d6)
  return state.level >= 5 ? state.level - 2 + 'd6' : state.level >= 3 ? '2d6' : '1d6'
}
// заклинательная способность класса (5e: паладин/бард/чародей — ХАР); хранится в CLASSES.castAb
export function castAbOf(state: GameState) {
  return (CLASSES[state.cls] || {}).castAb || 'cha'
}
export function spellWeaponBonus(state: GameState) {
  const w = weaponOf(state)
  return w && WEAPONS[w.id] && WEAPONS[w.id].spell ? w.plus || 0 : 0
}
// бонус атаки заклинаниями (+ «Меткий заклинатель»: +2 — действует и на свитки;
// + классовое оружие; + свойство «Арканы»)
export function spellAtkBonus(state: GameState) {
  return (
    heroMod(state, castAbOf(state)) +
    profBonus(state.level) +
    (hasFeat(state, 'keen_caster') ? 2 : 0) +
    spellWeaponBonus(state) +
    (hasProp(state, 'arcana') ? 1 : 0)
  )
}
// ЯС заклинаний (+ «Меткий заклинатель»: +1 — работает и на свитки: та же castAbOf;
// + классовое оружие; + свойство «Арканы»)
export function spellDC(state: GameState) {
  return (
    8 +
    profBonus(state.level) +
    heroMod(state, castAbOf(state)) +
    (hasFeat(state, 'keen_caster') ? 1 : 0) +
    spellWeaponBonus(state) +
    (hasProp(state, 'arcana') ? 1 : 0)
  )
}
export function maxSlotCircle(state: GameState) {
  const slots = slotTable(state)
  for (let i = slots.length - 1; i >= 0; i--) if (slots[i] > 0) return i + 1
  return 0
}
// Индекс первой свободной ячейки не ниже запрошенного круга, либо -1.
export function availableSlot(state: GameState, circle: number) {
  return slotTable(state).findIndex(
    (max, index) => index >= circle - 1 && max > (state.slotsUsed[index] || 0),
  )
}
export function slotsLeft(state: GameState) {
  const max = slotTable(state)
  return max.map((m, i) => Math.max(0, m - (state.slotsUsed[i] || 0)))
}
export function featUnlocked(state: GameState, id: string) {
  const f = CLASSES[state.cls].features.find((x) => x.id === id)
  return !!f && state.level >= f.lvl
}
// выбранная черта (через выбор каждые 4 уровня), храним в state.feats
export function hasFeat(state: GameState, id: string) {
  return (state.feats || []).includes(id)
}
export function knownSpells(state: GameState) {
  const list: string[] = []
  const sp = CLASSES[state.cls].spells || {}
  for (const k of Object.keys(sp)) for (const id of sp[+k]) if (!list.includes(id)) list.push(id)
  return list
}

// ─── журнал ───
export function lg(state: GameState, text: string, c?: string) {
  state.log.push({ text, c: c || 'info' })
  if (state.log.length > 220) state.log.splice(0, state.log.length - 220)
}

// ─── опыт и уровни ───
export function gainXP(state: GameState, amt: number, evs: GameEvent[]) {
  state.xp += amt
  evs.push({ t: 'xp', amt })
  checkLevel(state, evs)
}
export function levelRewardAt(level: number) {
  if (level % 4 === 0) return 'feat'
  return level % 2 === 0 ? 'asi' : 'info'
}

export function checkLevel(state: GameState, evs: GameEvent[]) {
  // после MAX_LEVEL уровни не конечны: растёт опыт (xpForLevel), способности усиливаются
  while (state.level < MAX_HARD_LEVEL && state.xp >= xpForLevel(state.level)) {
    state.level += 1
    const add = CLASSES[state.cls].hd + heroMod(state, 'con') + HERO_GRIT // максимум, без броска
    const toughAdd = hasFeat(state, 'tough') ? 2 : 0 // черта «Живучий»: +2 хита за уровень
    state.maxHp += add + toughAdd
    state.hp = Math.min(state.maxHp, state.hp + add + toughAdd)
    const gains = ['+' + (add + toughAdd) + ' макс. хитов']
    const reward = levelRewardAt(state.level)
    if (reward === 'feat') {
      if (featChoiceAvailable(state)) {
        state.pendingFeat = true
        gains.push('выбор черты')
      } else {
        // v=20261213k: все доступные классу черты взяты (FEAT_CLASS_BAN сжал пул) —
        // награда конвертируется в улучшение характеристик сразу, без модалки черты
        state.asiLeft = (state.asiLeft || 0) + 1
        gains.push('все доступные черты взяты — улучшение характеристик (+2)')
      }
    } else if (reward === 'asi') {
      // остальные чётные (2, 6, 10, …) — улучшение характеристик
      state.asiLeft = (state.asiLeft || 0) + 1
      gains.push('улучшение характеристик (+2 к одной или +1 к двум)')
    }
    CLASSES[state.cls].features
      .filter((f) => f.lvl === state.level)
      .forEach((f) => gains.push('умение: ' + f.name))
    const slotRow = CLASSES[state.cls].slots[state.level]
    if (slotRow) gains.push('ячейки заклинаний: ' + slotRow.filter((x) => x).join(' / '))
    if (state.level === MAX_LEVEL) {
      gains.push('базовый уровень пройден — дальше уровни бесконечны, способности усиливаются')
    } else if (state.level > MAX_LEVEL) {
      const bits = ['оружие']
      if (Object.keys(CLASSES[state.cls].spells || {}).length) bits.push('заклинания и лечение')
      if (state.cls === 'paladin') bits.push('кара')
      if (state.cls === 'rogue') bits.push('засада')
      gains.push(
        'усиление способностей: +1 кубик урона за уровень (всего +' +
          overLv(state) +
          ' свыше ' +
          MAX_LEVEL +
          '-го) — ' +
          bits.join(', '),
      )
    }
    evs.push({ t: 'levelup', level: state.level, gains })
    lg(
      state,
      'НОВЫЙ УРОВЕНЬ! ' + state.name + ' — уровень ' + state.level + ' (' + gains.join('; ') + ').',
      'levelup',
    )
  }
}
// Один расчёт для предпросмотра в окне уровня и начисления награды.
export function previewASI(current: number, points: number) {
  const value = Math.min(20, current + points)
  return { value, hpGain: Math.max(0, points - (value - current)) * 2 }
}

export function applyASI(state: GameState, a: string | Record<string, number>, b?: string): GameEvent[] {
  if (state.phase === 'dead' || !(state.asiLeft > 0))
    return [{ t: 'err', msg: 'Нет доступного улучшения характеристик.' }]

  // Старые команды передают одну или две характеристики, интерфейс — карту очков.
  const pick = typeof a === 'string' ? (b === undefined || b === a ? { [a]: 2 } : { [a]: 1, [b]: 1 }) : a
  const entries = Object.entries(pick ?? {})
  if (
    (typeof a !== 'string' && b !== undefined) ||
    !entries.every(([ab, n]) => ABIL.includes(ab) && Number.isInteger(n) && n > 0) ||
    entries.reduce((sum, [, n]) => sum + n, 0) !== 2
  )
    return [{ t: 'err', msg: 'Распределите ровно два очка между характеристиками.' }]

  for (const [ab, points] of entries) {
    const { value, hpGain } = previewASI(state.stats[ab], points)
    state.stats[ab] = value
    if (hpGain > 0) {
      state.maxHp += hpGain
      state.hp += hpGain
      lg(
        state,
        ABIL_RU[ab] + ' уже на максимуме (20) — излишек очков уходит в +' + hpGain + ' макс. хитов.',
        'sys',
      )
    }
  }
  state.asiLeft -= 1
  lg(state, 'Улучшение характеристик применено.', 'sys')
  return []
}
// Старое сохранение может содержать ожидающую награду без доступных классу черт.
export function convertExhaustedFeat(state: GameState) {
  if (!state.pendingFeat || state.phase === 'dead' || featChoiceAvailable(state)) return false
  state.pendingFeat = false
  state.asiLeft = (state.asiLeft || 0) + 1
  lg(
    state,
    'Все черты, доступные классу «' +
      ((CLASSES[state.cls] || {}).name || state.cls) +
      '», взяты — награда за уровень конвертирована в улучшение характеристик (+2).',
    'sys',
  )
  return true
}

export function applyFeat(state: GameState, id: string): GameEvent[] {
  if (state.phase === 'dead' || !state.pendingFeat)
    return [{ t: 'err', msg: 'Сейчас нет награды за выбор черты.' }]
  if (!Object.hasOwn(FEATS, id)) return [{ t: 'err', msg: 'Неизвестная черта.' }]
  if (convertExhaustedFeat(state)) return [{ t: 'featOverflow' }]
  if (hasFeat(state, id)) return [{ t: 'err', msg: 'Эта черта уже выбрана.' }]
  const banCls = featClassLock(state, id)
  if (banCls) {
    return [{ t: 'err', msg: 'Черта «' + FEATS[id].name + '» недоступна классу «' + banCls + '».' }]
  }
  if (armorFeatLocked(state, id)) {
    return [
      {
        t: 'err',
        msg:
          'Черта «' +
          FEATS[id].name +
          '» пока недоступна: сначала возьмите черту «' +
          armorFeatPrevName(id) +
          '».',
      },
    ]
  }
  state.feats.push(id)
  state.pendingFeat = false
  if (id === 'tough') {
    const add = 2 * state.level
    state.maxHp += add
    state.hp += add
  }
  lg(state, 'Черта выбрана: ' + FEATS[id].name + ' — ' + FEATS[id].desc, 'sys')
  return []
}

export function healHero(state: GameState, amt: number, evs: GameEvent[], note: string) {
  const before = state.hp
  state.hp = Math.min(state.maxHp, state.hp + amt)
  const real = state.hp - before
  evs.push({ t: 'heal', before, target: 'hero', amt: real, hp: state.hp, note: note || '' })
  lg(state, state.name + ': ' + (note ? note + ' — ' : '') + '+' + real + ' хитов.', 'heal')
}

export function checkVictory(state: GameState, evs: GameEvent[]) {
  if (state.won || !state.dragonSlain || (state.vaultChests || 0) < VAULT_CHESTS) return
  state.won = true
  lg(state, '🏆 Страж подземелья повержен, все три сундука сокровищницы открыты!', 'levelup')
  evs.push({ t: 'victoryModal' })
}
