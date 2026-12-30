import { LOOT } from '../engine/data'
import { EQ_SLOTS } from '../engine/items'
import { activeMerchant, salePrice } from '../engine/merchant'
import { Engine } from '../engine/rules'
import type { GameState, Gear } from '../engine/types'
import { equipmentView, groupItems, icons, rarity } from './itemView'

export type Product = ReturnType<typeof product>

function product(item: Gear, price: number) {
  return {
    icon: icons[item.kind] ?? '❓',
    name: Engine.itemName(item),
    description: Engine.itemDesc(item),
    color: rarity(item),
    price,
  }
}

// У торговца товар и выкуп адресуются по индексу. У героя каждый экземпляр имеет свой UID.
export function shopView(s: GameState) {
  const merchant = activeMerchant(s)
  if (!merchant) return null
  const worn = new Set(Object.values(s.eq))
  const groups = groupItems(
    s.inv.filter((it) => it.kind !== 'talisman' && it.kind !== 'key' && !worn.has(it.uid)),
  )
  const stock = merchant.stock.map((it, index) => ({
    ...product(it, it.price),
    index,
    held: !!it.held,
    affordable: s.gold >= it.price,
  }))
  const held = s.held && !stock.some((it) => it.held) ? product(s.held, s.held.price) : null
  const sales = Array.from(groups.values(), (items) => {
    const it = items[0]
    return {
      ...product(it, salePrice(it)),
      uid: it.uid,
      count: items.length,
      wearable: Object.hasOwn(EQ_SLOTS, it.kind),
    }
  })
  const buyback = (s.soldBack ?? []).map(({ item, price }, index) => ({
    ...product(item, price),
    uid: item.uid,
    index,
    affordable: s.gold >= price,
  }))
  return {
    equipment: equipmentView(s),
    gold: s.gold,
    percent: Math.round(LOOT.sellRate * 100),
    stock,
    held,
    canHold: !s.held,
    sales,
    buyback,
  }
}
