const focusable = 'button:enabled,input:enabled,select:enabled,[tabindex="0"]'
export function accessibility() {
  let current: HTMLElement | undefined
  let opener: HTMLElement | null = null
  const modal = () => [...document.querySelectorAll<HTMLElement>('.modal:not(.hidden)')].at(-1)
  function update() {
    const next = modal()
    if (current === next) return
    if (!current) opener = document.activeElement as HTMLElement
    current = next
    if (next) {
      const title = next.querySelector('h2,h3')
      if (title) next.setAttribute('aria-label', title.textContent ?? '')
      ;(next.querySelector<HTMLElement>(focusable) ?? next).focus()
    } else opener?.focus()
  }
  function trap(e: KeyboardEvent) {
    if (e.key !== 'Tab' || !current || document.querySelector('dialog[open]')) return
    const items = [...current.querySelectorAll<HTMLElement>(focusable)].filter(
      (el) => el.getClientRects().length,
    )
    const pos = items.indexOf(document.activeElement as HTMLElement)
    if (pos < 0 || (e.shiftKey ? pos === 0 : pos === items.length - 1)) {
      e.preventDefault()
      ;(items.at(e.shiftKey ? -1 : 0) ?? current).focus()
    }
  }
  const observer = new MutationObserver(update)
  document
    .querySelectorAll('.modal')
    .forEach((el) => observer.observe(el, { attributes: true, attributeFilter: ['class'] }))
  document.addEventListener('keydown', trap)
  return () => {
    observer.disconnect()
    document.removeEventListener('keydown', trap)
  }
}
