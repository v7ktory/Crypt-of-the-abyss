import { gameRect, gameMatrix } from '../app/desktop'
import { Container, Matrix, Rectangle, Sprite, Texture } from 'pixi.js'

// A model is an ordered tree. Split only at moving joints, leaving static
// adjacent paint operations together. Keep the source pivot and paint order.
const joint = '[style*="transform-origin"],[data-attack],.ha-playing,.ha-dueling,.ha-eyes,.ha-spark,.ha-fire'
const size = 416
type Layer = { parent: SVGGraphicsElement; paint: string; origin: number }
function layers(root: SVGGraphicsElement, result: Layer[] = []) {
  // Weapon geometry is relative to the grip at (0, 0), including nested
  // flame, bowstring and staff layers. Leave room on both sides of the grip.
  const origin = root.closest('.ha-wrist') ? size / 2 : 60
  let paint = ''
  const flush = () => {
    if (paint) result.push({ parent: root, paint, origin })
    paint = ''
  }
  for (const child of root.children) {
    if (child.matches('.ha-trace,.be-aim')) continue
    if (child.matches(joint) || child.querySelector(joint)) {
      flush()
      layers(child as SVGGraphicsElement, result)
    } else paint += child.outerHTML
  }
  flush()
  return result
}
// Atlas images are isolated SVG documents, so model IDs cannot collide.
async function raster(parts: Layer[]) {
  const image = new Image()
  const columns = Math.ceil(Math.sqrt(parts.length))
  const defs = document.querySelector('#svg-defs defs')!.outerHTML
  const body = parts
    .map(
      ({ paint, origin }, i) =>
        `<svg x="${(i % columns) * size}" y="${Math.floor(i / columns) * size}" width="${size}" height="${size}" viewBox="-${origin} -${origin} ${size} ${size}" overflow="hidden" stroke-linecap="round" stroke-linejoin="round">${paint}</svg>`,
    )
    .join('')
  const blob = new Blob(
    [
      `<svg xmlns="http://www.w3.org/2000/svg" width="${columns * size}" height="${Math.ceil(parts.length / columns) * size}">${defs}${body}</svg>`,
    ],
    { type: 'image/svg+xml' },
  )
  const url = URL.createObjectURL(blob)
  try {
    image.src = url
    await image.decode()
    const texture = Texture.from(image)
    return { texture, columns }
  } finally {
    URL.revokeObjectURL(url)
  }
}
export class Actor {
  readonly root = new Container()
  readonly motion = new Container()
  private pose = new Container()
  private parts: Layer[]
  private texture?: Texture
  private gone = false
  private projected = false
  private startX = 0
  private conditions?: SVGSVGElement | null
  constructor(public svg: SVGSVGElement) {
    this.parts = layers(svg)
    this.root.addChild(this.motion)
    this.motion.addChild(this.pose)
    this.root.visible = false
  }
  async load() {
    const { texture, columns } = await raster(this.parts)
    if (this.gone) {
      texture.destroy(true)
      return
    }
    this.texture = texture
    this.parts.forEach((_, i) => {
      const frame = new Rectangle((i % columns) * size, Math.floor(i / columns) * size, size, size)
      const sprite = new Sprite(new Texture({ source: texture.source, frame }))
      this.pose.addChild(sprite)
    })
  }
  begin(scene: DOMRect, webgl: boolean) {
    const rect = gameRect(this.svg)
    this.root.position.set(rect.left + rect.width / 2 - scene.left, rect.bottom - scene.top)
    this.startX = rect.left
    this.conditions = this.svg.parentElement?.querySelector<SVGSVGElement>('.condition-layer')
    // Idle and very small decorations stay live vectors. The GPU takes over
    // an entire action only when the complete atlas is ready before windup.
    this.projected = !!this.texture && webgl
    this.root.visible = this.projected
    if (this.projected) this.svg.style.opacity = '0'
  }
  draw() {
    if (this.conditions) this.conditions.style.translate = this.motion.x + 'px 0'
    if (!this.projected) {
      this.svg.style.setProperty('--travel', this.motion.x + 'px')
      return
    }
    const rect = gameRect(this.svg)
    this.parts.forEach(({ parent, origin }, i) => {
      const sprite = this.pose.children[i]
      const m = gameMatrix(parent)
      if (!m) return
      const mat = new Matrix(m.a, m.b, m.c, m.d, m.e - this.startX - rect.width / 2, m.f - rect.bottom)
      mat.append(new Matrix(1, 0, 0, 1, -origin, -origin))
      sprite.setFromMatrix(mat)
      const stance = parent.closest('.ha-dueling,.ha-playing')
      sprite.alpha = stance ? Number(getComputedStyle(stance).opacity) : 1
    })
  }
  end() {
    this.root.visible = false
    this.motion.x = 0
    this.conditions?.style.removeProperty('translate')
    this.conditions = null
    this.svg.style.removeProperty('--travel')
    this.svg.style.removeProperty('opacity')
  }
  destroy() {
    this.gone = true
    this.end()
    this.root.destroy({ children: true, texture: true, textureSource: false })
    this.texture?.destroy(true)
  }
}
