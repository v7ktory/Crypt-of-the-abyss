import { parseRun } from '../../src/persistence/schema'
import { it, expect, vi } from 'vitest'
import { createHash } from 'node:crypto'
import { Engine } from '../../src/engine/rules'
import { replay } from '../fixtures/trace'
import traces from '../fixtures/legacy.json'
// В b23cf0b нет второй фазы. Здесь сверяем все старые ходы с исходным набором
// атак. Те же походы с реальным каталогом проверяет fury.test.ts.
vi.mock('../../src/content/fury', () => ({ FURY: {} }))
for (const { cls, seed, gender, room, steps } of traces) {
  it(`b23cf0b ${cls}/${gender} seed ${seed} after room ${room}`, () => {
    const results = replay(Engine, cls, seed, room, gender)
    expect(results.length).toBe(steps.length)
    results.forEach(({ seed, events, save }, i) => {
      const run = JSON.parse(save)
      if (run.phase !== 'dead') expect(parseRun(run)).toEqual(run)
      const payload = JSON.stringify(events, (key, value) =>
        (key === 'dice' && Array.isArray(value)) || ['before', 'preview', 'deflected'].includes(key)
          ? undefined
          : value,
      )
      expect(
        [
          seed,
          events.map((event: { t: string }) => event.t).join(' '),
          createHash('sha256')
            .update(save + payload)
            .digest('hex'),
        ],
        'transition ' + i,
      ).toEqual(steps[i])
    })
  })
}
