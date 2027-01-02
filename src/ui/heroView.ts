import { CLASSES, FEATS } from '../content/classes'
import { SPELLS } from '../content/spells'
import { ABIL, ABIL_SHORT, MAX_HARD_LEVEL, xpForLevel } from '../engine/data'
import { Engine } from '../engine/rules'
import type { GameEvent, GameState } from '../engine/types'
import { spellSlots } from './spellbookView'

export function signed(value: number) {
  return value >= 0 ? '+' + value : '−' + Math.abs(value)
}

// Во время серии ударов hp берётся из очередного события, а не из итога команды.
export function heroEventHp(event: GameEvent) {
  if (event.t === 'revive') return typeof event.hp === 'number' ? event.hp : undefined
  if ((event.t === 'dmg' || event.t === 'heal') && event.target === 'hero') return event.hp
}

export function healthView(hp: number, max: number) {
  const current = Math.max(0, hp)
  const percent = Math.min(100, Math.round((current / max) * 100))
  return { current, max, percent, low: percent <= 30, wounded: current > 0 && percent <= 30 }
}

function experience(s: GameState) {
  const start = s.level > 1 ? xpForLevel(s.level - 1) : 0
  const next = s.level < MAX_HARD_LEVEL ? xpForLevel(s.level) : null
  const percent =
    next === null ? 100 : Math.max(0, Math.min(100, Math.round(((s.xp - start) / (next - start)) * 100)))
  return { current: s.xp, next, percent }
}

export function combatStats(s: GameState) {
  return {
    ac: Engine.heroAC(s),
    attack: Engine.heroAttackBonus(s),
    damage: Engine.heroDmgExpr(s).d,
    dc: Object.keys(CLASSES[s.cls].spells).length ? Engine.spellDC(s) : null,
  }
}

function classResources(s: GameState) {
  const counts: { name: string; value: string }[] = []
  const uses: string[] = []
  if (s.cls === 'paladin') counts.push({ name: 'Возложение рук', value: String(s.lolLeft) })
  if (s.cls === 'bard') counts.push({ name: 'Вдохновение', value: s.biLeft + '/' + s.biMax })
  if (Engine.featUnlocked(s, 'recover')) counts.push({ name: 'Медитация', value: String(s.recoverLeft) })
  if (s.cls === 'fighter') {
    if (Engine.featUnlocked(s, 'secondwind')) uses.push('2-е дыхание: ' + (s.uses.secondwind ? '✔' : '—'))
    if (Engine.featUnlocked(s, 'actionsurge')) uses.push('всплеск: ' + (s.uses.actionsurge ? '✔' : '—'))
    if (Engine.featUnlocked(s, 'flameblade'))
      uses.push('клинок: ' + (s.flameBlade ? '🔥' : (s.uses.flameblade || 0) + '/2'))
  }
  if (s.cls === 'sorcerer' && Engine.featUnlocked(s, 'quicken'))
    uses.push('ускор.: ' + (s.uses.quicken ? '✔' : '—'))
  const sorcery =
    s.cls === 'sorcerer' && s.sorcPtsMax > 0
      ? { points: s.sorcPts, max: s.sorcPtsMax, secondCast: s.cast2On !== false }
      : null
  return { counts, uses: uses.join(' · '), sorcery }
}

function statuses(s: GameState) {
  const { fx } = s
  const list: { text: string; tone: 'good' | 'bad' | 'neutral' }[] = []
  const good = (text: string) => list.push({ text, tone: 'good' })
  const bad = (text: string) => list.push({ text, tone: 'bad' })
  if (fx.bless > 0) good('Благословение')
  if (fx.concSpell) good('Конц. · ' + (SPELLS[fx.concSpell]?.name ?? '') + ' · ' + fx.concLeft + ' р.')
  if (fx.favor > 0) good('Благодать +1d4')
  if (fx.acSof > 0) good('Щит веры +2 КД')
  if (fx.shieldBuff) good('Щит +2 КД')
  if (fx.invis > 0) good('Невидимость')
  if (fx.images > 0) good('Отражения ×' + fx.images)
  if (fx.advNext) good('Преимущество')
  if (fx.hidden) good('Скрыт')
  if (fx.biHeld) good('Вдохновение ' + fx.biHeld)
  if (fx.quickenReady) good('Ускор. заклинание')
  if (s.cls === 'fighter' && s.flameBlade && s.phase === 'combat') good('🔥 Пламенный клинок')
  if (s.cast2Offered && s.cast2On !== false) good('⚡ 2-е заклинание · −1 очко')
  if (fx.paralysis > 0) bad('Паралич')
  if (fx.charm > 0) bad('Очарован')
  if (fx.poison > 0) bad('Яд −2 к атаке · ' + fx.poison + ' р.')
  if (fx.curse > 0) bad('Проклятие −2 к атакам и спасброскам · ' + fx.curse + ' р.')
  if (s.bonusUsed && s.phase === 'combat') list.push({ text: 'бонус истрат.', tone: 'neutral' })
  return list
}

// Снимок не содержит ссылок на изменяемые поля похода. Он общий для событий одной команды.
export function heroView(s: GameState, combat = s.phase === 'combat') {
  const modifier = Engine.heroMod(s, Engine.heroAtkAbility(s))
  return {
    cls: s.cls,
    gender: s.gender,
    combat,
    xp: experience(s),
    stats: combatStats(s),
    damageBonus: modifier ? signed(modifier) : '',
    saves: ABIL.map((id) => ({
      label: ABIL_SHORT[id],
      proficient: CLASSES[s.cls].saves.includes(id),
      bonus: signed(Engine.heroSaveBonus(s, id)),
    })),
    slots: spellSlots(s).slice(0, Engine.maxSlotCircle(s)),
    resources: classResources(s),
    feats: s.feats.map((id) => FEATS[id]?.name ?? id).join(', '),
    statuses: statuses(s),
  }
}

export type HeroView = ReturnType<typeof heroView>
export interface HeroPanel {
  profile: HeroView
  health: ReturnType<typeof healthView>
  toggleCast: () => void
}
