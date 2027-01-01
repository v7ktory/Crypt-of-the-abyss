import { vault, patch } from '../app/session'
import { restore } from '../engine/dispatch'
import type { GameState, HeroClass, GameEvent } from '../engine/types'
import { Engine } from '../engine/rules'
import { Music } from '../audio/music'
import { playback } from '../renderer/playback'
import { prepareHero } from './Creation'
import { showLevel } from './LevelUp'
import { levelView } from './levelView'
import { showDeath, showMenu, showRecords } from './RunDialogs'
import { visitTavern, showVictory, showFloors, type TavernMode } from './Tavern'
import { closePopup } from './Popup'
import { roomView } from './roomView'
import { showObjects, type ReelResult } from './RoomObjects'
import { roomActions } from './roomActions'
import { required, elements } from './dom'
import { sceneEffects } from './sceneEffects'
import { sceneUnits } from './sceneUnits'
import { overlays } from './overlays'
import { eventPlayer } from './playEvent'
import { turnController } from './turnController'
import { panels } from './panels'
import { playerActions } from './playerActions'
import { bindInputs } from './bindInputs'

type LevelEvent = Extract<GameEvent, { t: 'levelup' }>
const screens = ['scr-title', 'scr-create', 'scr-tavern', 'scr-game', 'scr-death'] as const

export function bindGame() {
  const lifetime = new AbortController()
  let run: GameState | undefined
  const levels: LevelEvent[] = []
  let exitOpen = false
  let reelLast: ReelResult | undefined
  const state = () => {
    if (!run) throw new Error('Поход ещё не выбран')
    return run
  }
  function save() {
    if (run && run.phase !== 'dead') void vault.save(run, 'save')
  }
  const media = matchMedia('(prefers-reduced-motion: reduce)')
  function tempo() {
    const { motion, speed } = vault.data.settings
    return motion === 'off' || (motion === 'system' && media.matches) ? 0 : speed
  }
  const dialogs = overlays(() => run, lifetime.signal)
  const { openModal, closeModal, toast } = dialogs
  const effects = sceneEffects(() => (playback.instant ? 0 : tempo()))
  const units = sceneUnits(
    state,
    () => turns.busy(),
    () => ui.updateActions(),
  )
  const turns = turnController({
    state,
    save,
    playOne: (event, step) => playOne(event, step),
    reward() {
      if (levels.length || state().asiLeft || state().pendingFeat) showNextLevel()
    },
    refresh: (view) => ui.refresh(view),
    renderHero: (view) => ui.renderHero(view),
    updateActions: () => ui.updateActions(),
  })
  const player = playerActions({
    state,
    save,
    dialogs,
    effects,
    turns,
    target: units.target,
    smite: () => ui.smite(),
    setSmite: (on) => ui.setSmite(on),
    updateActions: () => ui.updateActions(),
    refresh() {
      ui.refresh()
      // Снятие последней вещи меняет доступность ставки прямо в этой комнате.
      if (state().roomType === 'slot') renderProp()
    },
  })
  const activateRoom = roomActions({
    state,
    busy: turns.busy,
    toast,
    run(command, after, preview) {
      void turns.act(() => {
        const events = turns.issue(command)
        return preview ? preview(events) : events
      }, after)
    },
    redraw: renderProp,
    shop: player.shop,
    inventory: player.inventory,
    shortRest: player.shortRest,
    async tavern() {
      const events = turns.issue({ type: 'tavernEnter', args: [] })
      await turns.playAll(events)
      if (events.some((e) => e.t === 'tavern')) {
        save()
        showTavern('rest')
      }
    },
  })
  const ui = panels({
    state,
    units,
    controller: turns,
    combatHandlers: player.combat,
    activateRoom,
    cast2Toggle: player.cast2Toggle,
  })
  const playOne = eventPlayer({
    state,
    effects,
    units,
    toast,
    renderProp,
    deathSeq,
    lootPopup: dialogs.lootPopup,
    renderInit: ui.renderInit,
    updateActions: ui.updateActions,
    exit(open) {
      exitOpen = open
    },
    reels(result) {
      reelLast = result
    },
    reward(event) {
      levels.push(event)
    },
    city() {
      save()
      showTavern('congrats')
    },
    victory() {
      showVictory(
        async () => {
          closeModal('modal-victory')
          await turns.playAll(turns.issue({ type: 'toCity', args: [] }))
        },
        () => {
          closeModal('modal-victory')
          ui.refresh()
        },
      )
      openModal('modal-victory')
    },
  })

  function renderProp() {
    if (state().roomType !== 'slot') reelLast = undefined
    const opened = elements('#sc-prop .vc').map((node) => node.classList.contains('opened'))
    showObjects({ view: roomView(state(), exitOpen, opened), activate: activateRoom, result: reelLast })
  }
  function screen(id: (typeof screens)[number]) {
    closePopup()
    patch({ screen: id })
    for (const name of screens) required('#' + name).classList.toggle('hidden', name !== id)
    Music.screen(id, run?.floor, run?.roomType)
  }
  function refreshTitle() {
    patch({ slots: { ...vault.data.slots }, choose })
  }
  function returnToTitle() {
    screen('scr-title')
    refreshTitle()
  }
  function choose(id: HeroClass, replace = false) {
    const slot = vault.data.slots[id]
    run = undefined
    exitOpen = false
    reelLast = undefined
    levels.length = 0
    units.resetTarget()
    effects.clearPositions()
    ui.setSmite(false)
    patch({ actions: undefined, room: undefined, hero: undefined })
    if (!replace && slot) {
      run = restore(structuredClone(slot))
      void beginGameplay()
      return
    }
    prepareHero(id, (cls, gender, stats) => {
      const name = required<HTMLInputElement>('#inp-name').value.trim() || 'Безымянный'
      if (vault.data.slots[cls] && !confirm('Заменить сохранённый поход этого класса?')) return
      run = Engine.newGame({
        cls,
        name,
        gender,
        stats: { ...stats },
        seed: (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) | 0,
      })
      void vault.save(run, 'start')
      showTavern('intro')
    })
    screen('scr-create')
  }
  function showTavern(mode: TavernMode) {
    visitTavern(mode, state(), {
      go: () => beginGameplay('start'),
      shop: player.shop,
      rest: player.shortRest,
      inventory: player.inventory,
      title: returnToTitle,
      picker() {
        showFloors(
          state(),
          (n) => {
            closeModal('modal-picker')
            void beginGameplay(n)
          },
          () => closeModal('modal-picker'),
        )
        openModal('modal-picker')
      },
    })
    screen('scr-tavern')
  }
  async function beginGameplay(entry?: 'start' | number) {
    screen('scr-game')
    units.buildSceneStatic()
    renderProp()
    units.renderEnemies()
    ui.refresh()
    if (entry !== undefined)
      await turns.playAll(
        turns.issue(
          entry === 'start' ? { type: 'enterRoom', args: [] } : { type: 'jumpToFloor', args: [entry] },
        ),
      )
    await turns.pump()
    save()
  }
  function showNextLevel() {
    const s = state()
    showLevel(levelView(s, levels.shift()), (command) => {
      if (turns.busy() || s.phase === 'dead') return
      if (command) {
        const error = turns.issue(command).find((e) => e.t === 'err')
        if (error) return toast(error.msg)
        save()
        ui.refresh()
      }
      showNextLevel()
    })
  }
  async function deathSeq() {
    const s = state()
    void vault.save(s, 'death')
    effects.banner('ВЫ ПАЛИ', 'boss', 2600)
    const hero = effects.unitEl('hero')
    if (hero) {
      hero.style.animationDuration = 0.75 / (effects.tempo() || 1) + 's'
      hero.classList.add('dying')
    }
    await effects.sleep(1300)
    showDeath(s)
    screen('scr-death')
  }
  function openRecords() {
    showRecords(vault.data)
    openModal('modal-stats')
  }
  function openMenu() {
    if (turns.busy()) return
    const resume = () => closeModal('modal-menu')
    showMenu({
      resume,
      stats() {
        resume()
        openRecords()
      },
      rules() {
        resume()
        openModal('modal-rules')
      },
      exit() {
        save()
        resume()
        returnToTitle()
      },
      reset() {
        const id = state().cls
        void vault.clear(id)
        resume()
        choose(id, true)
      },
    })
    openModal('modal-menu')
  }
  refreshTitle()
  const unsubscribe = bindInputs(
    {
      dialogs,
      tempo,
      openMenu,
      openRecords,
      returnToTitle,
      openInventory: player.inventory,
      busy: turns.busy,
      restart: () => choose(state().cls, true),
    },
    lifetime.signal,
  )
  return () => {
    unsubscribe()
    lifetime.abort()
  }
}
