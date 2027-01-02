import { it, expect } from 'vitest'
import { dispatch, type Command } from '../../src/engine/dispatch'
import { parseRun } from '../../src/persistence/schema'
import { newGame } from '../../src/engine/creation'
import { roomDef } from '../../src/engine/dungeon'
import { restCooldown } from '../../src/engine/rest'
import fighter from '../fixtures/fighter.json'

function room(roomType: string) {
  const s = parseRun(structuredClone(fighter))
  s.phase = 'explore'
  s.roomType = roomType
  s.enemies = []
  s.turnQueue = []
  s.chestOpened = false
  s.fountainUsed = false
  return s
}

function reject(s: ReturnType<typeof room>, command: Command) {
  const before = structuredClone(s)
  expect(dispatch(s, command).events, command.type).toMatchObject([{ t: 'err' }])
  expect(s, command.type).toEqual(before)
}

it('не даёт пропустить бой, уйти в город или получить добычу чужой комнаты', () => {
  const s = parseRun(structuredClone(fighter))
  const commands: Command[] = [
    { type: 'advance', args: [] },
    { type: 'enterRoom', args: [] },
    { type: 'tavernEnter', args: [] },
    { type: 'jumpToFloor', args: [20] },
    { type: 'toCity', args: [] },
    { type: 'openChest', args: [] },
    { type: 'useFountain', args: [] },
    { type: 'openVaultChest', args: [] },
    { type: 'shortRest', args: [] },
  ]
  for (const c of commands) reject(s, c)
  const safe = room('merchant')
  for (const c of commands.slice(1, -1)) reject(safe, c)
})

it('не меняет журнал при повторном входе в коридор с ключом', () => {
  const s = room('three_doors')
  s.inv.push({ uid: ++s.uidSeq, kind: 'key', id: 'silverkey', plus: 0 })
  reject(s, { type: 'enterSection', args: [] })
})

it('не расходует второй бросок на открытый сундук и не повторяет победу', () => {
  const s = room('chest')
  expect(dispatch(s, { type: 'openChest', args: [] }).events.at(-1)?.t).toBe('gold')
  reject(s, { type: 'openChest', args: [] })
  s.roomType = 'vault'
  s.dragonSlain = true
  s.vaultLeft = 3
  for (const n of [1, 2, 3]) {
    const { events } = dispatch(s, { type: 'openVaultChest', args: [] })
    expect(events.filter((e) => e.t === 'victoryModal')).toHaveLength(n === 3 ? 1 : 0)
    expect(s.vaultChests).toBe(n)
  }
  reject(s, { type: 'openVaultChest', args: [] })
})

it('фонтан восстанавливает привал один раз, вне боя', () => {
  const s = room('sanctuary')
  s.lastRestRoom = s.room
  expect(restCooldown(s)).toBeGreaterThan(0)
  reject(s, { type: 'shortRest', args: [] })
  expect(dispatch(s, { type: 'useFountain', args: [] }).events.some((e) => e.t === 'longrest')).toBe(true)
  expect(restCooldown(s)).toBe(0)
  reject(s, { type: 'useFountain', args: [] })
})

it('из таверны доступны только открытые этажи из списка', () => {
  const s = room('sanctuary')
  s.floor = 20
  s.deepestFloor = 25
  dispatch(s, { type: 'tavernEnter', args: [] })
  for (const n of [NaN, Infinity, -5, 20.5, 23, 30]) reject(s, { type: 'jumpToFloor', args: [n] })
  expect(dispatch(s, { type: 'jumpToFloor', args: [25] }).events[0]).toMatchObject({ t: 'jump', floor: 25 })
})

it('алтарь не принимает другой вид ставки, не снимает снаряжение и не расходует бросок', () => {
  const s = room('slot')
  s.section = { active: true, idx: 2, len: 4, keyTaken: false, slotIdx: 2, slotBet: 20 }
  s.gold = 20
  reject(s, { type: 'slotSpinItem', args: ['weapon'] })
  s.gold = 19
  reject(s, { type: 'slotSpinGold', args: [] })
  reject(s, { type: 'slotSpinItem', args: ['missing'] })
  s.section.slotBet = 0
  reject(s, { type: 'slotSpinGold', args: [] })
})

it.each([
  { seed: 9, type: 'fountain' },
  { seed: 13, type: 'chest' },
])('комната $type заменяется боем только на старте похода, без повторного броска', ({ seed, type }) => {
  const start = newGame({ cls: 'fighter', gender: 'm', name: 'Воин', stats: fighter.stats, seed })
  const first = structuredClone(start)
  const second = structuredClone(start)
  expect(roomDef(first, 1).type).toBe('combat')
  expect(roomDef(second, 2).type).toBe(type)
  expect(roomDef(structuredClone(start), 11).type).toBe(type)
  expect(first.seed).toBe(second.seed)

  const { events } = dispatch(start, { type: 'enterRoom', args: [] })
  expect(events[0]).toMatchObject({ t: 'room', room: 1, type: 'combat' })
  expect(start.phase).toBe('combat')
  expect(start.enemies.length).toBeGreaterThan(0)
})
