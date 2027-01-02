import { expect, it } from 'vitest'
import type { GameEvent } from '../../src/engine/types'
import { dispatch } from '../../src/engine/dispatch'
import { parseRun } from '../../src/persistence/schema'
import { attackSeries } from '../../src/ui/attackSeries'
import { nextStrike, strikes } from '../../src/renderer/strikes'
import { meleeTiming } from '../../src/renderer/melee'
import fighter from '../fixtures/fighter.json'

const attack = {
  t: 'atk',
  target: 5,
  who: 'hero',
  roll: 1,
  total: 4,
  ac: 18,
  bonus: 3,
  res: 'miss',
} as const
const damage = { t: 'dmg', target: 5, amt: 4 } as const
const first = { hit: 0, more: true }
const last = { hit: 1, more: false }

it('связывает удары через промах, стихийный урон, реакцию и лечение без правок событий', () => {
  const events: GameEvent[] = [
    attack,
    { ...attack, res: 'hit' },
    damage,
    { ...damage, dtype: 'fire' },
    { t: 'heal', target: 'hero', amt: 1 },
    { t: 'react', name: 'Отражение' },
    attack,
  ]
  const copy = structuredClone(events)
  expect(attackSeries(events).filter(Boolean)).toEqual([
    first,
    { hit: 1, more: true },
    { hit: 2, more: false },
  ])
  expect(events).toEqual(copy)
})

it('не связывает смену цели, смену хода, гибель, выстрел и заклинание', () => {
  const breaks: GameEvent[] = [
    { ...attack, target: 6 },
    { t: 'turn', who: 'hero' },
    { t: 'die', uid: 5, name: 'Орк' },
    { ...attack, ranged: true },
    { ...attack, spell: 'Луч' },
    { t: 'victory', room: 1 },
  ]
  for (const event of breaks) expect(attackSeries([attack, event, attack]).filter(Boolean)).toEqual([])
})

it('строит серии из двух и трёх атак по фактическим результатам движка и завершает добивание первым ударом', () => {
  function run(hp: number) {
    const s = parseRun(structuredClone(fighter))
    Object.assign(s, { level: 5, seed: 36, hp: 500, maxHp: 500 })
    s.enemies = [{ ...s.enemies[0], id: 'marilith', hp, maxHp: 500, atkAdd: 100 }]
    s.turnQueue = s.turnQueue.slice(0, 2)
    return s
  }
  const state = run(500)
  const hero = dispatch(state, { type: 'playerAttack', args: [{}] }).events
  expect(attackSeries(hero).filter(Boolean)).toEqual([first, last])
  const enemy = dispatch(state, { type: 'enemyTurn', args: [] }).events
  expect(attackSeries(enemy).filter(Boolean)).toEqual([
    first,
    { hit: 1, more: true },
    { hit: 2, more: false },
  ])
  const kill = dispatch(run(1), { type: 'playerAttack', args: [{}] }).events
  expect(kill.filter((e) => e.t === 'atk')).toHaveLength(1)
  expect(attackSeries(kill).filter(Boolean)).toEqual([])
})

it('чередует три удара у каждой модели, не трогая генератор бросков', () => {
  for (const cls of Object.keys(strikes) as (keyof typeof strikes)[]) {
    const root = {} as Element
    const cycle = Array.from({ length: 3 }, () => nextStrike(root, cls))
    expect(new Set(cycle).size).toBe(3)
    expect(nextStrike(root, cls)).toBe(cycle[0])
    expect(nextStrike({} as Element, cls)).toBe(cycle[0])
  }
  expect(meleeTiming('heavy', 'crit', last).wind).toBeLessThan(meleeTiming('heavy', 'crit', first).wind)
  expect(meleeTiming('heavy', 'crit', last).stop).toBe(115)
})
