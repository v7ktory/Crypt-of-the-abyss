// Для постоянных узлов оболочки. Временные эффекты и спрайты могут отсутствовать.
export function required<T extends Element = HTMLElement>(selector: string) {
  const el = document.querySelector<T>(selector)
  if (!el) throw new Error('В интерфейсе отсутствует ' + selector)
  return el
}
export function elements<T extends Element = HTMLElement>(selector: string) {
  return Array.from(document.querySelectorAll<T>(selector))
}
