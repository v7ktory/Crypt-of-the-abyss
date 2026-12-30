import { checkVictory, lg } from './character'
import type { GameEvent, GameState } from './types'
import { LOOT } from './data'
import { ri } from './dice'
import { itemName, gainLootItem, rollLootItem } from './items'

// Сначала все предметы, затем золото. Порядок бросков сохраняет старые походы.
function chestLoot(state: GameState, vault: boolean) {
  const events: GameEvent[] = []
  const n = ri(state, LOOT.chest.items[0], LOOT.chest.items[1])
  for (let i = 0; i < n; i++) {
    const item = rollLootItem(state, 0, true)
    const result = gainLootItem(state, item)
    if (result.converted) {
      events.push({ t: 'gold', amt: result.gold, note: 'сумка полна зелий' })
    } else {
      events.push({ t: 'loot', item, from: vault ? 'сокровищница' : 'сундук' })
      lg(state, (vault ? 'В сундуке сокровищницы: ' : 'В сундуке: ') + itemName(item) + '!', 'loot')
    }
  }
  const gold = ri(state, LOOT.chest.gold[0], LOOT.chest.gold[1])
  state.gold += gold
  state.goldEarned += gold
  events.push({ t: 'gold', amt: gold })
  lg(state, 'Золото: +' + gold + '.', 'loot')
  return events
}

export function openChest(state: GameState): GameEvent[] {
  if (state.phase !== 'explore' || state.roomType !== 'chest')
    return [{ t: 'err', msg: 'Здесь нет сундука.' }]
  if (state.chestOpened) return [{ t: 'err', msg: 'Сундук уже пуст.' }]
  state.chestOpened = true
  return chestLoot(state, false)
}

export function openVaultChest(state: GameState): GameEvent[] {
  if (state.phase !== 'explore' || state.roomType !== 'vault')
    return [{ t: 'err', msg: 'Здесь нет сундуков.' }]
  if (!state.vaultLeft || state.vaultLeft <= 0) return [{ t: 'err', msg: 'Сундуки сокровищницы уже пусты.' }]
  state.vaultLeft -= 1
  state.vaultChests = (state.vaultChests || 0) + 1
  const events = chestLoot(state, true)
  checkVictory(state, events)
  return events
}
