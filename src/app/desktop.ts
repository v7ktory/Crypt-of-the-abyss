// Keep a single desktop layout. Full HD sets the scale of the controls and art,
// while the centre column takes all remaining space, including on wide screens.
const referenceWidth = 1920
const referenceHeight = 1080
let scale = 1

export function desktopSize() {
  return { width: innerWidth / scale, height: innerHeight / scale }
}

export function mountDesktop(root: HTMLElement) {
  function fit() {
    if (!innerWidth || !innerHeight) return
    scale = Math.min(innerWidth / referenceWidth, innerHeight / referenceHeight)
    const { width, height } = desktopSize()
    root.style.width = width + 'px'
    root.style.height = height + 'px'
    root.style.transform = `scale(${scale})`
  }
  fit()
  window.addEventListener('resize', fit)
}

// DOM measurements include the outer transform. CSS offsets and Pixi use game pixels.
export function gameRect(element: Element) {
  const box = element.getBoundingClientRect()
  if (scale === 1) return box
  return new DOMRect(box.left / scale, box.top / scale, box.width / scale, box.height / scale)
}

export function gameMatrix(element: SVGGraphicsElement) {
  const m = element.getScreenCTM()
  if (!m || scale === 1) return m
  return new DOMMatrix([m.a / scale, m.b / scale, m.c / scale, m.d / scale, m.e / scale, m.f / scale])
}
