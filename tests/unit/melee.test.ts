import { expect, it, vi } from 'vitest'
import { enemyWeight, meleeTiming, playMelee, weaponWeight } from '../../src/renderer/melee'
import { Playback, playback } from '../../src/renderer/playback'

it('задаёт вес взмаха по оружию и приёму, паузу только при контакте', () => {
  expect(weaponWeight('rapier')).toBe(enemyWeight('thrust'))
  expect(weaponWeight('longsword')).toBe(enemyWeight('cut'))
  expect(weaponWeight('warhammer')).toBe(enemyWeight('crush'))
  const weights = ['light', 'normal', 'heavy'] as const
  expect(weights.map((w) => meleeTiming(w, 'hit').stop)).toEqual([42, 55, 82])
  expect(weights.map((w) => meleeTiming(w, 'crit').stop)).toEqual([115, 115, 115])
  expect(weights.map((w) => meleeTiming(w, 'miss').stop)).toEqual([0, 0, 0])
})

it.each([1, 2.2, 0])('синхронизирует звук, удар и паузу при темпе %s', async (speed) => {
  const calls: string[] = []
  const frames = vi.spyOn(playback, 'frames').mockImplementation(async (ms, draw) => {
    expect(ms).toBeCloseTo(460 / speed)
    for (const p of [0.2, 0.6, 0.8, 0.9, 1]) draw(p)
  })
  const wait = vi.spyOn(playback, 'wait').mockResolvedValue()
  try {
    await playMelee({
      actor: null,
      target: null,
      speed,
      timing: meleeTiming('heavy', 'hit'),
      pose: () => calls.push('pose'),
      swing: () => calls.push('swing'),
      contact: () => calls.push('contact'),
    })
    expect(calls).toEqual(speed ? ['pose', 'swing', 'contact'] : [])
    expect(wait.mock.calls).toEqual(speed ? [[82 / speed]] : [])
  } finally {
    frames.mockRestore()
    wait.mockRestore()
  }
})

it('показывает урон при отходе, завершает отход до следующего удара и не теряет последнее событие', async () => {
  const queue = new Playback()
  const calls: string[] = []
  await queue.play(
    ['atk', 'dmg', 'atk', 'react', 'dmg', 'atk'].map((t) => ({ t })),
    async ({ t }) => {
      calls.push(t)
      if (t === 'atk')
        queue.alongsideNext('dmg', async () => {
          calls.push('retreat')
          await Promise.resolve()
          calls.push('home')
        })
    },
  )
  expect(calls).toEqual([
    'atk',
    'retreat',
    'dmg',
    'home',
    'atk',
    'retreat',
    'home',
    'react',
    'dmg',
    'atk',
    'retreat',
    'home',
  ])
})

it('совмещает падение с отходом, но завершает движение до выдачи награды', async () => {
  const queue = new Playback()
  const calls: string[] = []
  await queue.play(
    ['atk', 'dmg', 'die', 'gold'].map((t) => ({ t })),
    async ({ t }) => {
      calls.push(t)
      if (t === 'atk')
        queue.alongsideNext(
          'dmg',
          async () => {
            calls.push('retreat')
            await Promise.resolve()
            await Promise.resolve()
            calls.push('home')
          },
          'die',
        )
    },
  )
  expect(calls).toEqual(['atk', 'retreat', 'dmg', 'die', 'home', 'gold'])
})
