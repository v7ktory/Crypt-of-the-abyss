import { lg } from './character'
import { applyDamageToHero } from './damage'
import { ri } from './dice'
import { discoveryIn } from './roomRules'
import { heroSaveRoll } from './savingThrows'
import type { GameEvent, GameState } from './types'

export function searchRoom(state: GameState, mode: 'open' | 'salvage'): GameEvent[] {
  const find = discoveryIn(state)
  if (!find || find.spent || (mode !== 'open' && !(mode === 'salvage' && find.trap)))
    return [{ t: 'err', msg: 'Здесь больше нечего искать.' }]

  const events: GameEvent[] = []
  const trap = mode === 'open' ? find.trap : undefined
  const failed = !!trap && !heroSaveRoll(state, 'dex', trap.dc, events, 'Игла саркофага')
  events.push({ t: 'discovery', kind: find.kind, mode, failed })
  if (trap && failed) {
    // Ловушка отравляет, но сама по себе не заканчивает поход.
    const loss = Math.min(trap.damage, state.hp - 1)
    if (loss > 0) applyDamageToHero(state, loss, 'poison', events, { note: 'Игла саркофага' })
    lg(state, 'Ядовитая игла! Потеряно хитов — ' + loss + '.', 'bad')
  }
  const gold = mode === 'salvage' ? find.trap!.salvage : ri(state, find.min, find.max)
  const note = mode === 'salvage' ? 'Позолота саркофага' : find.name
  state.searchedRooms ??= {}
  state.searchedRooms[state.room] = mode
  state.gold += gold
  state.goldEarned += gold
  lg(state, note + ' — +' + gold + ' зол.', 'loot')
  events.push({ t: 'gold', amt: gold, note })
  return events
}
