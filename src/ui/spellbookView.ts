import { SPELLS } from '../content/spells'
import { slotTable } from '../engine/character'
import { Engine } from '../engine/rules'
import type { GameState } from '../engine/types'
import { spellNote } from './combatOptions'

// Панель героя и книга показывают один и тот же запас ячеек.
export function spellSlots(state: GameState) {
  const left = Engine.slotsLeft(state)
  return slotTable(state).map((total, index) => ({ total, left: left[index] }))
}

// Снимок для открытого окна. В React не передаём изменяемый объект похода.
export function spellbookView(state: GameState, busy: boolean) {
  const known = Engine.knownSpells(state)
  const slots = spellSlots(state)
  const ready = !busy && Engine.isHeroTurn(state)
  const maxCircle = Engine.maxSlotCircle(state)
  const levels = [...new Set(known.map((id) => SPELLS[id].lvl))].sort((a, b) => a - b)
  const circles = levels.map((level) => ({
    level,
    locked: level > maxCircle,
    slots: level ? slots[level - 1] : undefined,
    spells: known
      .filter((id) => SPELLS[id].lvl === level)
      .map((id) => {
        const spell = SPELLS[id]
        const note = spellNote(state, id)
        return {
          id,
          spell,
          note,
          enabled: ready && !note,
          healing: Engine.healPreview(state, spell),
        }
      }),
  }))
  return {
    circles,
    heroLevel: state.level,
    quicken: state.fx.quickenReady,
    available: state.cls === 'sorcerer' ? Engine.overchannelLimit(state) : 0,
  }
}
