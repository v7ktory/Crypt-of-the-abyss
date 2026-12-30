import { combatStats } from './heroView'
import { EQ_SLOTS } from '../engine/items'
import { Engine } from '../engine/rules'
import type { GameState, Gear, Item } from '../engine/types'

export const icons: Record<string, string> = {
  weapon: '⚔️',
  armor: '🥋',
  shield: '🛡️',
  potion: '🧪',
  scroll: '📜',
  cloak: '🧥',
  ring: '💍',
  talisman: '🧿',
  key: '🗝️',
}
export const labels: Record<string, string> = {
  weapon: 'Оружие',
  armor: 'Доспех',
  shield: 'Щит',
  cloak: 'Плащ',
  ring: 'Кольцо',
  potion: 'Зелье',
  scroll: 'Свиток',
  key: 'Ключ',
  talisman: 'Талисман',
}
export const rarity = (it?: Gear) => (it?.rarity ? 'rar-' + it.rarity : '')

// Порядок свойств не меняет предмет. UID отдельных экземпляров нужны для продажи и экипировки.
export function groupItems(items: readonly Item[]) {
  const groups = new Map<string, Item[]>()
  for (const it of items) {
    const key = [it.kind, it.id, it.plus || 0, it.rarity ?? '', [...(it.props ?? [])].sort()].join('|')
    const group = groups.get(key)
    if (group) group.push(it)
    else groups.set(key, [it])
  }
  return groups
}

export function heroAppearance(s: GameState) {
  const equipped = (slot: string) => s.inv.find((i) => i.uid === s.eq[slot])
  return {
    key:
      s.cls + (s.gender === 'f' ? '-f' : '') + (s.goldCloak ? '-cloak' : '') + (s.flameBlade ? '-flame' : ''),
    gear: { armor: equipped('armor')?.id, weapon: equipped('weapon')?.id, shield: !!equipped('shield') },
  }
}

export function equipmentView(s: GameState) {
  const equipped = (slot: string) => s.inv.find((i) => i.uid === s.eq[slot])
  return {
    ...heroAppearance(s),
    slots: Object.keys(EQ_SLOTS).map((slot) => {
      const item = equipped(slot)
      return { slot, uid: item?.uid, color: rarity(item), name: item && Engine.itemName(item) }
    }),
    ...combatStats(s),
    combat: s.phase === 'combat',
  }
}
