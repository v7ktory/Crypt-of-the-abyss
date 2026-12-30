import type { GameEvent, GameState } from './types'
import { lg } from './character'
import { isHeroTurn, advanceTurn } from './combat'
import { floorOf } from './dungeon'
import { endCombatEffects } from './effects'

// ─── действия героя в бою ───
export function heroTurnError(state: GameState) {
  if (state.phase !== 'combat') return 'Сейчас не бой.'
  if (!isHeroTurn(state)) return 'Сейчас не ваш ход.'
  if (state.fx.paralysis > 0 || state.fx.charm > 0) return 'Вы не можете действовать.'
  return null
}

export function guardHeroTurn(state: GameState, evs: GameEvent[]) {
  const msg = heroTurnError(state)
  if (!msg) return true
  evs.push({ t: 'err', msg })
  return false
}

// Пока чародей выбирает второе заклинание, доступны только магия и отказ.
export function guardStandardAction(state: GameState, evs: GameEvent[]) {
  if (!guardHeroTurn(state, evs)) return false
  if (!state.cast2Offered) return true
  evs.push({
    t: 'err',
    msg: 'Предложение второго заклинания висит: сотворите второе заклинание (1 очко колдовства) или завершите ход — отказ не тратит очко.',
  })
  return false
}

export function pickTarget(state: GameState, uid: number | null | undefined) {
  if (uid == null) {
    const cur = state.enemies.find((e) => e.uid === state.target && e.alive)
    if (cur) return cur
    return state.enemies.find((e) => e.alive) ?? null
  }
  return state.enemies.find((e) => e.uid === uid && e.alive) || null
}
// после действия героя: «Всплеск действий» оставляет ход, иначе — передача хода
export function afterHeroAction(state: GameState, evs: GameEvent[]) {
  if (state.extraAction) {
    state.extraAction = false
    lg(state, 'Всплеск действий: дополнительное действие!', 'sys')
    evs.push({ t: 'extraTurn' })
    return
  }
  advanceTurn(state, evs)
}

export function retreatError(state: GameState, misty = false) {
  if (state.section?.active)
    return 'Из секции нет выхода: коридор односторонний. Сражайтесь или используйте Талисман.'
  if (state.room <= 1)
    return misty
      ? 'Отступать некуда: за спиной вход в склеп. В первой комнате Туманный шаг не находит выхода.'
      : 'Отступать некуда: за спиной вход в склеп. Из первой комнаты сбежать нельзя.'
  return null
}

export function fleeSuccess(state: GameState, evs: GameEvent[], txt?: string) {
  state.fleeStash = { room: state.room, enemies: state.enemies }
  state.room -= 1 // отход в предыдущий зал
  state.floor = floorOf(state.room)
  state.phase = 'explore'
  state.roomCleared = true
  state.enemies = []
  state.turnQueue = []
  state.turnIdx = 0
  endCombatEffects(state)
  state.roomType = 'combat' // нейтральное убежище: без лута, фонтана и торговца
  state.roomCursed = false // убежище не проклято (проклятая комната — в stash)
  state.chestOpened = true
  state.fountainUsed = true
  state.merchant = null
  evs.push({ t: 'fled', room: state.room })
  if (txt) lg(state, txt, 'sys')
  lg(
    state,
    'Твари не стали бежать в догонку — но при возвращении встретят вас снова: их раны не зажили.',
    'info',
  )
}
