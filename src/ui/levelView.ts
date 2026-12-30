import { FEATS } from '../content/classes'
import { armorFeatLocked, armorFeatPrevName, featClassLock, levelRewardAt } from '../engine/character'
import type { GameEvent, GameState } from '../engine/types'

type LevelEvent = Extract<GameEvent, { t: 'levelup' }>

function featOptions(s: GameState) {
  return Object.entries(FEATS)
    .filter(([id]) => !s.feats.includes(id))
    .map(([id, feat]) => {
      const banned = featClassLock(s, id)
      let lock = ''
      if (banned) lock = 'Недоступно классу «' + banned + '»'
      else if (armorFeatLocked(s, id)) lock = 'Сначала возьмите черту «' + armorFeatPrevName(id) + '»'
      return { id, ...feat, lock }
    })
}

// При загрузке остались только права на награды. Во время игры каждая карточка
// соответствует своему событию, даже если герой получил несколько уровней за бой.
export function levelView(s: GameState, event?: LevelEvent) {
  if (s.phase === 'dead') return null
  const pending = s.asiLeft > 0 || !!s.pendingFeat
  if (!event && !pending) return null
  const base = { level: event?.level ?? s.level, gains: event?.gains ?? [], pending }
  const reward = event ? levelRewardAt(event.level) : s.pendingFeat ? 'feat' : 'asi'
  if (reward === 'feat' && s.pendingFeat) return { ...base, kind: 'feat' as const, feats: featOptions(s) }
  // Движок конвертирует исчерпанный выбор черт в улучшение характеристик.
  if (s.asiLeft > 0 && (reward === 'asi' || (reward === 'feat' && !s.pendingFeat)))
    return { ...base, kind: 'asi' as const, stats: { ...s.stats } }
  return { ...base, kind: 'info' as const }
}
