// The UI, SVG models and both canvas layers share one Full HD coordinate system.
export const WIDTH = 1920
export const HEIGHT = 1080
let scale = 1
let left = 0
let top = 0

export function mountDesktop(root: HTMLElement) {
  root.style.width = WIDTH + 'px'
  root.style.height = HEIGHT + 'px'
  function fit() {
    scale = Math.min(1, innerWidth / WIDTH, innerHeight / HEIGHT) || 1
    left = (innerWidth - WIDTH * scale) / 2
    top = (innerHeight - HEIGHT * scale) / 2
    root.style.transform = `translate(${left}px, ${top}px) scale(${scale})`
  }
  fit()
  window.addEventListener('resize', fit)
}

// DOM measurements include the outer transform. CSS offsets and Pixi use game pixels.
export function gameRect(element: Element) {
  const box = element.getBoundingClientRect()
  if (scale === 1 && !left && !top) return box
  return new DOMRect(
    (box.left - left) / scale,
    (box.top - top) / scale,
    box.width / scale,
    box.height / scale,
  )
}

export function gameMatrix(element: SVGGraphicsElement) {
  const m = element.getScreenCTM()
  if (!m || (scale === 1 && !left && !top)) return m
  return new DOMMatrix([
    m.a / scale,
    m.b / scale,
    m.c / scale,
    m.d / scale,
    (m.e - left) / scale,
    (m.f - top) / scale,
  ])
}
