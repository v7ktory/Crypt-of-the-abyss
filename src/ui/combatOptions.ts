import { CLASSES, SPELLS } from '../engine/data'
import { Engine } from '../engine/rules'
import type { GameState } from '../engine/types'

export type CombatOption = {
  id: string
  name: string
  desc: string
  act: string
  note: string
  badge?: string
  pressed?: boolean
}
export interface CombatActions {
  ready: boolean
  secondCast: boolean
  abilities: CombatOption[]
  spells: CombatOption[]
  showAbilities: (anchor: HTMLElement) => void
  showSpells: () => void
  useAbility: (id: string) => void
  cast: (id: string) => void
}

// Single source for the sidebar, the skill menu and the spellbook. The engine
// still validates every action, including actions invoked via keyboard.
export function abilityOptions(s: GameState, smite: boolean): CombatOption[] {
  const { uses } = s
  const badges: Record<string, number> = {
    flameblade: uses.flameblade,
    actionsurge: +uses.actionsurge,
    secondwind: +uses.secondwind,
    quicken: +uses.quicken,
    layonhands: s.lolLeft,
    inspiration: s.biLeft,
    recover: s.recoverLeft,
  }
  return CLASSES[s.cls].features
    .filter((f) => Engine.featUnlocked(s, f.id) && f.act !== 'passive')
    .map((f) => {
      const { id, act } = f
      let note = ''
      if (act === 'reaction') note = 'реакция — автоматически'
      if (act === 'bonus' && s.bonusUsed) note = 'бонус истрат.'
      if (badges[id] <= 0) note = 'истрат.'
      if (id === 'flameblade' && s.flameBlade) note = 'уже пылает'
      if (id === 'quicken' && s.fx.quickenReady) note = 'уже готово'
      if (id === 'smite' && !Engine.slotsLeft(s).some((n) => n > 0)) note = 'Ячеек заклинаний нет'
      if (id === 'melt') {
        if (s.sorcPts < 2) note = 'нужно 2 очка'
        else if (!s.slotsUsed[0]) note = 'ячейки 1-го круга целы'
      }
      return { ...f, note, badge: badges[id]?.toString(), pressed: id === 'smite' ? smite : undefined }
    })
}

export function spellNote(s: GameState, id: string) {
  const sp = SPELLS[id]
  if (sp.act === 'reaction') return 'реакция — автоматически'
  if (sp.lvl === 0 && s.cast2Offered) return 'только второе заклинание'
  if (
    sp.lvl > Engine.maxSlotCircle(s) ||
    (sp.lvl &&
      !Engine.slotsLeft(s)
        .slice(sp.lvl - 1)
        .some((n) => n > 0))
  )
    return 'Ячеек заклинаний нет'
  if (s.bonusUsed && (sp.act === 'bonus' || (s.fx.quickenReady && sp.lvl === 1))) return 'бонус истрат.'
  if (sp.eff?.mistyFlee && (s.room <= 1 || s.section?.active)) return 'Отступать некуда'
  return ''
}

export function spellOptions(s: GameState): CombatOption[] {
  const circle = Engine.maxSlotCircle(s)
  return Engine.knownSpells(s)
    .filter((id) => SPELLS[id].lvl <= circle && SPELLS[id].act !== 'reaction')
    .map((id) => ({
      ...SPELLS[id],
      id,
      note: spellNote(s, id),
      badge: ['∞', 'I', 'II', 'III'][SPELLS[id].lvl],
    }))
}
