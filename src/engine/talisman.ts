import { clearAfflictions, endCombatEffects } from './effects'
import type { GameEvent, GameState } from './types'
import { lg } from './character'
import { newItem } from './items'
import { floorOf } from './dungeon'

export function grantTalisman(state: GameState, evs: GameEvent[]) {
  if (state.inv.some((i) => i.kind === 'talisman')) {
    lg(state, 'Второй Талисман бессмертия рассыпался прахом — в сумке уже есть свой.', 'sys')
    evs.push({ t: 'fxnote', target: 'hero', text: 'Дубль талисмана сгорел' })
    return
  }
  const it = newItem(state, 'talisman', 'immortal', 0)
  state.inv.push(it)
  lg(state, 'Босс оставил Талисман бессмертия! При гибели он воскресит героя — лишь раз.', 'loot')
  evs.push({ t: 'loot', item: it, from: 'босс' })
}
export function tryTalismanRevive(state: GameState, evs: GameEvent[]) {
  const idx = state.inv.findIndex((i) => i.kind === 'talisman')
  if (idx < 0) return false
  state.inv.splice(idx, 1) // талисман сгорает
  state.hp = state.maxHp
  if (state.section?.active || state.room > 1) endCombatEffects(state)
  else clearAfflictions(state.fx) // В первом зале бой продолжается.
  if (state.section && state.section.active) {
    state.enemies = []
    state.turnQueue = []
    state.turnIdx = 0
    state.chestOpened = true
    state.fountainUsed = true
    state.merchant = null
    if (state.section.idx > 1) {
      state.section.idx -= 1
      state.phase = 'explore'
      state.roomCleared = true
      lg(
        state,
        '☥ Талисман бессмертия вспыхивает золотом — ' +
          state.name +
          ' отступает в предыдущую комнату коридора. Талисман рассыпается прахом.',
        'levelup',
      )
    } else {
      state.section = null
      state.phase = 'explore'
      state.roomType = 'three_doors'
      state.roomCleared = true
      lg(
        state,
        '☥ Талисман бессмертия вспыхивает золотом — ' +
          state.name +
          ' возвращается в зал трёх дверей. Талисман рассыпается прахом.',
        'levelup',
      )
    }
    evs.push({ t: 'revive', room: state.room, hp: state.hp, inCombat: false })
    return true
  }
  const deathRoom = state.room
  if (deathRoom <= 1) {
    lg(
      state,
      '☥ Талисман бессмертия вспыхивает золотом — ' +
        state.name +
        ' восстаёт из небытия прямо посреди боя! Твари остаются и продолжают атаковать. Талисман рассыпается прахом.',
      'levelup',
    )
  } else {
    if (state.enemies.some((e) => e.alive)) state.fleeStash = { room: deathRoom, enemies: state.enemies }
    state.room -= 1
    state.floor = floorOf(state.room)
    state.phase = 'explore'
    state.roomCleared = true
    state.enemies = []
    state.turnQueue = []
    state.turnIdx = 0
    state.roomType = 'combat' // нейтральное убежище: без лута, фонтана и торговца (как при побеге)
    state.roomCursed = false // убежище не проклято (проклятая комната — в stash)
    state.chestOpened = true
    state.fountainUsed = true
    state.merchant = null
    lg(
      state,
      '☥ Талисман бессмертия вспыхивает золотом — ' +
        state.name +
        ' восстаёт из небытия и отступает в предыдущий зал. Талисман рассыпается прахом.',
      'levelup',
    )
  }
  evs.push({ t: 'revive', room: state.room, hp: state.hp, inCombat: state.phase === 'combat' })
  return true
}
