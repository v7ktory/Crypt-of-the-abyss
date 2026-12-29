import type { GameEvent, GameState, Item, Gear } from './types'
import {
  DMG_RU,
  SPELLS,
  FEATS,
  WEAPONS,
  ARMORS,
  SHIELDS,
  ODDMENTS,
  TALISMANS,
  POTIONS,
  SCROLLS,
  THREE_DOORS,
  LOOT,
  ITEM_PROPS,
} from './data'
import { ri, rfloat } from './dice'
import { invFind, weaponOf, ARMOR_FEATS, canWearArmor, lg } from './character'
import { expectLevel } from './dungeon'

// ─── предметы ───
export function newItem(state: GameState, kind: string, id: string, plus: number): Item {
  return { uid: ++state.uidSeq, kind, id, plus: plus || 0 }
}
export function itemDef(it: Gear) {
  if (!it) return null
  if (it.kind === 'weapon') return WEAPONS[it.id]
  if (it.kind === 'armor') return ARMORS[it.id]
  if (it.kind === 'shield') return SHIELDS[it.id]
  if (it.kind === 'potion') return POTIONS[it.id]
  if (it.kind === 'talisman') return TALISMANS[it.id] || null
  if (it.kind === 'scroll') return SCROLLS[it.id] || null
  if (it.kind === 'key') return { name: THREE_DOORS.keyName, price: 0 } // ключ трёх дверей
  return ODDMENTS[it.id] || null // cloak / ring
}
export function itemName(it: Gear) {
  const d = itemDef(it)
  if (!d) return '?'
  return d.name + (it.plus ? ' +' + it.plus : '')
}
export function itemValue(it: Gear) {
  const d = itemDef(it)
  if (!d) return 0
  // редкость влияет и на цену продажи (лавка 2026-12-13): редкое +80, уникальное +200
  const rb = it.rarity === 'unique' ? 200 : it.rarity === 'rare' ? 80 : 0
  return d.price + (it.plus || 0) * 40 + rb
}

export function potionCount(state: GameState) {
  return state.inv.reduce((a, i) => a + (i.kind === 'potion' ? 1 : 0), 0)
}
export function gainLootItem(state: GameState, it: Item) {
  if (it.kind === 'potion' && potionCount(state) >= LOOT.potMax) {
    const g = Math.max(1, Math.round(itemValue(it) * LOOT.potConvertPct))
    state.gold += g
    state.goldEarned += g
    lg(
      state,
      'Сумка полна зельями (' +
        LOOT.potMax +
        ') — «' +
        itemName(it) +
        '» продано за ' +
        Math.round(LOOT.potConvertPct * 100) +
        '% цены: +' +
        g +
        ' золота.',
      'loot',
    )
    return { item: it, gold: g, converted: true }
  }
  state.inv.push(it)
  return { item: it, gold: 0, converted: false }
}
export function itemDesc(it: Gear) {
  const d:
    | ({ name: string; price: number; ac?: number; saves?: number; heal?: string; perLv?: number } & Partial<
        (typeof WEAPONS)[string] & (typeof ARMORS)[string]
      >)
    | null = itemDef(it)
  if (!d) return ''
  if (it.kind === 'key') return THREE_DOORS.keyDesc
  let s = ''
  if (it.kind === 'weapon') {
    const p = []
    p.push('Урон: ' + d.dmg + ' ' + (DMG_RU[d.t!] || d.t))
    if (d.finesse) p.push('бьёшь от ЛОВ, если она выше СИЛ')
    if (d.ranged) p.push('стреляешь от ЛОВ, если она выше СИЛ')
    if (d.twohand) p.push('двуручное — со щитом не сочетается')
    if (d.versatile) p.push('универсальное (' + d.versatile + ' двумя руками)')
    if (d.spell) p.push('классовое оружие заклинателя: +' + (it.plus || 0) + ' к атаке и СЛ заклинаний')
    else if (it.plus) p.push('+' + it.plus + ' к атаке и урону') // плюс оружия виден (часть B 2026-12-14: «+2 = +1, просто дороже» — плюс не показывался)
    s = p.join(' · ')
  } else if (it.kind === 'armor') {
    s =
      'КД: ' +
      (d.base! + (it.plus || 0)) +
      (d.dex ? ' + ЛОВ' + (d.dexmax ? ' (макс ' + d.dexmax + ')' : '') : '')
  } else if (it.kind === 'shield') {
    s = 'КД: +' + (d.ac! + (it.plus || 0))
  } else if (it.kind === 'potion') {
    s =
      'Восстанавливает ' +
      d.heal +
      ' хитов' +
      (d.perLv ? ', + ' + d.perLv + ' за уровень' : '') +
      ' + мод. ИНТ (в бою — бонусное действие: ход сохраняется — можно атаковать)'
  } else if (it.kind === 'talisman') {
    s =
      'При гибели сгорает, воскрешая героя с полными хитами: в предыдущем зале (в первой комнате — прямо посреди боя). Не более одного в сумке.'
  } else if (it.kind === 'scroll') {
    const sp = SPELLS[SCROLLS[it.id] && SCROLLS[it.id].spell]
    s = sp
      ? 'Читает заклинание «' +
        sp.name +
        '» без ячеек и знания класса; к эффекту добавляется модификатор заклинательной способности.'
      : 'Нечитаемый свиток.'
  } else {
    const p = []
    if (d.ac) p.push('КД: +' + (d.ac! + (it.plus || 0)))
    else if (it.plus) p.push('КД: +' + it.plus)
    if (d.saves) p.push('спасброски: +' + d.saves)
    s = p.join(' · ') || '—'
  }
  const tail = []
  if (it.rarity === 'unique') tail.push('УНИКАЛЬНОЕ')
  else if (it.rarity === 'rare') tail.push('Редкое')
  if (it.props && it.props.length) {
    const pool = it.kind === 'weapon' ? ITEM_PROPS.weapon : ITEM_PROPS.gear
    tail.push(
      it.props
        .map((pid) => {
          const pd = pool.find((x) => x.id === pid)
          return pd ? pd.name + ': ' + pd.desc : pid
        })
        .join('; '),
    )
  }
  if (tail.length) s += (s && s !== '—' ? ' · ' : '') + tail.join(' · ')
  return s
}

// ─── лут ───
export function tierRoll(state: GameState, shift: number) {
  const w = (LOOT.tierByFloor[Math.min(state.floor, 5) - 1] || LOOT.tierByFloor[4]).slice()
  if (shift) {
    w.pop()
    w.unshift(0)
  } // редкость на ступень выше
  const sum = w.reduce((a, b) => a + b, 0)
  let r = ri(state, 1, sum),
    acc = 0
  for (let i = 0; i < w.length; i++) {
    acc += w[i]
    if (r <= acc) return i
  }
  return w.length - 1
}
export function plusMaxFor(level: number) {
  if (level <= 3) return 1
  if (level <= 7) return 2
  if (level <= 10) return 3
  if (level <= 17) return 4
  if (level <= 24) return 5
  return 5 + Math.floor((level - 25) / 4)
}
// Плюс-потолок ЭТАЖА (floor-гейт, часть B 2026-12-14: «+2 не вписывается по уровню мощи
// в первый этаж — не должна там выпадать»). Лут не мощнее этажа: кап = plusMaxFor ожидаемого
// уровня этажа (expectLevel, якоря L5@F5/L20@F15/L99@F85). RarityBonus больше НЕ пробивает
// этаж-кап (иначе редкое/уникальное на F1 давали +4…+6 — источник «+2 = +1, просто дороже»).
export function plusCapForFloor(floor: number) {
  // Math.floor: expectLevel дробный (линейная интерполяция якоря L5@F5/L20@F15), а plusMaxFor
  // спроектирован под ЦЕЛые уровни — в интервале (24,25) он даёт щель (24.5→4 вместо 5, т.к.
  // «<=24» ложно и floor((24.5−25)/4)=−1), ломая монотонность этажного капа (провал на F19).
  // floor герметичен: герой на F19 ещё 24-го уровня, не 25-го — кап +5, кривая не убывает.
  return plusMaxFor(Math.floor(expectLevel(floor)))
}
// Плюс-ролл вокруг максимума: {+plusMax 45%, −1 30%, −2 17%, −3 8%}, минимум 0. Плюс
// ограничен И уровнем героя (plusMaxFor), И этажом (floor-гейт часть B 2026-12-14).
export function plusRoll(state: GameState, rarity: string | null) {
  const max = Math.min(
    plusMaxFor(state.level) + (rarity ? LOOT.rarityBonus[rarity as keyof typeof LOOT.rarityBonus] || 0 : 0),
    plusCapForFloor(state.floor),
  )
  const w = LOOT.plusWeights
  const sum = w.reduce((a, b) => a + b, 0)
  let r = ri(state, 1, sum),
    acc = 0
  for (let i = 0; i < w.length; i++) {
    acc += w[i]
    if (r <= acc) return Math.max(0, max - i)
  }
  return 0
}
export function rarityRoll(state: GameState) {
  const r = rfloat(state)
  if (r < LOOT.rarity.unique) return 'unique'
  if (r < LOOT.rarity.unique + LOOT.rarity.rare) return 'rare'
  return null
}
// Свойства редкого/уникального: редкое — 1, уникальное — 3 разных из пула своего слота
export function attachProps(state: GameState, it: Gear) {
  const pool = it.kind === 'weapon' ? ITEM_PROPS.weapon : ITEM_PROPS.gear
  const want = it.rarity === 'unique' ? 3 : 1
  const avail = pool.slice()
  for (let i = avail.length - 1; i > 0; i--) {
    // тасовка Фишера–Йетса
    const j = ri(state, 0, i)
    const t = avail[i]
    avail[i] = avail[j]
    avail[j] = t
  }
  it.props = avail.slice(0, Math.min(want, avail.length)).map((p) => p.id)
  return it
}
// Ролл редкости + плюса + свойств для одного предмета снаряжения
export function applyLootRarity(state: GameState, it: Item) {
  const rar = rarityRoll(state)
  it.rarity = rar
  it.plus = plusRoll(state, rar)
  if (rar) attachProps(state, it)
  return it
}
export function rollLootItem(state: GameState, enemyTier: number, shift: boolean) {
  const tier = tierRoll(state, shift ? 1 : 0)
  const odds = LOOT.typeOdds
  const r = rfloat(state)
  let kind
  if (r < odds.potion) kind = 'potion'
  else if (r < odds.potion + odds.weapon) kind = 'weapon'
  else if (r < odds.potion + odds.weapon + odds.scroll) kind = 'scroll'
  else kind = 'gear'
  if (kind === 'potion') {
    const pool = Object.keys(POTIONS).filter((k) => POTIONS[k].tier <= tier)
    const id = pool.length ? pool[ri(state, 0, pool.length - 1)] : 'heal'
    return newItem(state, 'potion', id, 0)
  }
  if (kind === 'weapon') {
    let pool = Object.keys(WEAPONS).filter((k) => WEAPONS[k].tier <= tier)
    if (state.cls === 'sorcerer' && state.floor >= 16) {
      // гейт абсолютен: в tier-пуле нет классового оружия (tier-0 роля) — выдаём
      // сильнейший доступный посох; чародей 16+ не должен находить не-классовое оружие
      const sp2 = pool.filter((k) => WEAPONS[k].spell)
      pool = sp2.length
        ? sp2
        : Object.keys(WEAPONS)
            .filter((k) => WEAPONS[k].spell)
            .slice(0, 1)
    }
    const id = pool.length ? pool[ri(state, 0, pool.length - 1)] : 'dagger'
    return applyLootRarity(state, newItem(state, 'weapon', id, 0))
  }
  if (kind === 'scroll') {
    const pool = Object.keys(SCROLLS).filter((k) => SCROLLS[k].tier <= tier)
    const id = pool.length ? pool[ri(state, 0, pool.length - 1)] : 'scrollcure'
    return newItem(state, 'scroll', id, 0)
  }
  const gr = rfloat(state)
  if (gr < 0.5) {
    // броня только тех категорий, которые персонаж носить умеет (профии + черты брони);
    // лёгкая броня есть у всех классов, поэтому пул никогда не пуст
    const pool = Object.keys(ARMORS).filter((k) => ARMORS[k].tier <= tier && canWearArmor(state, k))
    const id = pool.length ? pool[ri(state, 0, pool.length - 1)] : 'leather'
    return applyLootRarity(state, newItem(state, 'armor', id, 0))
  }
  if (gr < 0.7) return applyLootRarity(state, newItem(state, 'shield', 'shield', 0))
  if (gr < 0.9) return applyLootRarity(state, newItem(state, 'cloak', 'cloak', 0))
  return applyLootRarity(state, newItem(state, 'ring', 'ringprot', 0))
}

// ─── инвентарь ───
export const EQ_SLOTS: Record<string, string> = {
  weapon: 'weapon',
  armor: 'armor',
  shield: 'shield',
  cloak: 'cloak',
  ring: 'ring',
}
// Меняем бонус по разнице между предметами, включая замену двух «Крепостей».
function setEquipment(state: GameState, slot: string, next: Item | null) {
  if (state.eq[slot] === (next?.uid ?? null)) return
  const previous = state.eq[slot] ? invFind(state, state.eq[slot]) : null
  const bonus = (item: Item | null) => (item?.kind !== 'weapon' && item?.props?.includes('fortress') ? 4 : 0)
  const delta = bonus(next) - bonus(previous)
  state.eq[slot] = next?.uid ?? null
  if (!delta) return
  state.maxHp = Math.max(1, state.maxHp + delta)
  if (state.hp > 0) state.hp = Math.max(1, Math.min(state.maxHp, state.hp + delta))
}

// Продажа и проигрыш ставки обязаны снять бонус до удаления вещи.
export function removeItem(state: GameState, item: Item) {
  const index = state.inv.indexOf(item)
  if (index < 0) return
  if (state.eq[item.kind] === item.uid) setEquipment(state, item.kind, null)
  state.inv.splice(index, 1)
}

export function equipItem(state: GameState, uid: number): GameEvent[] {
  const it = state.inv.find((i) => i.uid === uid)
  if (!it || !EQ_SLOTS[it.kind]) return []
  if (state.phase === 'combat') {
    return [{ t: 'err', msg: 'Нельзя переодеваться в бою — вещи меняются вне боя.' }]
  }
  // гейт профиций: надеть броню сверх умений класса нельзя (уже надетая в старом сейве
  // остаётся — проверяется только действие экипировки)
  if (it.kind === 'armor' && !canWearArmor(state, it.id)) {
    const feat = FEATS[ARMOR_FEATS[ARMORS[it.id].cat]]
    return [{ t: 'err', msg: 'Ваш класс не умеет носить эту броню — нужна черта «' + feat.name + '».' }]
  }
  if (it.kind === 'weapon' && WEAPONS[it.id] && WEAPONS[it.id].twohand && state.eq.shield) {
    setEquipment(state, 'shield', null)
  }
  if (it.kind === 'shield' && state.eq.weapon) {
    const wd = weaponOf(state)
    if (wd && WEAPONS[wd.id] && WEAPONS[wd.id].twohand) {
      return [{ t: 'err', msg: 'Секира двуручная — вторая рука занята, щит не надеть.' }]
    }
  }
  setEquipment(state, EQ_SLOTS[it.kind], it)
  return [{ t: 'equip', item: it }]
}
export function unequipItem(state: GameState, slot: string): GameEvent[] {
  if (!Object.hasOwn(EQ_SLOTS, slot)) return []
  if (state.phase === 'combat') {
    return [{ t: 'err', msg: 'Нельзя переодеваться в бою — вещи меняются вне боя.' }]
  }
  setEquipment(state, slot, null)
  return []
}
// v=20261215o: миграция старых сейвов — секира + щит одновременно (до гейта было возможно):
// щит снимается в инвентарь, «Крепость» −4. Вызывается при загрузке слота.
export function twohandShieldFix(state: GameState) {
  if (!state || !state.eq) return false
  const w = weaponOf(state)
  if (!w || !WEAPONS[w.id] || !WEAPONS[w.id].twohand || !state.eq.shield) return false
  setEquipment(state, 'shield', null)
  return true
}
