import { required as $, elements as $$ } from './dom'
import { configure, vault, useSession } from '../app/session'
import { Music } from '../audio/music'
import { Sound } from '../audio/sound'
import { Sprites } from '../renderer/sprites'
import { Materials } from '../renderer/materials'
import { stage } from '../renderer/stage'
import { dismissLevel } from './LevelUp'
import { closePopup } from './Popup'
import type { Overlays } from './overlays'

interface Bindings {
  dialogs: Overlays
  openMenu: () => void
  openRecords: () => void
  returnToTitle: () => void
  openInventory: () => void
  restart: () => void
  busy: () => boolean
  tempo: () => number
}
export function bindInputs(
  { dialogs, openMenu, openRecords, returnToTitle, openInventory, restart, busy, tempo }: Bindings,
  signal: AbortSignal,
) {
  const { openModal, closeModal, anyModalOpen } = dialogs
  $('#svg-defs').innerHTML = Sprites.defs()
  for (const plane of document.querySelectorAll('#scene .sc-wall, #scene .sc-floor')) {
    plane.innerHTML = Materials.stonework
  }
  // титул

  $('#btn-stats-title').onclick = openRecords
  $('#btn-rules-title').onclick = () => openModal('modal-rules')
  // создание
  $('#btn-create-back').onclick = returnToTitle
  // звук: кнопка 🔊/🔇 + тик на все кнопки + разблокировка AudioContext первым тапом
  const syncSoundBtn = () => {
    $('#btn-sound').textContent = Sound.muted() ? '🔇' : '🔊'
  }
  syncSoundBtn()
  $('#btn-sound').onclick = () => {
    Sound.toggle()
    syncSoundBtn()
  }
  // музыка: кнопка 🎵/🚫 — независимо от звуков (music.js)
  const syncMusicBtn = () => {
    $('#btn-music').textContent = Music.enabled() ? '🎵' : '🚫'
  }
  syncMusicBtn()
  $('#btn-music').onclick = () => {
    Music.toggle()
    syncMusicBtn()
  }
  Music.screen('scr-title') // стартовый экран виден сразу, но контекст — после первого тапа
  document.addEventListener(
    'pointerdown',
    () => {
      Sound.unlock()
      Music.unlock()
    },
    { once: true, signal },
  )
  document.addEventListener(
    'click',
    (e) => {
      if (e.target instanceof Element && e.target.closest('button')) Sound.click()
    },
    { signal },
  )
  // верхняя панель
  const media = matchMedia('(prefers-reduced-motion: reduce)')
  function applyMotion() {
    const speed = tempo()
    document.documentElement.dataset.motion = speed ? 'on' : 'off'
    $('#scene').classList.toggle('no-anim', !speed)
    $('#scene').style.setProperty('--condition-speed', String(speed || 1))
    $('#btn-speed').textContent = speed === 1 ? '1×' : speed === 2.2 ? '2.2×' : 'Миг'
    stage.stop()
    stage.visibility()
    if (!speed) for (const a of $('#cre-figure').getAnimations({ subtree: true })) a.cancel()
  }
  const unsubscribe = useSession.subscribe((s, prev) => {
    const a = s.settings,
      b = prev.settings
    if (a.motion !== b.motion || a.speed !== b.speed) applyMotion()
    if (a.music !== b.music) syncMusicBtn()
    if (a.sound !== b.sound) syncSoundBtn()
  })
  media.addEventListener('change', applyMotion, { signal })
  applyMotion()
  $('#btn-speed').onclick = () => {
    const v = vault.data.settings.speed
    configure({ speed: v === 1 ? 2.2 : v === 2.2 ? 0 : 1 })
  }

  $('#btn-inv').onclick = openInventory
  $('#btn-rules').onclick = () => openModal('modal-rules')
  $('#btn-menu').onclick = openMenu
  // смерть
  $('#btn-death-new').onclick = () => restart()
  $('#btn-death-menu').onclick = returnToTitle
  // закрытие модалок
  $$('.modal-close[data-close]').forEach((b) => (b.onclick = () => closeModal(b.dataset.close!)))
  $$('.modal').forEach((m) => {
    m.addEventListener(
      'click',
      (e) => {
        if (e.target !== m) return
        if (m.id === 'modal-victory') return // победа требует явного выбора
        if (m.id === 'modal-level') return dismissLevel()
        m.classList.add('hidden')
      },
      { signal },
    )
  })
  // клик по своему персонажу (герой в сцене / кукла в инвентаре) — весёлый подскок (v=au)
  document.addEventListener(
    'click',
    (e) => {
      const host = e.target instanceof Element ? e.target.closest('#sc-hero, .doll') : null
      if (!host) return
      const sp = host.id === 'sc-hero' ? host : host.querySelector('.dd-sp')
      if (!sp) return
      sp.classList.remove('dd-hop')
      getComputedStyle(sp).animationName // сброс анимации при быстрых кликах подряд
      sp.classList.add('dd-hop')
      const off = () => sp.classList.remove('dd-hop')
      sp.addEventListener('animationend', off, { once: true })
      setTimeout(off, 1300) // страховка: темп «мгновенно» не даёт animationend
    },
    { signal },
  )
  // горячие клавиши
  document.addEventListener(
    'keydown',
    (e) => {
      if (!(e.target instanceof Element) || document.querySelector('dialog[open]')) return
      // Escape закрывает окно и после переключения флажка. Поля ввода и списки обрабатывают его сами.
      if (e.target.matches('select, input:not([type="checkbox"])')) return
      if (e.key === 'Escape') {
        if (closePopup()) return
        const open = $$('.modal').filter((m) => !m.classList.contains('hidden'))
        if (open.length) {
          const m = open[open.length - 1]
          if (m.id === 'modal-victory') return // победа требует явного выбора
          if (m.id === 'modal-level') return dismissLevel()
          m.classList.add('hidden')
        }
        return
      }
      if (e.target.matches('input') || e.ctrlKey || e.altKey || e.metaKey) return
      if ($('#scr-game').classList.contains('hidden') || anyModalOpen() || busy()) return
      if (e.key === 'i' || e.key === 'I' || e.key === 'ш' || e.key === 'Ш') {
        openInventory()
        return
      }
      if (e.target.closest('button,[role=button]') && e.target.matches(':focus-visible')) return
      const { popup, actions } = useSession.getState()
      if ((e.key === ' ' || e.key === 'Enter') && !popup && actions?.canAttack) {
        e.preventDefault()
        $('#btn-attack').click()
      }
    },
    { signal },
  )
  return unsubscribe
}
