import { expect, it } from 'vitest'
import { dispatch } from '../../src/engine/dispatch'
import { discoveryIn } from '../../src/engine/roomRules'
import { parseRun } from '../../src/persistence/schema'
import { roomView } from '../../src/ui/roomView'
import fighter from '../fixtures/fighter.json'

function room(n: number) {
  return parseRun({
    ...structuredClone(fighter),
    phase: 'explore',
    room: n,
    roomCleared: true,
    chestOpened: false,
    enemies: [],
    turnQueue: [],
    hp: 10,
  })
}
function search(s: ReturnType<typeof room>, mode: 'open' | 'salvage' = 'open') {
  return dispatch(s, { type: 'searchRoom', args: [mode] }).events
}

it('находки не появляются в бою, убежище, коридоре и особых комнатах. Отказ не меняет поход', () => {
  for (const patch of [
    { phase: 'combat' as const },
    { room: 0 },
    { room: 2 },
    { roomCleared: false },
    { chestOpened: true },
    { fleeStash: { room: 2, enemies: [] } },
    { section: { active: true, idx: 1, len: 3, keyTaken: false } },
    ...['boss', 'fountain', 'chest', 'secret', 'sanctuary', 'vault', 'merchant'].map((roomType) => ({
      roomType,
    })),
  ]) {
    const s = { ...room(1), ...patch }
    const before = structuredClone(s)
    expect(roomView(s).find).toBeUndefined()
    expect(search(s)).toMatchObject([{ t: 'err' }])
    expect(s).toEqual(before)
  }
  const s = room(1),
    before = structuredClone(s)
  expect(search(s, 'salvage')).toMatchObject([{ t: 'err' }])
  expect(s).toEqual(before)
})
it('старая версия похода получает по одной находке за комнату с учётом возвратов и сохранения', () => {
  let s = room(1)
  for (const [n, kind] of [
    [1, 'barrel'],
    [3, 'cache'],
    [5, 'tomb'],
  ] as const) {
    s.room = n
    const before = structuredClone(s)
    expect(roomView(s).find?.kind).toBe(kind)
    expect(s).toEqual(before)
    const reward = search(s).find((e) => e.t === 'gold')!
    expect(s.gold - before.gold).toBe(reward.amt)
    expect(s.goldEarned - before.goldEarned).toBe(reward.amt)
  }
  s = parseRun(JSON.parse(JSON.stringify(s)))
  for (const n of [1, 3, 5]) {
    s.room = n
    expect(roomView(s).buttons).toHaveLength(0)
    const before = structuredClone(s)
    expect(search(s)).toMatchObject([{ t: 'err' }])
    expect(s).toEqual(before)
  }
})
it('позолота исключает вскрытие и не расходует кубики', () => {
  const s = room(5)
  const { seed, gold, hp } = s
  expect(search(s, 'salvage')).toMatchObject([
    { t: 'discovery', mode: 'salvage' },
    { t: 'gold', amt: 2 },
  ])
  expect(s).toMatchObject({ seed, gold: gold + 2, hp })
  expect(discoveryIn(parseRun(s))?.spent).toBe('salvage')
  expect(search(s)).toMatchObject([{ t: 'err' }])
})
it('игла использует спасбросок Ловкости, наносит урон только при провале и оставляет последний хит', () => {
  for (const [dex, hp, after] of [
    [40, 10, 10],
    [1, 10, 7],
    [1, 2, 1],
    [1, 1, 1],
  ]) {
    const s = room(5)
    s.hp = hp
    s.stats.dex = dex
    s.seed = 7
    const events = search(s)
    expect(events[0]).toMatchObject({ t: 'save', ab: 'dex', dc: 12, ok: dex === 40 })
    expect(events[1]).toMatchObject({ t: 'discovery', failed: dex === 1 })
    expect(s.hp).toBe(after)
    expect(events.some((e) => e.t === 'dmg')).toBe(hp !== after)
    expect(events.at(-1)?.t).toBe('gold')
    expect(s.phase).toBe('explore')
  }
})
