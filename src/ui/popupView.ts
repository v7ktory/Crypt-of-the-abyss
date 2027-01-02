import { EQ_SLOTS } from '../engine/items'
import { Engine } from '../engine/rules'
import type { GameState } from '../engine/types'
import type { CombatOption } from './combatOptions'
import { labels } from './itemView'

export interface PopupRow {
  label: string
  desc?: string
  tag?: string
  disabled?: boolean
  activate?: () => void
}

export interface PopupModel {
  kind: 'abilities' | 'item' | 'enemy' | 'slotbet'
  anchor: HTMLElement
  rows: PopupRow[]
}

export function abilityRows(abilities: CombatOption[], useAbility: (id: string) => void): PopupRow[] {
  const tags: Record<string, string> = { bonus: 'БОНУС', free: 'БЕСПЛАТНО', reaction: 'РЕАКЦИЯ' }
  return abilities
    .filter((f) => f.id !== 'smite')
    .map(({ id, name, note, act, desc }) => ({
      label: note ? name + ' · ' + note : name,
      tag: tags[act] ?? 'ДЕЙСТВИЕ',
      desc,
      disabled: !!note,
      activate: () => useAbility(id),
    }))
}

// У одинаковых зелий могут быть разные UID. Сохраняем порядок внутри каждого вида.
export function itemRows(
  s: GameState,
  drink: (uid: number) => void,
  read: (uid: number) => void,
): PopupRow[] {
  const rows: PopupRow[] = []
  for (const kind of ['potion', 'scroll']) {
    const potion = kind === 'potion'
    for (const item of s.inv) {
      if (item.kind !== kind) continue
      const { uid } = item
      rows.push({
        label: Engine.itemName(item),
        desc: Engine.itemDesc(item),
        tag: potion ? 'БОНУС' : 'ДЕЙСТВИЕ',
        disabled: potion && s.bonusUsed,
        activate: () => (potion ? drink(uid) : read(uid)),
      })
    }
  }
  if (!rows.length)
    rows.push({
      label: 'Зелий и свитков нет',
      desc: 'Зелья и свитки падают с врагов и продаются у торговца.',
    })
  return rows
}

export function wagerSlots(s: GameState) {
  return Object.keys(EQ_SLOTS).filter((slot) => s.eq[slot] != null)
}

export function wagerRows(s: GameState, bet: (slot: string) => void): PopupRow[] {
  const rows: PopupRow[] = []
  for (const slot of wagerSlots(s)) {
    const item = s.inv.find((i) => i.uid === s.eq[slot])
    if (!item) continue
    rows.push({
      label: '🎲 ' + Engine.itemName(item),
      tag: 'ставка · ' + labels[slot],
      desc: 'При возврате или удвоении вы сохраните предмет. Призовое снаряжение заменит его. При любом другом исходе вы потеряете ставку.',
      activate: () => bet(slot),
    })
  }
  return rows
}
