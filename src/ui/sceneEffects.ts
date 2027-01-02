import { gameMatrix, gameRect } from '../app/desktop'
import { playback } from '../renderer/playback'
import type { Weight } from '../renderer/melee'
import { stage } from '../renderer/stage'
import { createCombatDirector } from '../renderer/presentation'
import { required as $ } from './dom'
type Unit = 'hero' | number
export function sceneEffects(tempo: () => number) {
  const lastPos: Record<string, { x: number; y: number }> = {}
  const sleep = (ms: number) => playback.wait(tempo() ? ms / tempo() : 0)
  function unitEl(uid: Unit) {
    if (uid === 'hero') return document.querySelector<SVGSVGElement>('#sc-hero .dd-sp')
    return document.querySelector<SVGSVGElement>(`#sc-enemies .enemy-unit[data-uid="${uid}"] .dd-sp`)
  }
  function unitCenter(uid: Unit) {
    const sc = $('#scene')
    const s = gameRect(sc)
    const el = unitEl(uid)
    if (el) {
      const r = gameRect(el)
      lastPos[uid] = { x: r.left + r.width / 2 - s.left, y: r.top - s.top }
      return lastPos[uid]
    }
    if (lastPos[uid]) return lastPos[uid]
    return { x: s.width / 2, y: s.height / 2 }
  }
  // центр юнита (не верхушка, как unitCenter) — якорь снарядов и взрывов (fx.js)
  function unitMid(uid: Unit) {
    const sc = gameRect($('#scene'))
    const el = unitEl(uid)
    if (el) {
      const r = gameRect(el)
      return { x: r.left + r.width / 2 - sc.left, y: r.top + r.height / 2 - sc.top }
    }
    const p = unitCenter(uid)
    return p ? { x: p.x, y: p.y + 26 } : { x: sc.width / 2, y: sc.height / 2 }
  }
  function castOrigin() {
    const hero = unitEl('hero')
    // Точки в локальных координатах кисти, струн лютни и сферы чародея.
    const anchors = [
      ['.ha-strum', 76, 138],
      ['.ha-guard .ha-spark', 19, 96],
      ['.ha-wrist', 0, 0],
    ] as const
    for (const [selector, x, y] of anchors) {
      const hand = hero?.querySelector<SVGGraphicsElement>(selector)
      const matrix = hand && gameMatrix(hand)
      if (!matrix) continue
      const p = new DOMPoint(x, y).matrixTransform(matrix)
      const scene = gameRect($('#scene'))
      return { x: p.x - scene.left, y: p.y - scene.top }
    }
    return unitMid('hero')
  }
  // v=20261216f: режиссёр боя (порт 2.0): лоток d20, дуги клинков, формы смерти.
  // Темп = кнопка «Темп»: 0 («мгновенно») — director молчит (tempo())
  const Dir = createCombatDirector({ scene: $('#scene'), unit: unitEl, point: unitMid, tempo })
  // Instant mode can resolve many turns in one frame. Keep one readable
  // result per target and retain every event in the journal.
  const instantLabels = new Map<Unit, { node: HTMLElement; timer: ReturnType<typeof setTimeout> }>()
  function floatAt(uid: Unit, text: string, cls: string) {
    const speed = tempo()
    const p = unitCenter(uid)
    const d = document.createElement('div')
    d.className = 'float ' + (cls || '')
    d.textContent = text
    d.style.left = p.x + 'px'
    // Над врагом есть ещё карточка с именем и HP. Вся траектория
    // подписи защиты или крита должна проходить выше неё, в том числе у боссов.
    const raised = cls === 'miss' || cls === 'crit'
    const card =
      raised && uid !== 'hero' ? unitEl(uid)?.closest('.enemy-unit')?.querySelector('.e-card') : null
    const top = card ? Math.min(p.y, gameRect(card).top - gameRect($('#scene')).top) : p.y
    d.style.top = top - (cls === 'crit' ? 52 : raised ? 40 : 8) + 'px'
    // v=20261216a: время жизни цифры — под темп (floatUp имел фикс. 1.05 с: на быстром
    // темпе цифры висели в воздухе и накладывались на цифры следующей атаки)
    const life = speed ? Math.round(1150 / speed) : 1150
    d.style.animationDuration = life + 'ms'
    if (!speed) {
      const prior = instantLabels.get(uid)
      if (prior) {
        clearTimeout(prior.timer)
        prior.node.remove()
      }
      const timer = setTimeout(() => {
        d.remove()
        instantLabels.delete(uid)
      }, life)
      instantLabels.set(uid, { node: d, timer })
    } else setTimeout(() => d.remove(), life + 100)
    $('#sc-fx').appendChild(d)
  }
  function badgeAt(uid: Unit, html: string) {
    const p = unitCenter(uid)
    const d = document.createElement('div')
    d.className = 'roll-badge'
    d.innerHTML = html
    d.style.left = p.x + 'px'
    d.style.top = p.y - 4 + 'px'
    $('#sc-fx').appendChild(d)
    return d
  }
  function animClass(uid: Unit, cls: string, ms: number) {
    const speed = tempo()
    const el = unitEl(uid)
    if (!el) return
    el.classList.remove(cls)
    void el.getBoundingClientRect() // перезапуск анимации
    const dur = speed ? Math.round(ms / speed) : ms
    el.dataset.animDur = String(dur)
    el.style.animationDuration = dur + 'ms'
    el.classList.add(cls)
    setTimeout(() => {
      el.classList.remove(cls)
      // длительность не стираем, если элемент уже занял другая анимация (dying/fleeing)
      // или её выставил другой вызов
      if (
        !el.classList.contains('dying') &&
        !el.classList.contains('fleeing') &&
        el.dataset.animDur === String(dur)
      )
        el.style.animationDuration = ''
    }, dur + 30)
  }
  function moveToward(uid: Unit, target: Unit, weight: Weight) {
    const from = unitEl(uid),
      to = unitEl(target)
    return from && to ? stage.approach(from, to, uid === 'hero', tempo(), weight) : false
  }
  function moveBack() {
    return stage.back(tempo())
  }

  // герой входит в новую комнату (сброс после побега/смертельной анимации)
  function resetHero() {
    const speed = tempo()
    const el = unitEl('hero')
    if (!el) return
    el.classList.remove('fleeing', 'dying', 'hit', 'lunge-r', 'lunge-l', 'pulse', 'ha-closing')
    el.style.transition = ''
    el.style.transform = ''
    el.style.animationDuration = ''
    el.classList.remove('hero-in')
    void el.getBoundingClientRect()
    el.style.animationDuration = (speed ? 0.55 / speed : 0.55) + 's' // v=20261216a: вход под темп
    el.classList.add('hero-in')
  }
  function banner(html: string, cls = '', ms = 2450) {
    const speed = tempo()
    const host = $('#sc-banner-host')
    const d = document.createElement('div')
    d.className = 'sc-banner ' + (cls || '')
    d.innerHTML = html
    // bannerIn имеет фиксированную длительность в CSS (2.4 с; .small — 1.3 с): анимация
    // следует за темпом, а удаление — после завершения затухания (v=aw аудит: на быстром
    // темпе баннер исчезал, будучи ещё полностью видимым)
    const base = cls === 'small' ? 1.3 : 2.4
    d.style.animationDuration = (speed ? base / speed : base) + 's'
    host.appendChild(d)
    setTimeout(() => d.remove(), speed ? Math.max(ms || 2450, base * 1000 + 60) / speed : 350)
    return d
  }

  return {
    Dir,
    unitEl,
    unitCenter,
    unitMid,
    castOrigin,
    floatAt,
    badgeAt,
    animClass,
    moveToward,
    moveBack,
    resetHero,
    banner,
    sleep,
    tempo,
    clearPositions() {
      for (const key of Object.keys(lastPos)) delete lastPos[key]
    },
  }
}
export type Effects = ReturnType<typeof sceneEffects>
