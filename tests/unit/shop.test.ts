import { expect, it } from 'vitest'
import { dispatch } from '../../src/engine/dispatch'
import { makeMerchant } from '../../src/engine/merchant'
import { Engine } from '../../src/engine/rules'
import { shopView } from '../../src/ui/shopView'
import fighter from '../fixtures/fighter.json'

function visit() {
  const s = Engine.newGame({ cls: 'fighter', name: 'Нара', gender: 'f', stats: fighter.stats, seed: 208 })
  s.room = 9
  Engine.enterRoom(s)
  return s
}

it('лавка скрывает надетое, ключ и талисман, но продаёт запасной экземпляр', () => {
  const s = visit()
  const spare = Engine.newItem(s, 'weapon', 'longsword', 0)
  s.inv.push(spare, Engine.newItem(s, 'key', 'silverkey', 0), Engine.newItem(s, 'talisman', 'immortal', 0))
  const before = structuredClone(s)
  const view = shopView(s)!
  expect(view.sales.map((row) => row.uid)).toEqual([s.inv.find((it) => it.kind === 'potion')!.uid, spare.uid])
  expect(view.sales.at(-1)).toMatchObject({ wearable: true, count: 1 })
  expect(s).toEqual(before)
  dispatch(s, { type: 'unequipItem', args: ['weapon'] })
  expect(shopView(s)!.sales.find((row) => row.wearable)?.count).toBe(2)
  expect(view.equipment.slots.find((row) => row.slot === 'weapon')?.uid).toBe(before.eq.weapon)
})

it('группирует одинаковые чары независимо от порядка и возвращает точную вещь по цене продажи', () => {
  const s = visit()
  const enchanted = (props: string[]) => ({
    ...Engine.newItem(s, 'weapon', 'longsword', 2),
    rarity: 'unique',
    props,
  })
  const first = enchanted(['keen', 'flame'])
  const second = enchanted(['flame', 'keen'])
  const other = enchanted(['frost', 'keen'])
  s.inv.push(first, second, other)
  const rows = shopView(s)!.sales.filter((row) => row.wearable)
  expect(rows.map((row) => [row.uid, row.count])).toEqual([
    [first.uid, 2],
    [other.uid, 1],
  ])
  expect(first.props).toEqual(['keen', 'flame'])
  const gold = s.gold
  dispatch(s, { type: 'merchantSell', args: [rows[0].uid] })
  expect(s.gold).toBe(gold + rows[0].price)
  const back = shopView(s)!.buyback[0]
  expect(back).toMatchObject({ uid: first.uid, price: rows[0].price, affordable: true })
  expect(shopView(s)!.sales.find((row) => row.wearable)?.uid).toBe(second.uid)
  dispatch(s, { type: 'merchantBack', args: [back.index] })
  expect(s.gold).toBe(gold)
  expect(s.inv.at(-1)).toEqual(first)
  expect(shopView(s)!.buyback).toEqual([])
})

it('резерв переходит в товар по прежней цене на следующей встрече', () => {
  const s = visit()
  s.gold = 0
  const offer = shopView(s)!.stock[1]
  expect(offer.affordable).toBe(false)
  dispatch(s, { type: 'merchantHold', args: [offer.index] })
  expect(shopView(s)).toMatchObject({ canHold: false, held: { name: offer.name, price: offer.price } })
  makeMerchant(s)
  s.gold = offer.price
  const next = shopView(s)!
  expect(next.held).toBeNull()
  expect(next.stock[0]).toMatchObject({ held: true, price: offer.price, name: offer.name, affordable: true })
  dispatch(s, { type: 'merchantBuy', args: [next.stock[0].index] })
  expect(s.gold).toBe(0)
  expect(shopView(s)!.canHold).toBe(true)
})

it('сохранённый список выкупа не даёт торговать в бою или после ухода из лавки', () => {
  const s = visit()
  const uid = s.inv.find((it) => it.kind === 'potion')!.uid
  dispatch(s, { type: 'merchantSell', args: [uid] })
  expect(s.soldBack?.[0].item.uid).toBe(uid)
  s.gold = 10000
  for (const phase of ['combat', 'explore'] as const) {
    s.phase = phase
    if (phase === 'explore') s.merchant = null
    const before = structuredClone(s)
    expect(shopView(s)).toBeNull()
    for (const type of ['merchantBack', 'merchantHold', 'merchantBuy', 'merchantSell'] as const) {
      const events = dispatch(s, { type, args: [type === 'merchantSell' ? s.inv[0].uid : 0] }).events
      expect(events, type).toMatchObject([{ t: 'err' }])
      expect(s, type).toEqual(before)
    }
  }
})
