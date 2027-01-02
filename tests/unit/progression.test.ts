import { expect, it } from 'vitest'
import { FEATS } from '../../src/engine/data'
import { dispatch, restore, type Command } from '../../src/engine/dispatch'
import { Engine } from '../../src/engine/rules'
import type { GameState } from '../../src/engine/types'
import { parseRun } from '../../src/persistence/schema'
import fighter from '../fixtures/fighter.json'

function hero() {
  const s = parseRun(structuredClone(fighter))
  s.level = 4
  return s
}

function rejected(s: GameState, command: Command) {
  const before = structuredClone(s)
  const { events } = dispatch(s, command)
  expect(s).toEqual(before)
  expect(events).toEqual([{ t: 'err', msg: expect.any(String) }])
}

it('без награды нельзя повысить характеристику или получить черту', () => {
  const s = hero()
  rejected(s, { type: 'applyASI', args: ['str'] })
  rejected(s, { type: 'applyFeat', args: ['tough'] })
})

it('распределение проверяется целиком до изменения характеристик и HP', () => {
  const s = hero()
  s.asiLeft = 1
  s.stats.str = 20
  const invalid: Record<string, number>[] = [
    {},
    { str: 1 },
    { str: 3 },
    { str: 1, luck: 1 },
    { str: -1, dex: 3 },
    { str: 0.5, dex: 1.5 },
    { str: NaN },
    { str: Infinity },
    { str: 1, constructor: 1 },
  ]
  for (const pick of invalid) rejected(s, { type: 'applyASI', args: [pick] })
})

it('распределение из интерфейса и старые команды расходуют по одной награде', () => {
  const s = hero()
  const { hp, maxHp } = s
  s.asiLeft = 3
  s.stats.str = 19
  const pick = Object.assign(Object.create(null), { str: 1, dex: 1 })
  Engine.applyASI(s, pick)
  Engine.applyASI(s, 'dex', 'wis')
  Engine.applyASI(s, 'str')
  expect(s).toMatchObject({
    asiLeft: 0,
    hp: hp + 4,
    maxHp: maxHp + 4,
    stats: { str: 20, dex: fighter.stats.dex + 2, wis: fighter.stats.wis + 1 },
  })
  rejected(s, { type: 'applyASI', args: ['str'] })
  expect(parseRun(s)).toEqual(s)
})

it('повторная или запрещённая черта сохраняет право выбора', () => {
  const s = hero()
  s.pendingFeat = true
  s.feats = ['alert']
  for (const id of ['alert', 'keen_caster', 'constructor', 'unknown'])
    rejected(s, { type: 'applyFeat', args: [id] })
  const hp = s.maxHp
  Engine.applyFeat(s, 'tough')
  expect(s.maxHp).toBe(hp + 2 * s.level)
  expect(s.pendingFeat).toBe(false)
  rejected(s, { type: 'applyFeat', args: ['tough'] })
})

it('старое сохранение с исчерпанным выбором конвертирует награду ровно один раз', () => {
  const s = hero()
  s.pendingFeat = true
  s.feats = Object.keys(FEATS).filter((id) => !Engine.featClassLock(s, id))
  restore(s)
  restore(s)
  expect(s).toMatchObject({ pendingFeat: false, asiLeft: 1 })
  rejected(s, { type: 'applyFeat', args: ['tough'] })
})

it('погибший персонаж не может восстановить хиты наградами', () => {
  const s = hero()
  s.phase = 'dead'
  s.hp = 0
  s.asiLeft = 1
  s.pendingFeat = true
  rejected(s, { type: 'applyASI', args: ['str'] })
  rejected(s, { type: 'applyFeat', args: ['tough'] })
})

it('возложение рук проверяет сумму до списания и передачи хода', () => {
  const s = hero()
  s.cls = 'paladin'
  s.hp = 3
  s.lolLeft = 5
  for (const amount of [-10, 0, 1.5, NaN, Infinity, 6])
    rejected(s, { type: 'useAbility', args: ['layonhands', { amount }] })
  Engine.useAbility(s, 'layonhands', { amount: 2 })
  expect(s).toMatchObject({ hp: 5, lolLeft: 3 })
  expect(Engine.isHeroTurn(s)).toBe(false)
})
