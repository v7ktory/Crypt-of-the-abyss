import { expect, it } from 'vitest'
import { gainXP } from '../../src/engine/character'
import { FEATS, xpForLevel } from '../../src/engine/data'
import { dispatch } from '../../src/engine/dispatch'
import { Engine } from '../../src/engine/rules'
import type { GameEvent } from '../../src/engine/types'
import { levelView } from '../../src/ui/levelView'
import fighter from '../fixtures/fighter.json'

function hero() {
  return Engine.newGame({ cls: 'fighter', name: 'Нара', gender: 'f', stats: fighter.stats, seed: 36 })
}

it('связывает выбор с уровнем без разбора текста награды', () => {
  const s = hero()
  const events: GameEvent[] = []
  gainXP(s, xpForLevel(5), events)
  const steps = []
  for (const event of events) {
    if (event.t !== 'levelup') continue
    const view = levelView(s, { ...event, gains: ['Награда'] })!
    steps.push([view.level, view.kind])
    if (view.kind === 'asi') dispatch(s, { type: 'applyASI', args: [{ dex: 1, wis: 1 }] })
    if (view.kind === 'feat') dispatch(s, { type: 'applyFeat', args: ['tough'] })
  }
  expect(steps).toEqual([
    [2, 'asi'],
    [3, 'info'],
    [4, 'feat'],
    [5, 'info'],
    [6, 'asi'],
  ])
  expect(levelView(s)).toBeNull()
})

it('после загрузки сохраняет остаток очков и исключает взятые черты', () => {
  const s = hero()
  s.pendingFeat = true
  s.feats = ['alert']
  s.asiLeft = 1
  const before = structuredClone(s)
  const view = levelView(s)
  if (view?.kind !== 'feat') throw new Error('Нет окна черт')
  expect(view.feats.some((f) => f.id === 'alert')).toBe(false)
  expect(view.feats.find((f) => f.id === 'keen_caster')?.lock).toContain('Воин')
  expect(view.feats.find((f) => f.id === 'tough')?.lock).toBe('')
  expect(s).toEqual(before)
  dispatch(s, { type: 'applyFeat', args: ['tough'] })
  expect(levelView(s)?.kind).toBe('asi')
  s.phase = 'dead'
  expect(levelView(s)).toBeNull()
})

it('заменяет выбор исчерпанных черт улучшением характеристик на четвёртом уровне', () => {
  const s = hero()
  s.level = 3
  s.feats = Object.keys(FEATS).filter((id) => !Engine.featClassLock(s, id))
  const events: GameEvent[] = []
  gainXP(s, xpForLevel(3), events)
  const event = events.find((e) => e.t === 'levelup')
  expect(event?.level).toBe(4)
  expect(levelView(s, event)?.kind).toBe('asi')
  expect(s.asiLeft).toBe(1)
})
