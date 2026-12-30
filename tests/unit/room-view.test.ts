import { expect, it } from 'vitest'
import { parseRun } from '../../src/persistence/schema'
import { roomView } from '../../src/ui/roomView'
import { treasurePreview } from '../../src/ui/roomActions'
import fighter from '../fixtures/fighter.json'

function room(roomType: string) {
  const s = parseRun(structuredClone(fighter))
  s.phase = 'explore'
  s.floor = 20
  s.roomType = roomType
  s.fountainUsed = false
  return s
}

it('сохраняет место выбранного сундука, при загрузке восстанавливает количество из похода v1', () => {
  const s = room('vault')
  s.vaultLeft = 2
  const view = roomView(s, false, [false, false, true])
  expect(view.props.map((p) => p.action)).toEqual([
    'openVaultChest',
    'openVaultChest',
    undefined,
    'useFountain',
  ])
  expect(view.buttons.map((b) => b.action)).toEqual(['openVaultChest', 'useFountain', 'tavern'])
  expect(roomView(s).props[0].style).toContain('opened')
  s.fountainUsed = true
  s.vaultLeft = 0
  const empty = roomView(s)
  expect(empty.props.some((p) => p.action)).toBe(false)
  expect(empty.buttons.map((b) => b.action)).toEqual(['tavern'])
})

it('ключ закрывает вход в коридор, открытая центральная дверь не расходует ключ', () => {
  const s = room('three_doors')
  expect(roomView(s).props[0].action).toBe('enterSection')
  s.inv.push({ uid: ++s.uidSeq, kind: 'key', id: 'silverkey', plus: 0 })
  const before = structuredClone(s)
  const view = roomView(s, true)
  expect(view.props.map((p) => p.action)).toEqual([undefined, undefined, 'advance'])
  expect(view.props[1].sprite).toBe('door_open')
  expect(view.buttons.map((b) => b.action)).toEqual(['tavern'])
  expect(s).toEqual(before)
})

it('алтарь и панель учитывают цену при входе и отсутствие доступных ставок', () => {
  const s = room('slot')
  s.section = { active: true, idx: 2, len: 4, keyTaken: false, slotBet: 20 }
  s.gold = 20
  for (const action of ['slotSpinGold', 'wager', undefined]) {
    const view = roomView(s)
    expect(view.altar?.action).toBe(action)
    expect(view.buttons.map((b) => b.action)).toEqual(action ? [action] : [])
    if (s.gold) s.gold = 0
    else for (const key of Object.keys(s.eq)) s.eq[key] = null
  }
})

it('показывает ключ поверх наград, суммирует только золото и пропускает пустую выдачу', () => {
  const s = room('vault')
  const key = { uid: ++s.uidSeq, kind: 'key' as const, id: 'silverkey', plus: 0 }
  const rare = { ...s.inv[0], rarity: 'rare' as const }
  const unique = { ...s.inv[0], rarity: 'unique' as const }
  const loot = [rare, unique, key].map((item) => ({ t: 'loot' as const, item, from: 'сундук' }))
  expect(treasurePreview(loot)?.item).toBe(key)
  expect(treasurePreview(loot.slice(0, 2))?.item).toBe(unique)
  expect(
    treasurePreview([
      { t: 'gold', amt: 4 },
      { t: 'gold', amt: 6 },
    ])?.title,
  ).toBe('+10 🪙')
  expect(treasurePreview([])).toBeUndefined()
})
