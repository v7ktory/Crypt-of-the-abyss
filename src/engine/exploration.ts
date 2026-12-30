import type { GameEvent, GameState } from './types'
import { THREE_DOORS } from './data'
import { lg } from './character'
import { enterRoom } from './roomEntry'
import { sectionAdvance } from './sections'

export function advance(state: GameState): GameEvent[] {
  if (state.phase !== 'explore') return [{ t: 'err', msg: 'Сейчас нельзя перейти в другую комнату.' }]
  if (state.section && state.section.active) return sectionAdvance(state) // «Идти дальше» в секции
  if (state.roomType === 'three_doors') return passThreeDoors(state) // …в зале трёх дверей
  return enterRoom(state)
}

// запертая дверь зала трёх дверей: с ключом — проход (ключ сгорает), room+1; без — «Дверь заперта»
export function passThreeDoors(state: GameState): GameEvent[] {
  const evs: GameEvent[] = []
  if (state.phase !== 'explore' || state.roomType !== 'three_doors')
    return [{ t: 'err', msg: 'Здесь нет такой двери.' }]
  const ki = state.inv.findIndex((i) => i.kind === 'key')
  if (ki < 0) {
    lg(state, THREE_DOORS.locked, 'bad')
    evs.push({ t: 'doorLocked' })
    return evs
  }
  state.inv.splice(ki, 1)
  lg(state, THREE_DOORS.pass, 'sys')
  evs.push({ t: 'doorPass' })
  evs.push.apply(evs, enterRoom(state))
  return evs
}
