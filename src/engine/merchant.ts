import type { GameEvent, GameState, Gear, Offer } from './types'
import { WEAPONS, ARMORS, ODDMENTS, POTIONS, SCROLLS, LOOT } from './data'
import { ri, rfloat } from './dice'
import { canWearArmor, lg } from './character'
import {
  removeItem,
  newItem,
  itemName,
  itemValue,
  potionCount,
  plusMaxFor,
  rarityRoll,
  attachProps,
} from './items'

export function shopGoldRef(level: number) {
  const c = LOOT.shopGoldCurve
  if (level <= c[0][0]) return c[0][1]
  for (let i = 1; i < c.length; i++) {
    if (level <= c[i][0]) {
      const l0 = c[i - 1][0],
        g0 = c[i - 1][1],
        l1 = c[i][0],
        g1 = c[i][1]
      return Math.round(g0 + ((g1 - g0) * (level - l0)) / (l1 - l0))
    }
  }
  return c[c.length - 1][1]
}
export function shopGearPrice(state: GameState, base: number, plus: number, rarity: string | null) {
  const mult = rarity === 'unique' ? LOOT.shopUniqueMult : rarity === 'rare' ? LOOT.shopRareMult : 1
  const share = state.level >= 8 ? LOOT.shopGoldShareHi : LOOT.shopGoldShare
  const unit = Math.max(
    5,
    Math.round((shopGoldRef(state.level) * share - 10) / Math.max(1, plusMaxFor(state.level)) / 5) * 5,
  )
  const raw = (base + plus * unit) * mult
  return Math.max(1, Math.round(raw / 5) * 5)
}
export function shopGearItem(state: GameState, kind: string, id: string, base: number) {
  const rar = rarityRoll(state) // тот же шанс, что у дропа с врагов
  let plus = plusMaxFor(state.level) + (rar ? LOOT.rarityBonus[rar] || 0 : 0)
  if (rfloat(state) < LOOT.shopDowngrade) plus = Math.max(0, plus - 1)
  const s: Offer = { kind, id, plus, price: shopGearPrice(state, base, plus, rar) }
  if (rar) {
    s.rarity = rar
    // attachProps смотрит на it.rarity: редкость временной вещи ставится ДО вызова,
    // иначе уникальному в лавке выпало бы 1 свойство вместо 3 (баг верификации 2026-12-13)
    const tmp = newItem(state, kind, id, 0)
    tmp.rarity = rar
    s.props = attachProps(state, tmp).props
  }
  return s
}
export function makeMerchant(state: GameState) {
  state.soldBack = []
  if (state.held && state.held.offered) {
    lg(state, 'Торговец больше не держит вашу вещь — прошлая встреча прошла впустую.', 'sys')
    state.held = null
  }
  const tier = Math.min(state.floor, 5)
  const stock = []
  const potPool = Object.keys(POTIONS)
  for (let i = 0; i < 2; i++) {
    const id = potPool[ri(state, 0, potPool.length - 1)]
    stock.push({ kind: 'potion', id, plus: 0, price: POTIONS[id].price })
  }
  const scrollPool = Object.keys(SCROLLS).filter((k) => SCROLLS[k].tier <= tier)
  if (scrollPool.length) {
    const id = scrollPool[ri(state, 0, scrollPool.length - 1)]
    stock.push({ kind: 'scroll', id, plus: 0, price: SCROLLS[id].price })
  }
  for (let i = 0; i < 2; i++) {
    if (rfloat(state) < 0.5) {
      const pool = Object.keys(WEAPONS).filter((k) => WEAPONS[k].tier <= tier && !WEAPONS[k].spell)
      const id = pool[ri(state, 0, pool.length - 1)]
      stock.push(shopGearItem(state, 'weapon', id, WEAPONS[id].price))
    } else {
      // торговец не продаёт броню сверх профиций героя (черта на категорию открывает её и в лавке)
      const pool = Object.keys(ARMORS).filter((k) => ARMORS[k].tier <= tier && canWearArmor(state, k))
      const id = pool[ri(state, 0, pool.length - 1)]
      stock.push(shopGearItem(state, 'armor', id, ARMORS[id].price))
    }
  }
  const odd = ['cloak', 'ringprot'][ri(state, 0, 1)]
  const oddKind = odd === 'cloak' ? 'cloak' : 'ring'
  stock.push(shopGearItem(state, oddKind, odd, ODDMENTS[odd].price))
  // v=20261216j — придержанная вещь встаёт в сток по СТАРОЙ цене (не пересчитывается),
  // с меткой held:true; offered закрывает шанс застолбления на следующем визите
  if (state.held) {
    const h = state.held
    stock.unshift({
      kind: h.kind,
      id: h.id,
      plus: h.plus,
      price: h.price,
      rarity: h.rarity,
      props: h.props,
      held: true,
    })
    state.held.offered = true
  }
  state.merchant = { stock }
}
// После ухода из лавки старый soldBack ещё может быть в сохранении.
export function activeMerchant(state: GameState) {
  return state.phase === 'explore' ? state.merchant : null
}
function shopClosed(): GameEvent[] {
  return [{ t: 'err', msg: 'Сейчас торговец недоступен.' }]
}

export function merchantHold(state: GameState, idx: number): GameEvent[] {
  const evs: GameEvent[] = []
  const merchant = activeMerchant(state)
  if (!merchant) return shopClosed()
  if (!merchant.stock[idx]) return [{ t: 'err', msg: 'Этого товара уже нет в лавке.' }]
  if (state.held) {
    evs.push({
      t: 'err',
      msg: 'Торговец уже держит вашу вещь — купите её или дождитесь, пока она забудется.',
    })
    return evs
  }
  const s = merchant.stock[idx]
  if (s.held) {
    evs.push({ t: 'err', msg: 'Эту вещь торговец уже придержал для вас.' })
    return evs
  }
  state.held = {
    kind: s.kind,
    id: s.id,
    plus: s.plus || 0,
    price: s.price,
    rarity: s.rarity || null,
    props: s.props || null,
    offered: false,
  }
  merchant.stock.splice(idx, 1)
  evs.push({ t: 'held' })
  lg(state, 'Торговец согласился придержать: ' + itemName(state.held) + ' — до следующей встречи.', 'loot')
  return evs
}
export function merchantBuy(state: GameState, idx: number): GameEvent[] {
  const evs: GameEvent[] = []
  const merchant = activeMerchant(state)
  if (!merchant) return shopClosed()
  if (!merchant.stock[idx]) return [{ t: 'err', msg: 'Этого товара уже нет в лавке.' }]
  const s = merchant.stock[idx]
  if (s.kind === 'potion' && potionCount(state) >= LOOT.potMax) {
    evs.push({
      t: 'err',
      msg: 'Сумка полна зельями (' + LOOT.potMax + ') — сначала выпейте или продайте часть.',
    })
    return evs
  }
  if (state.gold < s.price) {
    evs.push({ t: 'err', msg: 'Не хватает золота.' })
    return evs
  }
  state.gold -= s.price
  const it = newItem(state, s.kind, s.id, s.plus || 0)
  if (s.rarity) {
    it.rarity = s.rarity
    if (s.props) it.props = s.props
  } // редкость/свойства строки (лавка 2026-12-13)
  state.inv.push(it)
  merchant.stock.splice(idx, 1)
  if (s.held) state.held = null // v=20261216j — купили придержанную вещь: шанс застолбления израсходован
  evs.push({ t: 'bought', item: it })
  lg(state, 'Куплено: ' + itemName(it) + ' за ' + s.price + ' зм.', 'loot')
  return evs
}
export function salePrice(item: Gear) {
  return Math.max(1, Math.floor(itemValue(item) * LOOT.sellRate))
}

export function merchantSell(state: GameState, uid: number): GameEvent[] {
  const evs: GameEvent[] = []
  if (!activeMerchant(state)) return shopClosed()
  const it = state.inv.find((x) => x.uid === uid)
  if (!it) return [{ t: 'err', msg: 'Такой вещи нет в сумке.' }]
  if (it.kind === 'talisman') {
    evs.push({ t: 'err', msg: 'Талисман бессмертия не продаётся — это последний шанс героя.' })
    return evs
  }
  if (it.kind === 'key') {
    evs.push({ t: 'err', msg: 'Ключ принадлежит двери — он не продаётся.' })
    return evs
  }
  const price = salePrice(it)
  state.gold += price
  removeItem(state, it)
  ;(state.soldBack = state.soldBack || []).push({ item: it, price }) // старый сейв без soldBack — гейт
  evs.push({ t: 'sold', item: it, price })
  lg(state, 'Продано: ' + itemName(it) + ' за ' + price + ' зм.', 'loot')
  return evs
}
// Выкуп проданного: возвращает вещь в инвентарь по цене продажи (soldBack[idx].price)
export function merchantBack(state: GameState, idx: number): GameEvent[] {
  const evs: GameEvent[] = []
  if (!activeMerchant(state)) return shopClosed()
  if (!state.soldBack?.[idx]) return [{ t: 'err', msg: 'Эту вещь уже нельзя выкупить.' }]
  const b = state.soldBack[idx]
  if (state.gold < b.price) {
    evs.push({ t: 'err', msg: 'Не хватает золота на выкуп.' })
    return evs
  }
  state.gold -= b.price
  state.soldBack.splice(idx, 1)
  state.inv.push(b.item)
  evs.push({ t: 'back', item: b.item, price: b.price })
  lg(state, 'Выкуплено: ' + itemName(b.item) + ' за ' + b.price + ' зм.', 'loot')
  return evs
}
