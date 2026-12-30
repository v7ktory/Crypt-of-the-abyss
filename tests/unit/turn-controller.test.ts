import { expect, it, vi } from 'vitest'
import { parseRun } from '../../src/persistence/schema'
import { turnController } from '../../src/ui/turnController'
import fighter from '../fixtures/fighter.json'

it('воспроизводит урон по шагам и обновляет все панели один раз за серию событий', async () => {
  const state = parseRun(structuredClone(fighter))
  const finalHp = state.hp
  const health: number[] = []
  const refresh = vi.fn()
  const playOne = vi.fn(async () => {
    expect(turns.busy()).toBe(true)
    expect(refresh).not.toHaveBeenCalled()
    expect(turns.issue({ type: 'toggleCast', args: [!state.cast2On] })).toEqual([])
  })
  const turns = turnController({
    state: () => state,
    refresh,
    playOne,
    renderHero: () => {
      health.push(turns.hp())
    },
    updateActions: vi.fn(),
    reward: vi.fn(),
    save: vi.fn(),
  })
  const before = structuredClone(state)
  await turns.playAll([
    { t: 'dmg', target: 'hero', amt: 4, hp: 3 },
    { t: 'dmg', target: state.enemies[0].uid, amt: 1, hp: 1 },
    { t: 'heal', target: 'hero', amt: 2, hp: 5 },
    { t: 'gold', amt: 4 },
  ])
  expect(health).toEqual([3, 5])
  expect(playOne).toHaveBeenCalledTimes(4)
  expect(refresh).toHaveBeenCalledTimes(1)
  expect(turns.busy()).toBe(false)
  expect(turns.hp()).toBe(finalHp)
  expect(state).toEqual(before)
})
