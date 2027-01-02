import { awaken } from './fury'
import { setConcentration } from './effects'
import { convertExhaustedFeat } from './character'
import { Engine } from './rules'
import type { GameEvent, GameState } from './types'

// Keep the v1 command signatures in one table. Dispatch owns the mutable run.
const actions = {
  playerAttack: Engine.playerAttack,
  useAbility: Engine.useAbility,
  castSpell: Engine.castSpell,
  usePotion: Engine.usePotion,
  useScroll: Engine.useScroll,
  flee: Engine.flee,
  endHeroTurn: Engine.endHeroTurn,
  enemyTurn: Engine.enemyTurn,
  advance: Engine.advance,
  enterRoom(state: GameState): GameEvent[] {
    if (state.room || state.roomType || state.section?.active) return [{ t: 'err', msg: 'Поход уже начат.' }]
    return Engine.enterRoom(state)
  },
  openChest: Engine.openChest,
  openVaultChest: Engine.openVaultChest,
  enterSection: Engine.enterSection,
  openSectionChest: Engine.openSectionChest,
  sectionExit: Engine.sectionExit,
  slotSpinGold: Engine.slotSpinGold,
  slotSpinItem: Engine.slotSpinItem,
  searchRoom: Engine.searchRoom,
  useFountain: Engine.useFountain,
  tavernEnter: Engine.tavernEnter,
  toCity: Engine.toCity,
  jumpToFloor: Engine.jumpToFloor,
  unequipItem: Engine.unequipItem,
  equipItem: Engine.equipItem,
  merchantBuy: Engine.merchantBuy,
  merchantHold: Engine.merchantHold,
  merchantBack: Engine.merchantBack,
  merchantSell: Engine.merchantSell,
  shortRest: Engine.shortRest,
  applyASI: Engine.applyASI,
  applyFeat: Engine.applyFeat,
  toggleCast(state: GameState, enabled: boolean): GameEvent[] {
    state.cast2On = enabled
    return []
  },
}
type Action = keyof typeof actions
type Args<K extends Action> =
  Parameters<(typeof actions)[K]> extends [GameState, ...infer Rest] ? Rest : never
export type Command = { [K in Action]: { type: K; args: Args<K> } }[Action]
export function dispatch(state: GameState, command: Command) {
  if (state.phase === 'dead') {
    const events: GameEvent[] = [{ t: 'err', msg: 'Герой погиб.' }]
    return { state, events }
  }
  // The discriminated union enforces the argument tuple at the boundary.
  const run = actions[command.type] as (state: GameState, ...args: Args<Action>) => GameEvent[]
  const events = run(state, ...command.args).filter((e) => e.t !== 'dmg' || !e.preview)
  for (const event of events) {
    if (event.t === 'eatk' && event.deflected) event.res = 'miss'
    if (event.t === 'dmg' && event.before !== undefined)
      event.hp = Math.max(0, event.hp ?? event.before - event.amt)
  }
  return { state, events }
}
export function restore(state: GameState) {
  // Старый слот мог быть записан ниже порога до появления второй фазы.
  if (state.phase === 'combat' && state.enemies[0]) awaken(state, state.enemies[0])
  setConcentration(state.fx, state.fx.concSpell, state.fx.concLeft)
  Engine.twohandShieldFix(state)
  convertExhaustedFeat(state)
  if (state.cls === 'fighter' && typeof state.uses.flameblade !== 'number') state.uses.flameblade = 2
  return state
}
