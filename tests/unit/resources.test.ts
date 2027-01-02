import { expect, it } from 'vitest'
import { Engine } from '../../src/engine/rules'
import { parseRun } from '../../src/persistence/schema'
import fighter from '../fixtures/fighter.json'

function equipped() {
  const s = Engine.newGame({
    cls: 'fighter',
    name: 'Тест',
    stats: { ...fighter.stats },
    seed: 7,
    gender: 'm',
  })
  const shield = Engine.newItem(s, 'shield', 'shield', 3)
  shield.props = ['fortress']
  s.inv.push(shield)
  const base = s.maxHp
  const ac = Engine.adaptACBase(s)
  Engine.equipItem(s, shield.uid)
  return { s, shield, base, ac }
}
it('повторное надевание и смена щита не дают бесконечные хиты', () => {
  const { s, shield, base } = equipped()
  s.hp -= 6
  const before = structuredClone(s)
  Engine.equipItem(s, shield.uid)
  expect(s).toEqual(before)
  Engine.unequipItem(s, 'shield')
  expect(s.maxHp).toBe(base)
  Engine.equipItem(s, shield.uid)
  expect(s.hp).toBe(before.hp)
})
it('чары щита входят в КД один раз и не влияют на адаптацию', () => {
  const { s, ac } = equipped()
  expect(Engine.heroAC(s)).toBe(ac + 5)
  expect(Engine.adaptACBase(s)).toBe(ac)
})
it('ставка снимает Крепость только при фактической потере щита', () => {
  const lost = new Set<boolean>()
  for (let seed = 1; seed <= 64; seed++) {
    const { s, shield, base } = equipped()
    s.roomType = 'slot'
    s.section = { active: true, len: 4, idx: 1, keyTaken: false, slotBet: 20 }
    s.gold = 0
    s.seed = seed
    Engine.slotSpinItem(s, 'shield')
    const kept = s.inv.includes(shield)
    lost.add(!kept)
    expect(s.eq.shield).toBe(kept ? shield.uid : null)
    expect(s.maxHp).toBe(base + (kept ? 4 : 0))
    expect(s.hp).toBeLessThanOrEqual(s.maxHp)
  }
  expect(lost.size).toBe(2)
})
function mage() {
  const s = parseRun(structuredClone(fighter))
  s.cls = 'sorcerer'
  s.sorcPts = s.sorcPtsMax = 3
  s.level = 5
  s.cast2Offered = true
  s.enemies.forEach((e) => (e.hp = e.maxHp = 200))
  return s
}
it.each([
  ['нет цели', 'abysschains', { target: 999 }],
  ['слишком дорого', 'burninghands', { overchannel: 3 }],
  ['отрицательная цена', 'burninghands', { overchannel: -1 }],
  ['дробная цена', 'burninghands', { overchannel: 0.5 }],
] as const)('отказ без изменения состояния и генератора — %s', (_, id, opts) => {
  const s = mage()
  const before = structuredClone(s)
  expect(Engine.castSpell(s, id, opts)[0].t).toBe('err')
  expect(s).toEqual(before)
})
it('второе заклинание и перегрузка расходуют ровно три очка даже при победе', () => {
  const s = mage()
  s.enemies.forEach((e) => (e.hp = 1))
  const events = Engine.castSpell(s, 'fireball', { overchannel: 2 })
  expect(events.filter((e) => e.t === 'cast2')).toHaveLength(1)
  expect(events.filter((e) => e.t === 'victory')).toHaveLength(1)
  expect(s).toMatchObject({
    phase: 'explore',
    sorcPts: 0,
    cast2Offered: false,
    cast2Spent: true,
    slotsUsed: [0, 0, 1],
  })
})
it.each(['shield', 'burninghands'])('бонусное или ускоренное второе заклинание закрывает ход — %s', (id) => {
  const s = mage()
  s.fx.quickenReady = id === 'burninghands'
  Engine.castSpell(s, id, {})
  expect(s.sorcPts).toBe(2)
  expect(s.cast2Offered).toBe(false)
  expect(Engine.isHeroTurn(s)).toBe(false)
})
it('при отсутствии целей не расходуются ячейка и ускорение', () => {
  const s = mage()
  s.enemies = []
  s.fx.quickenReady = true
  const before = structuredClone(s)
  expect(Engine.castSpell(s, 'burninghands', {})[0].t).toBe('err')
  expect(s).toEqual(before)
})
it('продажа снимает бонус, выкуп без надевания не возвращает его', () => {
  const { s, shield, base } = equipped()
  Engine.makeMerchant(s)
  Engine.merchantSell(s, shield.uid)
  expect(s.eq.shield).toBeNull()
  expect(s.maxHp).toBe(base)
  Engine.merchantBack(s, 0)
  expect(s.inv).toContain(shield)
  expect(s.maxHp).toBe(base)
})
it('предложение резервирует очко, отказ сохраняет его', () => {
  const s = mage()
  s.cast2Offered = false
  Engine.castSpell(s, 'burninghands', { overchannel: 2 })
  expect(s.cast2Offered).toBe(true)
  expect(Engine.overchannelLimit(s)).toBe(0)
  Engine.endHeroTurn(s)
  expect(s.sorcPts).toBe(1)
  expect(s.cast2Offered).toBe(false)
})
it('промах не оставляет бонус перегрузки на противнике', () => {
  const s = mage()
  s.cast2Offered = false
  s.seed = 1
  const enemy = s.enemies[0]
  enemy.ac = 100
  const events = Engine.castSpell(s, 'firebolt', { target: enemy.uid, overchannel: 1 })
  expect(events).toContainEqual(expect.objectContaining({ t: 'atk', res: 'miss' }))
  expect(enemy.ocBonus).toBe(0)
  expect(s.sorcPts).toBe(2)
})
