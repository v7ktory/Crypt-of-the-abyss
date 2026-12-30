import { required as $, elements as $$ } from './dom'
import { icons, labels as KIND_RU, rarity as rarCls } from './itemView'
import { gameRect, desktopSize } from '../app/desktop'
import type { GameState, GameEvent, Item } from '../engine/types'
import { Engine } from '../engine/rules'
import { closePopup } from './Popup'
export function overlays(state: () => GameState | undefined, signal: AbortSignal) {
  const itemIcon = (it: Item) => icons[it.kind] ?? '❓'
  function openModal(id: string) {
    closePopup()
    $('#' + id).classList.remove('hidden')
  }
  function closeModal(id: string) {
    $('#' + id).classList.add('hidden')
    hideItemTip()
  }
  function anyModalOpen() {
    return $$('.modal').some((m) => !m.classList.contains('hidden'))
  }

  let toastTimer: ReturnType<typeof setTimeout>
  function toast(msg: string, ms?: number) {
    const t = $('#toast')
    t.textContent = msg
    t.classList.remove('hidden')
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => t.classList.add('hidden'), ms || 2200)
  }

  function lootPopup(ev: Extract<GameEvent, { t: 'loot' }>) {
    const host = $('#popups')
    const d = document.createElement('div')
    d.className = 'loot-card'
    d.innerHTML =
      `<div class="lc-top"><span class="lc-ico">${itemIcon(ev.item)}</span>` +
      `<span class="lc-name ${rarCls(ev.item)}">${Engine.itemName(ev.item)}</span></div>` +
      `<div class="lc-desc">${Engine.itemDesc(ev.item)}</div>` +
      `<div class="lc-from">добыто: ${ev.from || '—'}</div>`
    host.appendChild(d)
    while (host.children.length > 4) host.firstElementChild!.remove()
    setTimeout(() => {
      d.classList.add('out')
      setTimeout(() => d.remove(), 500)
    }, 3200)
  }

  window.addEventListener('resize', hideItemTip, { signal })

  let tipFor: HTMLElement | null = null
  function showItemTip(sl: HTMLElement) {
    const s = state()
    const it = s?.inv.find((i) => i.uid === s.eq[sl.dataset.slot!])
    if (!it) {
      hideItemTip()
      return
    }
    if (tipFor === sl) return
    tipFor = sl
    const t = $('#item-tip')
    t.innerHTML =
      `<div class="it-name ${rarCls(it)}">${itemIcon(it)} ${Engine.itemName(it)}</div>` +
      `<div class="it-kind">${KIND_RU[it.kind] || it.kind}</div>` +
      `<div class="it-desc">${Engine.itemDesc(it)}</div>` +
      (Engine.itemValue(it) ? `<div class="it-val">💰 ${Engine.itemValue(it)} зол.</div>` : '')
    t.classList.remove('hidden')
    const { width, height } = desktopSize()
    const r = gameRect(sl)
    const tw = t.offsetWidth,
      th = t.offsetHeight
    let x = r.right + 10 // справа от слота, если влезает
    if (x + tw > width - 8) x = r.left - tw - 10
    if (x < 8) x = 8
    let y = Math.min(r.top, height - th - 8)
    if (y < 8) y = 8
    t.style.left = x + 'px'
    t.style.top = y + 'px'
  }
  function hideItemTip() {
    if (!tipFor) return
    tipFor = null
    $('#item-tip').classList.add('hidden')
  }
  document.addEventListener(
    'mouseover',
    (e) => {
      const sl = e.target instanceof Element ? e.target.closest<HTMLElement>('.doll-slot.filled') : null
      if (sl) showItemTip(sl)
      else hideItemTip()
    },
    { signal },
  )
  document.addEventListener('scroll', hideItemTip, { capture: true, signal })

  return { openModal, closeModal, anyModalOpen, toast, lootPopup, hideItemTip }
}
export type Overlays = ReturnType<typeof overlays>
