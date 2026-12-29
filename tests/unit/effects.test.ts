import { expect, it } from 'vitest'
import { advanceTurn } from '../../src/engine/combat'
import { dispatch, restore } from '../../src/engine/dispatch'
import { Engine } from '../../src/engine/rules'
import type { GameEvent } from '../../src/engine/types'
import { parseRun } from '../../src/persistence/schema'
import fighter from '../fixtures/fighter.json'

function battle() {
  const s = parseRun(structuredClone(fighter))
  s.level = 5
  s.cls = 'paladin'
  return s
}

it('смена концентрации убирает предыдущий бонус КД, повторный каст обновляет срок', () => {
  const s = battle()
  const ac = Engine.heroAC(s)
  Engine.castSpell(s, 'shieldoffaith', {})
  expect(Engine.heroAC(s)).toBe(ac + 2)
  s.turnIdx = 0
  Engine.castSpell(s, 'bless', {})
  expect(Engine.heroAC(s)).toBe(ac)
  expect(s.fx).toMatchObject({ concSpell: 'bless', bless: 10, acSof: 0, concLeft: 10 })
  s.turnIdx = s.turnQueue.length - 1
  advanceTurn(s, [])
  expect(s.fx.bless).toBe(9)
  Engine.castSpell(s, 'bless', {})
  expect(s.fx.bless).toBe(10)
})

it('старое сохранение оставляет только текущий эффект до его последнего раунда', () => {
  const s = battle()
  Object.assign(s.fx, {
    concSpell: 'invisibility',
    concLeft: 1,
    invis: 8,
    fireShield: 7,
    bless: 4,
    shieldBuff: 1,
  })
  restore(s)
  expect(s.fx).toMatchObject({ invis: 1, fireShield: 0, bless: 0, shieldBuff: 1 })
  s.turnIdx = s.turnQueue.length - 1
  advanceTurn(s, [])
  expect(s.fx).toMatchObject({ concSpell: null, concLeft: 0, invis: 0, shieldBuff: 1 })
})

it('концентрация не переживает отдых и не оставляет скрытых бонусов', () => {
  const s = battle()
  Engine.castSpell(s, 'divinefavor', {})
  Engine.endCombatVictory(s, [])
  Engine.shortRest(s)
  expect(s.fx).toMatchObject({ concSpell: null, concLeft: 0, favor: 0 })
})

it('после гибели нельзя потратить зелье, открыть сундук или повторно вызвать смерть', () => {
  const s = battle()
  const events: GameEvent[] = []
  Engine.applyDamageToHero(s, 999, 'fire', events, {})
  expect(s.phase).toBe('dead')
  const before = structuredClone(s)
  const uid = s.inv.find((it) => it.kind === 'potion')!.uid
  dispatch(s, { type: 'usePotion', args: [uid] })
  dispatch(s, { type: 'openChest', args: [] })
  Engine.heroDies(s, events, 'повтор')
  Engine.applyDamageToHero(s, 1, 'fire', events, {})
  expect(events.filter((e) => e.t === 'dead')).toHaveLength(1)
  expect(s).toEqual(before)
})

it.each([1, 4])('талисман сгорает один раз и снимает концентрацию в комнате %i', (room) => {
  const s = battle()
  s.room = room
  Engine.grantTalisman(s, [])
  Engine.castSpell(s, 'bless', {})
  s.flameBlade = true
  s.fx.shieldBuff = 1
  const events: GameEvent[] = []
  Engine.applyDamageToHero(s, 999, 'fire', events, {})
  expect(s.inv.some((it) => it.kind === 'talisman')).toBe(false)
  expect(s.hp).toBe(s.maxHp)
  expect(events.map((e) => e.t)).toEqual(['dmg', 'revive'])
  expect(s.fx).toMatchObject({ bless: 0, concSpell: null, concLeft: 0 })
  expect(s.phase).toBe(room === 1 ? 'combat' : 'explore')
  expect(s.flameBlade).toBe(room === 1)
  expect(s.fx.shieldBuff).toBe(room === 1 ? 1 : 0)
  expect(parseRun(s)).toEqual(s)
})

function harpyTurn() {
  const s = battle()
  s.hp = s.maxHp = 500
  s.turnIdx = 1
  Object.assign(s.enemies[0], { id: 'harpy', songUsed: true, atkAdd: 100 })
  return s
}

it('погибшая от ответного огня гарпия не атакует повторно, второй враг получает ход', () => {
  const s = harpyTurn()
  s.floor = 6
  s.enemies[0].hp = 1
  Object.assign(s.fx, { fireShield: 4, concSpell: 'flameshield', concLeft: 4 })
  const events = Engine.enemyTurn(s)
  expect(events.filter((e) => e.t === 'die')).toHaveLength(1)
  expect(events.filter((e) => e.t === 'eatk')).toHaveLength(1)
  expect(Engine.currentTurn(s)?.who).toBe(s.enemies[1].uid)
})

it('помеха на следующую атаку сохраняется между раундами и не действует на второй удар', () => {
  const s = harpyTurn()
  s.enemies[0].disadNext = 1
  s.turnIdx = s.turnQueue.length - 1
  advanceTurn(s, [])
  advanceTurn(s, [])
  const attacks = Engine.enemyTurn(s).filter((e) => e.t === 'eatk')
  expect(attacks.map((a) => a.dice?.length)).toEqual([2, 1])
  expect(s.enemies[0].disadNext).toBe(0)
})

it('события показывают ноль при смертельном ударе и полные хиты после отступления из второго зала', () => {
  const s = battle()
  s.room = 2
  s.hp = 1
  s.turnIdx = 1
  Object.assign(s.enemies[0], { atkAdd: 100, dmgAdd: 100 })
  Engine.grantTalisman(s, [])
  const { events } = dispatch(s, { type: 'enemyTurn', args: [] })
  expect(events.find((e) => e.t === 'dmg')).toMatchObject({ hp: 0 })
  expect(events.find((e) => e.t === 'revive')).toMatchObject({ hp: s.maxHp, room: 1, inCombat: false })
  expect(s.fleeStash?.room).toBe(2)
})
