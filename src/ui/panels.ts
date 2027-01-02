import { required as $ } from './dom'
import { roomView, roomNames as ROOM_RU, type ActivateRoom } from './roomView'
import { combatControls, type CombatHandlers } from './combatControls'
import { CLASSES, THREE_DOORS } from '../engine/data'
import { Engine } from '../engine/rules'
import type { GameState } from '../engine/types'
import { patch, useSession } from '../app/session'
import { heroView, healthView, type HeroView } from './heroView'
import type { Turns } from './turnController'
import type { Units } from './sceneUnits'
interface PanelHost {
  state: () => GameState
  units: Units
  controller: Turns
  combatHandlers: CombatHandlers
  activateRoom: ActivateRoom
  cast2Toggle: () => void
}
export function panels({ state, units, controller, combatHandlers, activateRoom, cast2Toggle }: PanelHost) {
  let smiteOn = false
  function renderInit() {
    const S = state()
    if (controller.finishing()) return
    const cleared =
      S?.phase === 'explore' &&
      S.roomCleared &&
      ['combat', 'boss', 'secret', 'miniboss', 'sectioncombat'].includes(S.roomType ?? '')
    const turns =
      S?.phase === 'combat'
        ? S.turnQueue.map(({ who, init }, index) => {
            const enemy = who === 'hero' ? null : S.enemies.find((e) => e.uid === who)
            return {
              who,
              init,
              active: index === S.turnIdx,
              name: who === 'hero' ? S.name : (enemy?.name ?? '—'),
              dead: !!enemy && !enemy.alive,
            }
          })
        : []
    const runSummary = cleared ? 'Побеждено врагов ' + S.kills + ' · Опыт ' + S.xp : undefined
    patch({ turns, runSummary })
  }

  // ═══ ПАНЕЛИ ═══
  function renderHero(profile: HeroView) {
    const S = state()
    const hp = controller.hp()
    const previous = useSession.getState().hero
    if (previous?.profile === profile && previous.health.current === hp) return
    const health = healthView(hp, S.maxHp)
    $('#scene').classList.toggle('wounded', health.wounded)
    patch({ hero: { profile, health, toggleCast: cast2Toggle } })
  }

  function refresh(profile?: HeroView) {
    const S = state()

    units.refreshHeroSprite() // v=20261215ab: модель «Пламенного клинка» (смена при активации/гашении; ключ не сменился = no-op)
    units.refreshEnemyConditions()
    const cls = CLASSES[S.cls]
    const fd = Engine.floorData(S.floor)
    // верхняя панель
    $('#tb-hero').textContent = cls.ico + ' ' + S.name + ' · ' + cls.name + ' ' + S.level + ' ур.'
    $('#tb-floor').textContent = fd.name
    const clearedRoom =
      !controller.finishing() &&
      (S.roomType === 'combat' || S.roomType === 'boss' || S.roomType === 'secret') &&
      S.roomCleared &&
      S.phase !== 'combat'
    const section = S.section
    $('#tb-room').innerHTML = section?.active
      ? 'Этаж <b>' +
        S.floor +
        '</b> · <b class="tb-section">' +
        THREE_DOORS.section +
        ' ' +
        section.idx +
        '/' +
        section.len +
        '</b>' +
        (S.roomCursed ? ' · <b class="tb-curse">☠ Проклята</b>' : '')
      : 'Этаж <b>' +
        S.floor +
        '</b> · комната <b>' +
        Engine.roomInFloor(S.room) +
        '</b> · ' +
        (clearedRoom ? 'Очищено' : ROOM_RU[S.roomType ?? ''] || '…') +
        (S.roomCursed ? ' · <b class="tb-curse">☠ Проклята</b>' : '')
    $('#tb-gold').textContent = '💰 ' + S.gold
    renderHero(profile ?? heroView(S, controller.combat()))
    // инициатива, контекст, действия, лог
    renderInit()
    updateActions()
    renderLog()
  }
  function renderLog() {
    const S = state()
    if (!controller.busy()) patch({ log: S.log.slice(-160) })
  }
  function updateActions() {
    const S = state()

    const busy = controller.busy()
    $<HTMLButtonElement>('#btn-inv').disabled = busy
    $<HTMLButtonElement>('#btn-menu').disabled = busy
    const combat = controller.combat()
    const dead = !controller.finishing() && S.phase === 'dead'
    const controls = combat
      ? combatControls(S, {
          busy,
          finishingCombat: controller.finishing(),
          targetUid: units.target(),
          smiteOn,
        })
      : undefined
    smiteOn = controls?.smiteActive ?? false
    const room = combat || dead ? undefined : roomView(S)
    patch({
      actions: controls ? { ...controls, ...combatHandlers } : undefined,
      room: room
        ? { buttons: room.buttons, hint: room.hint, disabled: busy, activate: activateRoom }
        : undefined,
    })
  }
  return {
    renderHero,
    refresh,
    renderInit,
    updateActions,
    smite: () => smiteOn,
    setSmite(value: boolean) {
      smiteOn = value
    },
  }
}
