import { useLayoutEffect, useRef } from 'react'
import { desktopSize, gameRect } from '../app/desktop'
import { patch, useSession } from '../app/session'
import type { PopupModel, PopupRow } from './popupView'

const titles = {
  abilities: 'Умения',
  item: 'Предметы',
  enemy: 'Сведения о враге',
  slotbet: 'Ставка предметом',
}

export function closePopup() {
  const popup = useSession.getState().popup
  if (!popup) return false
  if (document.activeElement?.closest('#pop-panel')) popup.anchor.focus({ preventScroll: true })
  patch({ popup: undefined })
  return true
}

export function togglePopup(anchor: HTMLElement, kind: PopupModel['kind'], rows: PopupRow[]) {
  if (useSession.getState().popup?.anchor === anchor) {
    closePopup()
    return
  }
  patch({ popup: { anchor, kind, rows } })
}

function position(panel: HTMLElement, anchor: HTMLElement) {
  if (!anchor.isConnected) return closePopup()
  const { width, height } = desktopSize()
  const box = gameRect(anchor)
  const sidebar = anchor.closest('#hero-panel')
  const x = sidebar ? gameRect(sidebar).right + 8 : box.left
  const y = sidebar ? box.top : box.bottom + 5
  panel.style.left = Math.max(8, Math.min(x, width - panel.offsetWidth - 8)) + 'px'
  panel.style.top = Math.max(8, Math.min(y, height - panel.offsetHeight - 8)) + 'px'
}

function Row({ row }: { row: PopupRow }) {
  const { label, tag, desc, disabled, activate } = row
  const content = (
    <>
      <span className="pp-name">
        {label}
        {tag && <span className="pp-tag">{tag}</span>}
      </span>
      {desc && <div className="pp-desc">{desc}</div>}
    </>
  )
  if (!activate) return <div className="pp-item">{content}</div>
  return (
    <button
      type="button"
      className="pp-item"
      disabled={disabled}
      onClick={() => {
        closePopup()
        activate()
      }}
    >
      {content}
    </button>
  )
}

export function Popup() {
  const popup = useSession((s) => s.popup)
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (!popup) return
    const { anchor } = popup
    const panel = ref.current!
    const place = () => position(panel, anchor)
    panel.scrollTop = 0
    place()
    if (anchor.matches(':focus-visible'))
      panel.querySelector<HTMLButtonElement>('button:enabled')?.focus({ preventScroll: true })
    // Проверяем клик до обработчика кнопки, которая может открыть другую панель.
    function outside(event: MouseEvent) {
      const target = event.target
      if (target instanceof Node && !panel.contains(target) && !anchor.contains(target)) closePopup()
    }
    document.addEventListener('click', outside, true)
    window.addEventListener('resize', place)
    return () => {
      document.removeEventListener('click', outside, true)
      window.removeEventListener('resize', place)
    }
  }, [popup])
  return (
    <div
      id="pop-panel"
      ref={ref}
      className={popup ? '' : 'hidden'}
      role="group"
      aria-label={popup && titles[popup.kind]}
    >
      {popup?.rows.map((row, i) => (
        <Row key={i} row={row} />
      ))}
      {popup && !popup.rows.length && <div className="inv-empty">— пусто —</div>}
    </div>
  )
}
