import { dispatch, type Command } from '../engine/dispatch'
import { isHeroTurn } from '../engine/combat'
import type { GameEvent, GameState } from '../engine/types'
import { attackSeries } from './attackSeries'
import type { ComboStep } from '../renderer/melee'
import { playback } from '../renderer/playback'
import { useSession } from '../app/session'
import { closePopup } from './Popup'
import { heroEventHp, heroView, type HeroView } from './heroView'
import { presentationOrder, type PresentationEvent } from './roomActions'

interface TurnHost {
  state: () => GameState
  playOne: (event: PresentationEvent, step?: ComboStep) => Promise<void>
  refresh: (view?: HeroView) => void
  renderHero: (view: HeroView) => void
  updateActions: () => void
  reward: () => void
  save: () => void
}
export function turnController(host: TurnHost) {
  let busy = false
  let finishing = false
  let displayedHp: number | undefined
  const combat = () => finishing || host.state().phase === 'combat'
  function issue(command: Command) {
    if (busy) return []
    const s = host.state()
    const before = s.hp
    const { events } = dispatch(s, command)
    displayedHp = events.some((e) => heroEventHp(e) !== undefined) ? before : undefined
    return events
  }
  async function playAll(queue: PresentationEvent[]) {
    const events = presentationOrder(queue)
    if (!events.length) {
      host.refresh()
      return
    }
    const s = host.state()
    // Движок уже очистил очередь ходов. Сохраняем панель боя до конца последнего удара.
    finishing =
      s.phase !== 'combat' &&
      !!useSession.getState().actions &&
      events.some((e) => ['victory', 'boss9slain', 'dead', 'fled', 'revive'].includes(e.t))
    const profile = heroView(s, combat())
    busy = true
    try {
      host.updateActions()
      const steps = attackSeries(events)
      await playback.play(events, async (event, index) => {
        if (event.t === 'dmg' || event.t === 'heal' || event.t === 'revive') {
          const hp = heroEventHp(event)
          if (hp !== undefined) {
            displayedHp = hp
            host.renderHero(profile)
          }
        }
        await host.playOne(event, steps[index])
      })
    } finally {
      busy = false
      finishing = false
      displayedHp = undefined
      host.refresh(profile.combat === combat() ? profile : undefined)
    }
  }
  async function pump() {
    const s = host.state()
    try {
      let count = 0
      while (s.phase === 'combat' && !isHeroTurn(s) && count++ < 400) {
        const events = issue({ type: 'enemyTurn', args: [] })
        if (!events.length) break
        await playAll(events)
      }
    } finally {
      playback.finishTurn()
    }
    host.reward()
  }
  async function act(run: () => PresentationEvent[], after?: () => void) {
    if (busy || host.state().phase === 'dead') return
    playback.finishTurn()
    closePopup()
    await playAll(run())
    await pump()
    after?.()
    host.save()
  }
  return {
    issue,
    act,
    pump,
    playAll,
    combat,
    busy: () => busy,
    finishing: () => finishing,
    hp: () => displayedHp ?? host.state().hp,
  }
}
export type Turns = ReturnType<typeof turnController>
