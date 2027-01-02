import { revealDiscovery } from '../renderer/discovery-motion'
import type { GameEvent, GameState } from '../engine/types'
import { Engine } from '../engine/rules'
import { THREE_DOORS, ENEMIES } from '../engine/data'
import { gameRect } from '../app/desktop'
import { enterGuardian, guardianOf } from '../renderer/guardian-motion'
import { medallion } from '../renderer/bestiary/guardian-art'
import { invoke } from '../renderer/technique-motion'
import { playback } from '../renderer/playback'
import { playRest } from '../renderer/rest'
import { revealChest } from '../renderer/treasure'
import { Fx } from '../renderer/fx'
import { Sound } from '../audio/sound'
import { Music } from '../audio/music'
import { required as $ } from './dom'
import { playReels } from './altarAnimation'
import type { ComboStep } from '../renderer/melee'
import { playAttack } from './attackEvents'
import { playEffect } from './effectEvents'
import { roomNames as ROOM_RU } from './roomView'
import type { PresentationEvent } from './roomActions'
import type { ReelResult } from './RoomObjects'
import type { Effects } from './sceneEffects'
import type { Units } from './sceneUnits'

interface Host {
  effects: Effects
  units: Units
  state: () => GameState
  exit: (open: boolean) => void
  reels: (result: ReelResult) => void
  reward: (e: Extract<GameEvent, { t: 'levelup' }>) => void
  victory: () => void
  city: () => void
  deathSeq: () => Promise<void>
  toast: (msg: string) => void
  lootPopup: (e: Extract<GameEvent, { t: 'loot' }>) => void
  renderProp: () => void
  renderInit: () => void
  updateActions: () => void
}
export function eventPlayer(host: Host) {
  const { effects, units, toast, lootPopup, deathSeq, renderProp, renderInit, updateActions } = host
  const { banner, animClass, floatAt, unitCenter, sleep, resetHero } = effects
  const { refreshHeroSprite, renderEnemies, applySceneTheme } = units
  function entrance(subtitle: string, speed: number) {
    const enemy = host.state().enemies[0]
    if (!enemy || !speed) return 0
    const model = effects.unitEl(enemy.uid)
    const p = guardianOf(model)
    if (!p) return 0
    const title = banner('', 'boss guard-title')
    title.style.setProperty('--guard-tone', p.tone)
    title.innerHTML = `<svg viewBox="-110 -25 220 50" aria-hidden="true">
      <path fill="currentColor" d="M-110 0 -34 -2 -29 0 -34 2Z M110 0 34 -2 29 0 34 2Z"/>
      ${medallion(p)}</svg>`
    const line = document.createElement('small')
    line.textContent = subtitle
    title.append(document.createTextNode(enemy.name), line)
    return enterGuardian(model, speed)
  }
  return async (ev: PresentationEvent, step?: ComboStep) => {
    const speed = effects.tempo()
    const S = host.state()
    // эффекты заклинаний (fx.js) масштабируются темпом; 0 — «мгновенно», без эффектов
    Fx.speed = speed
    if (ev.t === 'invoke') {
      const ms = invoke(effects.unitEl('hero'), ev.id, speed)
      if (!ms) return
      if (!ev.overlap) return sleep(ms)
      // Подпись и результат лечения появляются во время жеста.
      await sleep(150)
      if (effects.tempo()) playback.alongsideNext(ev.overlap, () => sleep(ms - 150))
      return
    }
    // процедурный звук (sound.js): диспетчер для всех событий, кроме атак —
    // их озвучивает анимация (взмах оружия и исход броска); при темпе «мгновенно» тишина
    if (speed !== 0 && ev.t !== 'atk' && ev.t !== 'eatk') Sound.forEvent(ev)
    // музыка (music.js): сцену ведём всегда (и при темпе «мгновенно»), а интенсивность
    // боя и фанфары — только при слышимом темпе
    Music.event(ev, speed !== 0)
    switch (ev.t) {
      case 'atk':
      case 'eatk':
        return playAttack(ev, units.combatView(S), effects, step)
      case 'bossVoice':
        break // Звук уже проигран через Sound.forEvent.
      case 'spring': {
        const source = document.querySelector<SVGSVGElement>('#sc-prop .prop-sp:has(.spring)')
        if (source) await playRest($('#scene'), { kind: 'spring', source }, speed)
        break
      }
      case 'camp': {
        const host =
          document.querySelector<HTMLElement>('#scr-tavern:not(.hidden)') || $<HTMLElement>('#scene')
        const hero = units.campHero()
        await playRest(host, { kind: 'camp', hero, skipLabel: 'Пропустить' }, speed)
        break
      }
      case 'discovery':
        await revealDiscovery(ev, speed)
        renderProp()
        break
      case 'treasure':
        await revealChest(ev.anchor, ev.item, ev.title, speed)
        break
      case 'room': {
        effects.clearPositions()
        applySceneTheme()
        if (ev.type === 'three_doors') host.exit(false) // новый зал — центральная дверь снова закрыта
        refreshHeroSprite() // модель с золотым плащом с 16-го этажа
        resetHero()
        renderProp()
        renderEnemies()
        renderInit()
        const room = `Этаж ${Engine.floorOf(ev.room)} · комната ${Engine.roomInFloor(ev.room)}`
        const ms =
          ev.type === 'boss' || ev.type === 'secret'
            ? entrance(room + (ev.type === 'secret' ? ' · Засада' : ' · Страж этажа'), speed)
            : 0
        if (!ms) {
          const label = ev.cursed
            ? '☠ КОМНАТА ПОРАЖЕНА КРОВАВЫМ ПРОКЛЯТИЕМ'
            : ev.type === 'boss'
              ? '⚠ СТРАЖ ЭТАЖА ⚠'
              : ev.name
          banner(
            label + `<small>${room} · ${ROOM_RU[ev.type] || ''}</small>`,
            ev.type === 'boss' || ev.cursed ? 'boss' : '',
          )
        }
        await sleep(ms || 700)
        break
      }
      case 'bossTaunt':
      case 'merchantTalk': {
        let x: number, y: number
        const rect = gameRect($('#scene'))
        if (ev.t === 'bossTaunt') {
          const enemy = S.enemies.find((e) => e.uid === ev.uid)
          if (speed && enemy && ENEMIES[enemy.id].etype === 'dragon') Sound.roar()
          ;({ x, y } = unitCenter(ev.uid))
        } else {
          const wrap = document.querySelector('#sc-prop .prop-wrap')
          const r = wrap && gameRect(wrap)
          x = r ? r.left + r.width / 2 - rect.left : rect.width / 2
          y = r ? r.top - rect.top : 150
        }
        const d = document.createElement('div')
        d.className = 'boss-taunt'
        d.textContent = ev.text
        d.style.left = Math.max(126, Math.min(rect.width - 126, x)) + 'px'
        d.style.top = Math.max(80, y - 78) + 'px'
        $('#sc-fx').appendChild(d)
        await sleep(2500)
        d.remove()
        break
      }
      case 'held': {
        banner('🔒 Торговец придержит вашу вещь до следующей встречи.', 'small', 1400)
        break
      }
      case 'combatStart':
        units.ensureEnemies()
        renderInit()
        await sleep(420)
        break
      case 'turn':
        renderInit()
        updateActions()
        if (
          speed &&
          typeof ev.uid === 'number' &&
          S.enemies.some((e) => e.uid === ev.uid && e.alive && e.paralyzed)
        ) {
          units.refreshEnemyConditions()
          floatAt(ev.uid, 'Скован · пропуск хода', 'note')
          await sleep(540)
        } else await sleep(190)
        break
      case 'round':
        banner('Раунд ' + ev.n, 'small', 1400)
        await sleep(300)
        break
      case 'santa': {
        // 🎅 дружественный Дед Мороз на привале — дарит предмет под класс (лучше текущего на +1)
        const nm = Engine.itemName(ev.item)
        banner('🎅 ДЕД МОРОЗ<br><small>дарит: ' + nm + '</small>', 'boss', 2800)
        animClass('hero', 'pulse', 900)
        await sleep(700)
        break
      }
      case 'xp':
        floatAt('hero', '+' + ev.amt + ' опыта', 'xp')
        await sleep(260)
        break
      case 'gold':
        floatAt('hero', '+' + ev.amt + ' зол.' + (ev.note ? ' (' + ev.note + ')' : ''), 'goldf')
        await sleep(240)
        break
      case 'loot':
        lootPopup(ev)
        await sleep(560)
        break
      case 'levelup':
        host.reward(ev)
        banner('⭑ НОВЫЙ УРОВЕНЬ ⭑', '', 1500)
        await sleep(300)
        break
      case 'victory':
        banner('Комната очищена', '')
        renderEnemies()
        renderProp()
        renderInit()
        await sleep(720)
        break
      case 'boss9slain':
        banner('Могучий враг повержен,<br>но охота продолжается', '', 3200)
        renderEnemies()
        renderProp()
        renderInit()
        await sleep(2800)
        break
      case 'dead':
        await deathSeq()
        break
      case 'fled': {
        banner('Отступление', 'small', 1400)
        // герой отбегает влево за край сцены, затем появляется в предыдущем зале
        const el = effects.unitEl('hero')
        if (el && speed !== 0) {
          el.style.animationDuration = 1.05 / speed + 's'
          el.classList.remove('fleeing')
          void el.getBoundingClientRect()
          el.classList.add('fleeing')
        }
        await sleep(1150)
        resetHero()
        applySceneTheme()
        renderProp()
        renderEnemies()
        renderInit()
        break
      }
      case 'err':
        toast(ev.msg)
        await sleep(240)
        break
      case 'slot':
        await sleep(130)
        break
      case 'extraTurn':
        banner('Дополнительное действие!', 'small', 1400)
        updateActions()
        await sleep(420)
        break
      case 'castOffer':
        banner('⚡ Второе заклинание<br>за очко колдовства — или завершите ход', 'small', 1900)
        updateActions()
        await sleep(480)
        break
      case 'cast2':
        floatAt('hero', '⚡ Второе заклинание (−1 очко)', 'd-psychic')
        await sleep(300)
        break
      case 'bought':
        toast('Куплено: ' + Engine.itemName(ev.item))
        await sleep(200)
        break
      case 'sold':
        toast('Продано: ' + Engine.itemName(ev.item) + ' за ' + ev.price + ' зол.')
        await sleep(200)
        break
      case 'back':
        toast('Выкуплено: ' + Engine.itemName(ev.item) + ' за ' + ev.price + ' зол.')
        await sleep(200)
        break
      case 'equip':
        await sleep(160)
        break
      case 'longrest':
        floatAt('hero', '✦ полное восстановление ✦', 'heal')
        if (speed) animClass('hero', 'pulse', 900)
        await sleep(880)
        break

      case 'tavernInvite':
        banner('🍺 На этом этаже есть таверна', 'small', 1900)
        await sleep(500)
        break
      case 'tavern':
        // отдых в таверне каждые 10 этажей: экран таверны покажет doTavern после плеера
        await sleep(240)
        break
      case 'sectionEnter':
        banner('🚪 Тёмный коридор', 'small', 1500)
        await sleep(450)
        break
      case 'sectionRoom': {
        applySceneTheme()
        effects.clearPositions()
        const tname =
          ev.type === 'keychest'
            ? 'Тайник в конце коридора'
            : ev.type === 'miniboss'
              ? '⚔ ЗАЛ ХРАНИТЕЛЯ ⚔'
              : ev.type === 'slot'
                ? '🎰 АЗАРТНЫЙ ЗАЛ 🎰'
                : 'Тёмный коридор'
        resetHero()
        renderProp()
        renderEnemies()
        renderInit()
        const label = `${THREE_DOORS.section} ${ev.idx}/${ev.len}`
        const ms = ev.type === 'miniboss' ? entrance('Хранитель · ' + label, speed) : 0
        if (!ms)
          banner(
            tname + `<small>${label}</small>`,
            ev.type === 'miniboss' ? 'boss' : ev.type === 'slot' ? '' : 'small',
          )
        await sleep(ms || 650)
        break
      }
      case 'reels': {
        // Азартный зал (v=20261215s): барабаны автомата крутятся и останавливаются на
        // символах исхода, затем баннер результата и всплывающая ставка
        host.reels(await playReels(ev, effects))
        break
      }
      case 'sectionExit':
        applySceneTheme()
        host.exit(true) // центральная дверь зала становится открытой (визуал, не сейв)
        banner('Выход в зал трёх дверей', 'small', 1500)
        renderProp()
        await sleep(500)
        break
      case 'doorLocked':
        banner('🔒 Дверь заперта', 'small', 1400)
        floatAt('hero', THREE_DOORS.locked, 'note')
        await sleep(700)
        break
      case 'doorPass':
        banner('🔓 Запертая дверь отперта', 'small', 1600)
        animClass('hero', 'pulse', 900)
        await sleep(600)
        break
      case 'victoryModal':
        await sleep(400)
        host.victory()
        break
      case 'toCity':
        host.city()
        await sleep(400)
        break
      case 'jump':
        banner('Этаж ' + ev.floor, 'small', 1500)
        await sleep(400)
        break
      case 'featOverflow':
        banner('Все черты взяты — +2 к характеристике', 'small', 1800)
        await sleep(500)
        break
      default:
        return playEffect(ev, units.combatView(S), effects, units)
    }
  }
}
