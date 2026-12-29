import { it, expect, vi } from 'vitest'
import { gsap } from 'gsap'
import { Playback } from '../../src/renderer/playback'
import { Engine } from '../../src/engine/rules'
import { spellOptions, abilityOptions } from '../../src/ui/combatOptions'
import { travelPlan } from '../../src/renderer/travel'
import fighter from '../fixtures/fighter.json'

it('sizes strides and travel time to the actor without changing timing on a mirrored stage', () => {
  const short = travelPlan(50, 100, false)
  const long = travelPlan(300, 100, false)
  expect(travelPlan(-600, 200, false)).toEqual(long)
  expect(long.cycles).toBeGreaterThan(short.cycles)
  expect(long.ms).toBeGreaterThan(short.ms)
  expect(travelPlan(-300, 100, true).ms).toBeLessThan(long.ms)
  expect(travelPlan(10000, 0, false).ms).toBeLessThan(800)
  expect(travelPlan(0, 100, false).strength).toBe(0)
})

it('offers only learned circles and supports upcasting, bonus rules and blocked exits', () => {
  const s = Engine.newGame({ cls: 'sorcerer', name: 'Nara', stats: fighter.stats, seed: 207, gender: 'f' })
  const note = (id: string) => spellOptions(s).find((f) => f.id === id)?.note
  expect(note('fireball')).toBeUndefined()
  s.level = 5
  s.slotsUsed = [4, 3, 1]
  expect(note('shield')).toBe('')
  s.bonusUsed = true
  expect(note('shield')).toBeTruthy()
  expect(note('burninghands')).toBe('')
  expect(note('mistystep')).toBeTruthy()
  s.slotsUsed[2] = 2
  expect(note('burninghands')).toBeTruthy()
  expect(note('firebolt')).toBe('')
  s.cast2Offered = true
  expect(note('firebolt')).toBeTruthy()
})
it('uses class features for rogue, bard and paladin, including passive reactions and smite', () => {
  for (const cls of ['rogue', 'bard', 'paladin'] as const) {
    const s = Engine.newGame({ cls, name: 'Nara', stats: fighter.stats, seed: 208, gender: 'm' })
    s.level = 5
    const options = abilityOptions(s, true)
    const action = (id: string) => options.find((f) => f.id === id)
    if (cls === 'rogue') {
      expect(action('hide')?.note).toBe('')
      expect(action('sneak')).toBeUndefined()
      expect(action('uncanny')?.note).toBeTruthy()
    } else if (cls === 'bard') {
      expect(action('inspiration')?.badge).toBe(String(s.biLeft))
      expect(action('cuttingwords')?.note).toBeTruthy()
    } else {
      expect(action('smite')?.pressed).toBe(true)
      s.slotsUsed = [4, 2, 0]
      expect(abilityOptions(s, false).find((f) => f.id === 'smite')?.note).toBeTruthy()
    }
  }
})

it('continues an active walk after a long render stall without skipping the remaining frames', async () => {
  vi.useFakeTimers()
  const actor = { x: 0 }
  const playback = new Playback()
  const positions: number[] = []
  const ticker = vi.spyOn(gsap.ticker, 'add').mockImplementation((callback) => callback)
  try {
    const trip = playback.tween(actor, 200, 400, () => positions.push(actor.x))
    const step = ticker.mock.calls[0][0]
    for (let i = 1; i <= 10; i++) {
      const delay = i === 2 ? 1500 : 240
      await vi.advanceTimersByTimeAsync(delay)
      const now = performance.now()
      step(now / 1000, delay, i, now)
      if (i < 10) expect(actor.x).toBeLessThan(200)
    }
    await trip
    expect(positions).toHaveLength(10)
    expect(positions.at(-1)).toBe(200)
    expect(positions.every((p, i) => p > (positions[i - 1] ?? 0) && p - (positions[i - 1] ?? 0) < 33)).toBe(
      true,
    )
  } finally {
    playback.cancel()
    ticker.mockRestore()
    vi.useRealTimers()
  }
})
