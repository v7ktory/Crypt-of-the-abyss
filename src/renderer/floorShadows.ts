import { gameRect } from '../app/desktop'
const ns = 'http://www.w3.org/2000/svg'
let nextId = 0

// A projection of the live model group, excluding the outer SVG's opacity,
// selection glow and travel transform. Pixi hides that SVG during melee.
export class FloorShadows {
  private shadows = new Map<SVGSVGElement, SVGSVGElement>()
  private travel = new WeakMap<SVGSVGElement, number>()
  private resize = new ResizeObserver(() => this.layout())
  private mutations = new MutationObserver(() => this.sync())
  private enabled = false
  constructor(
    private host: HTMLElement,
    private layer: HTMLElement,
  ) {}
  enable(value: boolean) {
    if (this.enabled === value) return
    this.enabled = value
    if (value) {
      for (const id of ['sc-hero', 'sc-enemies', 'sc-prop']) {
        const parent = this.host.querySelector('#' + id)!
        this.mutations.observe(parent, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ['class'],
        })
      }
      this.sync()
    } else {
      this.mutations.disconnect()
      this.resize.disconnect()
      for (const shadow of this.shadows.values()) shadow.remove()
      this.shadows.clear()
    }
  }
  private sync() {
    if (!this.enabled) return
    const models = this.host.querySelectorAll<SVGGraphicsElement>(
      '#sc-hero .ha-model,#sc-enemies .be-model,#sc-prop .coffer,#sc-prop .spring,#sc-prop .town-merchant',
    )
    const current = new Set<SVGSVGElement>()
    for (const model of models) {
      const svg = model.ownerSVGElement!
      current.add(svg)
      if (!this.shadows.has(svg)) {
        if (!model.id) model.id = 'cast-model-' + ++nextId
        const projection = document.createElementNS(ns, 'svg')
        projection.setAttribute('viewBox', '0 0 100 140')
        projection.setAttribute('preserveAspectRatio', 'xMidYMax meet')
        projection.setAttribute('aria-hidden', 'true')
        projection.classList.add('floor-shadow')
        const silhouette = document.createElementNS(ns, 'use')
        silhouette.setAttribute('href', '#' + model.id)
        projection.append(silhouette)
        this.layer.append(projection)
        this.shadows.set(svg, projection)
      }
    }
    for (const [svg, shadow] of this.shadows) {
      if (current.has(svg)) continue
      shadow.remove()
      this.shadows.delete(svg)
    }
    this.resize.disconnect()
    this.resize.observe(this.host)
    for (const svg of this.shadows.keys()) this.resize.observe(svg)
    this.layout()
  }
  private layout() {
    for (const svg of this.shadows.keys()) this.place(svg, this.travel.get(svg))
  }
  place(svg: SVGSVGElement, travel = 0) {
    const shadow = this.shadows.get(svg)
    if (!shadow) return
    this.travel.set(svg, travel)
    const box = gameRect(svg),
      scene = gameRect(this.layer)
    if (!scene.width || !box.height) return
    const x = box.left - scene.left + travel,
      y = box.top - scene.top
    const offset = (x + box.width / 2) / scene.width - 0.5
    // The light comes from the gateway behind the actors. Foreshorten
    // the silhouette along the floor and shear it away from that light.
    const reach = Math.min(0.38, ((scene.height - y - box.height * 0.96) / Math.max(1, box.height)) * 0.94)
    shadow.style.width = box.width + 'px'
    shadow.style.height = box.height + 'px'
    shadow.style.transform = `translate(${x}px,${y}px) matrix(1,0,${-offset * 1.1},${-Math.max(0.09, reach)},0,0)`
    shadow.style.opacity = svg.classList.contains('dying') ? '0' : '1'
  }
}
