import type { Command } from '../engine/dispatch'
import type { GameEvent, GameState, Item } from '../engine/types'
import { itemName } from '../engine/items'
import { togglePopup } from './Popup'
import { wagerRows } from './popupView'
import type { ActivateRoom } from './roomView'
import type { Invocation } from './techniques'

export type PresentationEvent =
  | GameEvent
  | Invocation
  | { t: 'camp' | 'spring' }
  | { t: 'treasure'; anchor: SVGElement; item?: Item; title: string }

// В коридоре движок объявляет реплику до входа. На сцене сначала нужен её автор.
export function presentationOrder(events: PresentationEvent[]) {
  // Если оставшиеся удары этой же команды добили босса, обещать его следующий ход уже нельзя.
  if (events.some((e) => e.t === 'fury'))
    events = events.filter((e) => e.t !== 'fury' || !events.some((d) => d.t === 'die' && d.uid === e.uid))
  const i = events.findIndex((e) => e.t === 'sectionRoom' && e.type === 'miniboss')
  const cue = events[i - 1]
  if (cue?.t !== 'bossTaunt' && cue?.t !== 'bossVoice') return events
  return [...events.slice(0, i - 1), events[i], cue, ...events.slice(i + 1)]
}
export function treasurePreview(events: GameEvent[]) {
  const items: Item[] = []
  let gold = 0
  for (const event of events) {
    if (event.t === 'loot') items.push(event.item)
    if (event.t === 'gold') gold += event.amt
  }
  const item =
    items.find((it) => it.kind === 'key') ??
    items.find((it) => it.rarity === 'unique') ??
    items.find((it) => it.rarity === 'rare') ??
    items[0]
  if (!item && !gold) return
  return { item, title: item ? itemName(item) : '+' + gold + ' 🪙' }
}

interface RoomHost {
  state: () => GameState
  busy: () => boolean
  run: (command: Command, after?: () => void, preview?: (events: GameEvent[]) => PresentationEvent[]) => void
  redraw: () => void
  shop: () => void
  tavern: () => void
  inventory: () => void
  shortRest: () => void
  toast: (msg: string) => void
}

export function roomActions(host: RoomHost): ActivateRoom {
  const { run, redraw } = host
  return (action, anchor) => {
    if (host.busy() || host.state().phase !== 'explore') return
    switch (action) {
      case 'inventory':
      case 'shop':
      case 'tavern':
      case 'shortRest':
        return host[action]()
      case 'wager': {
        const rows = wagerRows(host.state(), (slot) => run({ type: 'slotSpinItem', args: [slot] }, redraw))
        if (!rows.length) return host.toast('Нечем ставиться.')
        return togglePopup(anchor, 'slotbet', rows)
      }
      case 'search':
      case 'salvage':
        return run({ type: 'searchRoom', args: [action === 'search' ? 'open' : 'salvage'] })
      case 'useFountain':
        return run({ type: action, args: [] }, redraw, (events) =>
          events.some((e) => e.t === 'longrest') ? [{ t: 'spring' }, ...events] : events,
        )
      case 'openChest':
      case 'openSectionChest':
      case 'openVaultChest': {
        const container = anchor.closest('.prop-wrap') ?? document.getElementById('sc-prop')
        const sprite = container?.querySelector<SVGElement>('.prop-sp:not(.opened)')
        return run({ type: action, args: [] }, redraw, (events) => {
          const reward = treasurePreview(events)
          return sprite && reward ? [{ t: 'treasure', anchor: sprite, ...reward }, ...events] : events
        })
      }
      case 'slotSpinGold':
      case 'sectionExit':
        return run({ type: action, args: [] }, redraw)
      case 'enterSection':
      case 'advance':
        return run({ type: action, args: [] })
    }
  }
}
