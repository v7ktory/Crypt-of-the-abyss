import { expect, it } from 'vitest'
import { parseRun } from '../../src/persistence/schema'
import { dispatch } from '../../src/engine/dispatch'
import { fallStyle } from '../../src/renderer/defeat-motion'
import { defenseFor, impactFor, isKnockedDown } from '../../src/ui/combatReactions'
import fighter from '../fixtures/fighter.json'

const run = () => parseRun(structuredClone(fighter))
const roll = { roll: 12, total: 16, ac: 18, res: 'miss', bonus: 4 } as const
const strike = { ...roll, t: 'atk', target: 5, who: 'hero' } as const
const attack = { ...roll, t: 'eatk', uid: 5, name: 'Орк', attack: 'Секира', cw: 0 } as const

it('различает защиту щитом, парирование и уклонение без бросков и изменения состояния', () => {
  const state = run()
  const before = structuredClone(state)
  expect(defenseFor(attack, state)).toBe('block')
  expect(defenseFor({ ...attack, total: 15 }, state)).toBe('parry')
  expect(defenseFor({ ...attack, total: 14 }, state)).toBe('dodge')
  expect(defenseFor({ ...attack, total: 15, ranged: true }, state)).toBe('dodge')
  expect(state).toEqual(before)
  state.inv[2].plus = 1
  expect(defenseFor({ ...attack, total: 15 }, state)).toBe('block')
  state.eq.shield = null
  expect(defenseFor(attack, state)).toBe('parry')
  state.inv[0].id = 'shortbow'
  expect(defenseFor(attack, state)).toBe('dodge')
})

it('сохраняет критический провал, отражение и Колкое слово, не добавляет защиту при попадании', () => {
  const state = run()
  expect(defenseFor({ ...attack, roll: 1 }, state)).toBe('miss')
  expect(defenseFor({ ...attack, deflected: true }, state)).toBe('miss')
  expect(defenseFor({ ...attack, total: 20 }, state)).toBe('miss')
  expect(defenseFor({ ...attack, cw: 2 }, state)).toBe('miss')
  for (const res of ['hit', 'crit'] as const) {
    expect(defenseFor({ ...attack, res }, state)).toBeUndefined()
    expect(defenseFor({ ...strike, res }, state)).toBeUndefined()
  }
})

it('учитывает снаряжение противника, стрелы и промахи заклинаний', () => {
  const state = run()
  expect(defenseFor(strike, state)).toBe('block')
  expect(defenseFor({ ...strike, ranged: true }, state)).toBe('block')
  expect(defenseFor({ ...strike, spell: 'Луч' }, state)).toBe('miss')
  state.enemies[0].id = 'orc'
  expect(defenseFor(strike, state)).toBe('parry')
  expect(defenseFor({ ...strike, ranged: true }, state)).toBe('dodge')
  state.enemies[0].id = 'rat'
  expect(defenseFor(strike, state)).toBe('dodge')
})

it('выбирает силу отдачи по полученному урону, криту и сопротивлению', () => {
  const state = run()
  const hit = { t: 'dmg', target: 'hero', amt: 3 } as const
  expect(impactFor(hit, state)).toBe('light')
  expect(impactFor({ ...hit, amt: 4 }, state)).toBe('heavy')
  expect(impactFor({ ...hit, crit: true }, state)).toBe('critical')
  expect(impactFor({ ...hit, amt: 0, crit: true }, state)).toBe('none')
  expect(impactFor({ ...hit, amt: 0, note: 'иммунитет' }, state)).toBe('immune')
  state.fx.fireShield = 1
  expect(impactFor({ ...hit, dtype: 'cold' }, state)).toBe('resisted')
  state.enemies[0].id = 'rustedbaron'
  expect(impactFor({ ...hit, target: 5, dtype: 'slashing' }, state)).toBe('resisted')
})

it('использует игровые идентификаторы вооружённых боссов', () => {
  const state = run()
  state.enemies[0].id = 'death_knight'
  expect(defenseFor(strike, state)).toBe('block')
  for (const id of ['fire_giant', 'pit_fiend']) {
    state.enemies[0].id = id
    expect(defenseFor(strike, state)).toBe('parry')
  }
})

it('учитывает промежуточный урон, не принимает иммунитет и гибель героя за падение врага', () => {
  const hit = { t: 'dmg', target: 5, amt: 4, hp: 0 } as const
  expect(isKnockedDown(hit)).toBe(true)
  expect(isKnockedDown({ ...hit, hp: 3 })).toBe(false)
  expect(isKnockedDown({ ...hit, amt: 0, note: 'иммунитет' })).toBe(false)
  expect(isKnockedDown({ ...hit, target: 'hero' })).toBe(false)
  expect(isKnockedDown({ ...hit, t: 'heal' })).toBe(false)
})

it.each([
  [36, true],
  [3, false],
] as const)('ноль хитов зомби и результат Стойкости нежити, seed %s', (seed, saved) => {
  const state = run()
  state.seed = seed
  state.enemies = [{ ...state.enemies[0], id: 'zombie', hp: 1, ac: 5, maxHp: 20 }]
  state.turnQueue = state.turnQueue.slice(0, 2)
  const { events } = dispatch(state, { type: 'playerAttack', args: [{}] })
  expect(events[1].t === 'dmg' && isKnockedDown(events[1])).toBe(true)
  expect(events[2]).toMatchObject({ t: 'esave', fort: 1, ok: saved })
  expect(events[3].t).toBe(saved ? 'fxnote' : 'die')
  if (saved) expect(state.enemies[0].hp).toBe(1)
  else expect(state.enemies).toEqual([])
})

it('отличает гибель тяжёлых, бестелесных и огненных врагов, в том числе теней дракона', () => {
  expect(fallStyle('dragon', true)).toBe('shadow')
  expect(fallStyle('undead', false)).toBe('spirit')
  expect(fallStyle('giant', false)).toBe('heavy')
  expect(fallStyle('dragon', false)).toBe('heavy')
  expect(fallStyle('elemental', false)).toBe('embers')
  expect(fallStyle('beast', false)).toBe('collapse')
})
