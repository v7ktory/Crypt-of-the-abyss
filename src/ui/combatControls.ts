import { CLASSES } from '../content/classes'
import { availableSlot, weaponOf } from '../engine/character'
import { heroTurnError, pickTarget, retreatError } from '../engine/heroTurn'
import { odds } from '../engine/odds'
import { Engine } from '../engine/rules'
import type { GameState } from '../engine/types'
import { abilityOptions, spellOptions } from './combatOptions'
import { signed } from './heroView'

interface PanelState {
  busy: boolean
  finishingCombat: boolean
  targetUid: number | null
  smiteOn: boolean
}

export function combatControls(s: GameState, panel: PanelState) {
  const { busy, finishingCombat, targetUid, smiteOn } = panel
  const ready = !busy && !finishingCombat && !heroTurnError(s)
  const secondCast = !!s.cast2Offered
  const standard = ready && !secondCast
  const enemy = pickTarget(s, targetUid)
  const canAttack = standard && !!enemy
  const item = weaponOf(s)
  const weapon = item ? Engine.itemName(item) + ' ' + signed(Engine.heroAttackBonus(s)) : 'Без оружия'
  const chance = canAttack ? Math.round(odds(s, enemy) * 100) + '%' : ''
  const attackLabel = 'Атака · ' + weapon + (chance ? ' · Попадание ' + chance : '')

  const abilities = abilityOptions(s, smiteOn)
  const smite = abilities.find((ability) => ability.id === 'smite')
  const showSmite = !!smite && availableSlot(s, 1) >= 0
  const canSmite = standard && showSmite && !smite?.note
  const smiteActive = showSmite && !smite?.note && smiteOn
  const retreat = retreatError(s)
  const hasSpells = Object.keys(CLASSES[s.cls].spells).length > 0

  let hint = finishingCombat ? 'Конец боя' : 'Ход противника…'
  if (ready) {
    hint = 'Ваш ход' + (enemy ? ' · ' + enemy.name : '') + (smiteActive ? ' · Кара' : '')
    if (secondCast)
      hint =
        s.cast2On !== false
          ? '⚡ Второе заклинание за 1 очко или завершите ход без траты'
          : 'Второе заклинание отключено — завершите ход'
  }
  return {
    hint,
    standard,
    canAttack,
    weapon,
    chance,
    attackLabel,
    showSmite,
    canSmite,
    smiteActive,
    smiteNote: smite?.note,
    secondCast,
    canEndTurn: ready && secondCast && s.cls === 'sorcerer',
    hasSpells,
    canCast: ready && hasSpells,
    canFlee: standard && !retreat,
    retreat,
    abilities,
    spells: spellOptions(s),
  }
}

export type CombatActions = ReturnType<typeof combatControls> & {
  attack: () => void
  toggleSmite: () => void
  endTurn: () => void
  flee: () => void
  showAbilities: (anchor: HTMLButtonElement) => void
  showItems: (anchor: HTMLButtonElement) => void
  showSpells: () => void
  useAbility: (id: string) => void
  cast: (id: string) => void
}
