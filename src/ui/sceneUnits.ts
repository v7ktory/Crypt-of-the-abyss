import { useSession } from '../app/session'
import { ENEMIES } from '../content/bestiary'
import { floorData } from '../engine/dungeon'
import type { GameState } from '../engine/types'
import { displayHall } from '../renderer/hall'
import { syncConditions } from '../renderer/conditions'
import { heroConditions, enemyConditions } from './conditions'
import { furyMove } from '../engine/fury'
import { mountGuardian, showFury } from '../renderer/guardian-motion'
import { Sprites } from '../renderer/sprites'
import { closePopup, togglePopup } from './Popup'
import { enemyRows } from './enemyInfo'
import { heroAppearance } from './itemView'
import { required as $, elements as $$ } from './dom'
export function sceneUnits(state: () => GameState, busy: () => boolean, onTarget: () => void) {
  let targetUid: number | null = null
  // При победе движок очищает список до показа последнего удара.
  // Данные о моделях нужны до смены сцены, HP берём из текущего события.
  let onStage: GameState['enemies'] = []
  function combatView(s: GameState) {
    return !s.enemies.length && onStage.length ? { ...s, enemies: onStage } : s
  }
  function applySceneTheme() {
    const S = state()
    const fd = floorData(S.floor)
    const sc = $('#scene')
    displayHall(sc, S.floor || 1, S.room, S.section?.active ? S.section.idx : 0)
    const cursed = !!S.roomCursed // Кровавое проклятие: мрачная кровавая палитра
    sc.classList.toggle('cursed', cursed)
    if (cursed) {
      sc.style.setProperty('--tint', '#3a0e0a')
      sc.style.setProperty('--accent', '#d04535')
    } else {
      sc.style.setProperty('--tint', fd.tint || '#2a2015')
      sc.style.setProperty('--accent', fd.accent || '#c98f3c')
    }
  }

  let heroSpKey: string | null = null
  function refreshHeroSprite() {
    const S = state()
    const host = $('#sc-hero')
    const { gear, key } = heroAppearance(S)
    const want = [key, gear.weapon, gear.armor, gear.shield].join(':')
    host.classList.toggle('ha-veiled', !!(S.fx.hidden || S.fx.invis))
    if (want !== heroSpKey || !host.querySelector('.hero-sp')) {
      heroSpKey = want
      host.innerHTML = Sprites.svg(key, 'hero-sp', gear)
    }
    syncConditions(host.querySelector('.hero-sp'), heroConditions(S.fx))
  }

  function refreshEnemyConditions() {
    for (const enemy of onStage) {
      const sprite = document.querySelector<SVGSVGElement>(`#sc-enemies [data-uid="${enemy.uid}"] .enemy-sp`)
      syncConditions(sprite, enemyConditions(enemy))
      if (enemy.furyCd !== undefined && furyMove(state(), enemy)) showFury(sprite, enemy.furyCd)
    }
  }

  function buildSceneStatic() {
    const torches = $('#sc-torches')
    torches.innerHTML = ['t1', 't2', 't3'].map((c) => Sprites.svg('torch', 'torch ' + c)).join('')
    heroSpKey = null
    refreshHeroSprite() // модель: класс/пол + золотой плащ (этаж ≥16)
    // декор: паутина в углах + дверь в стене + кости на полу
    const decor = $('#sc-decor')
    decor.innerHTML =
      `<div style="position:absolute;right:0;top:0;width:110px;opacity:.8">${Sprites.svg('web', '')}</div>` +
      `<div style="position:absolute;left:0;top:0;width:110px;transform:scaleX(-1);opacity:.8">${Sprites.svg('web', '')}</div>` +
      `<div id="decor-door" style="position:absolute;right:14%;bottom:22%;height:44%;opacity:.9;z-index:4">${Sprites.svg('door', '')}</div>` +
      `<div style="position:absolute;left:24%;bottom:14%;width:90px;opacity:.85;z-index:5">${Sprites.svg('bones', '')}</div>`
    applySceneTheme()
  }
  function renderEnemies() {
    const S = state()
    if (useSession.getState().popup?.kind === 'enemy') closePopup()
    const host = $('#sc-enemies')
    host.innerHTML = ''
    onStage = S.phase === 'combat' ? S.enemies : []
    onStage.forEach((e) => {
      if (!e.alive) return
      const base = ENEMIES[e.id]
      const d = document.createElement('div')
      d.className =
        'enemy-unit' +
        (e.boss ? ' boss' : '') +
        (e.mini ? ' mini' : '') +
        (e.caster ? ' caster' : '') +
        (e.shadow ? ' shadow' : '') +
        (base.size >= 1.7 ? ' big' : '') +
        (e.uid === targetUid ? ' targeted' : '')
      d.dataset.uid = String(e.uid)
      d.setAttribute('role', 'button')
      d.tabIndex = 0
      d.onkeydown = (ev) => {
        if (ev.target === d && [' ', 'Enter'].includes(ev.key)) {
          ev.preventDefault()
          d.click()
        }
      }

      d.style.setProperty('--sc', String(base.size || 1))
      d.innerHTML =
        `<div class="e-card"><div class="e-name">${e.boss ? '👑 ' : e.mini ? '⚔ ' : ''}${e.caster ? '✦ ' : ''}<span></span><button class="e-info" title="Информация о враге: вид, КД, атаки, способности">ⓘ</button></div>` +
        `<div class="e-sub">${e.boss ? base.name + ' · ' : ''}${e.mini ? '⚔ Мини-босс · ' : ''}${e.caster ? '✦ Осквернённый · ' : ''}КД ${e.ac}</div>` +
        `<div class="e-hpbar"><i style="width:${Math.max(0, Math.round((e.hp / e.maxHp) * 100))}%"></i></div>` +
        `<div class="e-hptxt">${Math.max(0, e.hp)} / ${e.maxHp}</div></div>` +
        `<div class="e-sprite">${Sprites.svg(base.sprite, 'enemy-sp', { id: e.id })}</div>`
      // ⓘ — карточка врага; stopPropagation, чтобы не срабатывал выбор цели
      d.querySelector('.e-name span')!.textContent = e.name
      const info = d.querySelector<HTMLButtonElement>('.e-info')!
      info.onclick = (ev) => {
        ev.stopPropagation()
        togglePopup(info, 'enemy', enemyRows(e, furyMove(S, e)))
      }
      d.onclick = () => {
        if (busy()) return
        targetUid = e.uid
        renderTargeting()
        onTarget()
      }
      mountGuardian(d.querySelector<SVGSVGElement>('.enemy-sp')!, e)
      host.appendChild(d)
    })
    refreshEnemyConditions()
    selectLivingTarget()
  }
  function selectLivingTarget() {
    const S = state()
    if (targetUid == null || !S.enemies.some((e) => e.uid === targetUid && e.alive)) {
      const first = S.enemies.find((e) => e.alive)
      targetUid = first ? first.uid : null
      renderTargeting()
    }
  }

  function updateEnemyBars(ev: { target: number | 'hero'; hp?: number }) {
    const e = onStage.find((enemy) => enemy.uid === ev.target)
    if (!e) return
    const u = document.querySelector(`#sc-enemies .enemy-unit[data-uid="${e.uid}"]`)
    if (!u) return
    // v=20261215r: бар цели рисуем из hp события (промежуточное значение после этого
    // удара), а не из state — плеер проигрывает события, а state к этому моменту уже
    // финален (двойная атака: после первого удара бар показывал hp минус ОБА удара —
    // «результат обоих ударов сразу», не синхронно с анимацией)

    const hp = ev?.hp ?? e.hp
    u.querySelector<HTMLElement>('.e-hpbar i')!.style.width =
      Math.max(0, Math.round((hp / e.maxHp) * 100)) + '%'
    u.querySelector('.e-hptxt')!.textContent = Math.max(0, hp) + ' / ' + e.maxHp
    // v=20261216a: toggle, не add-only — зомби, спасшийся «Стойкостью нежити» (остался
    // на 1 хите), терял отметку только с перерисовкой сцены
    u.classList.toggle('dead-u', hp <= 0)
  }

  function renderTargeting() {
    $$('#sc-enemies .enemy-unit').forEach((u) =>
      u.classList.toggle('targeted', Number(u.dataset.uid) === targetUid),
    )
  }

  return {
    applySceneTheme,
    refreshHeroSprite,
    refreshEnemyConditions,
    buildSceneStatic,
    renderEnemies,
    ensureEnemies() {
      if (onStage !== state().enemies) renderEnemies()
    },
    selectLivingTarget,
    updateEnemyBars,
    combatView,
    campHero() {
      const { key, gear } = heroAppearance(state())
      return Sprites.svg(key, 'camp-model', gear)
    },
    target: () => targetUid,
    resetTarget() {
      targetUid = null
    },
  }
}
export type Units = ReturnType<typeof sceneUnits>
