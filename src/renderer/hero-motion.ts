import type { HeroClass } from '../engine/types'
import type { Weight } from './melee'
import { HeroArt } from './heroes'

type Root = Element | null | undefined
type Stroke = { ranged?: boolean; spell?: boolean; aim?: number; weight?: Weight }

// Двигаем только суставы внутри SVG: перемещение по сцене, прыжок и
// эффекты движка по-прежнему управляют внешней фигурой.
export const HeroMotion = (() => {
  const active = new WeakMap<Element, Animation>()
  function sequence(root: Root, speed: number, duration: number) {
    return (name: string, keys: number[][]) => {
      const joint = root?.querySelector('.ha-' + name)
      if (!speed || !joint?.animate) return
      active.get(joint)?.cancel()
      const frames = keys.map(([offset, deg, x = 0, y = 0]) => ({
        offset,
        transform: `translate(${x}px,${y}px) rotate(${deg}deg)`,
        easing: 'cubic-bezier(.32,0,.4,1)',
      }))
      active.set(joint, joint.animate(frames, { duration: duration / speed }))
    }
  }

  // Углы суставов в исходной позе замаха и в точке контакта.
  const styles = {
    fighter: { lean: 6, pull: -37, cut: 61, elbow: 19 },
    paladin: { lean: 5, pull: -52, cut: 73, elbow: 24 },
    rogue: { lean: 9, pull: -18, cut: 45, elbow: 16 },
    bard: { lean: 5, pull: -22, cut: 48, elbow: 12 },
    sorcerer: { lean: 4, pull: -19, cut: 32, elbow: 10 },
  }
  // Короткий след остаётся в локальных координатах фигуры и не
  // зависит от того, в бою она или на экране выбора.
  const marks = {
    fighter: 'M87 7Q239 8 255 148Q219 29 87 7M154 8Q221 24 245 84Q219 32 154 8',
    paladin: 'M205 5 212 76 252 85 214 94 205 171 196 94 158 85 197 76Z',
    rogue: 'M56 172 260 65 192 108ZM74 186 251 91 215 118Z',
    bard: 'M14 110V70L47 60V97a10 7 0 1 1-4-5V70L18 78V110a10 7 0 1 1-4-6ZM162 84V46L181 57 167 55V84a10 7 0 1 1-5-6Z',
    sorcerer:
      'M32 46 40 95 80 110 40 118 32 169 24 118 -16 110 24 95ZM9 56 13 67 24 70 13 73 9 84 5 73 -6 70 5 67Z',
  }
  function trace(root: Root, cls: HeroClass, speed: number, spell: boolean | undefined, aim: number) {
    const node = root?.querySelector<SVGGElement>('.ha-trace')
    if (!node?.animate) return
    const tone = HeroArt.accent(cls)
    node.innerHTML = `<path d="${marks[cls]}" transform="rotate(${aim * 38} 110 120)" fill="#fff3ce" stroke="${tone}" stroke-width="1.5"/>`
    node.style.filter = `drop-shadow(0 0 5px ${tone})`
    active.get(node)?.cancel()
    active.set(
      node,
      node.animate(
        [
          { opacity: 0, transform: 'translate(-8px,8px)' },
          { opacity: 1, transform: 'none', offset: 0.32 },
          { opacity: 0, transform: spell ? 'translate(6px,-48px)' : 'translate(15px,12px)' },
        ],
        { delay: (spell ? 60 : 320) / speed, duration: (spell ? 560 : 310) / speed },
      ),
    )
  }
  function attack(
    root: Root,
    cls: HeroClass,
    speed: number,
    { ranged, spell, aim = 0, weight = 'normal' }: Stroke = {},
  ) {
    if (!speed) return
    if (!ranged || spell) trace(root, cls, speed, spell, aim)
    if (spell || ranged) {
      const move = sequence(root, speed, spell ? 630 : 720)
      move('pose', [
        [0, 0],
        [0.22, -3],
        [0.38, 4],
        [1, 0],
      ])
      if (root?.querySelector('.ha-strum')) {
        move('strum', [
          [0, 0],
          [0.2, -19],
          [0.32, 16],
          [0.51, -11],
          [0.65, 13],
          [1, 0],
        ])
      } else {
        move('arm', [
          [0, 0],
          [0.24, -20],
          [0.4, -9, 4, -3],
          [1, 0],
        ])
        move('guard', [
          [0, 0],
          [0.25, cls === 'bard' ? -12 : 22],
          [0.48, 8],
          [1, 0],
        ])
      }
      move('cape', [
        [0, 0],
        [0.42, 11],
        [1, 0],
      ])
      if (spell) {
        move('spark', [
          [0, 0],
          [0.3, 25, 0, -18],
          [0.65, -10, 0, -6],
          [1, 0],
        ])
        const model = root?.querySelector('.ha-model')
        model?.animate?.(
          [
            { filter: 'none' },
            { filter: `drop-shadow(0 0 7px ${HeroArt.accent(cls)})`, offset: 0.35 },
            { filter: 'none' },
          ],
          { duration: 620 / speed },
        )
      } else {
        move('string', [
          [0, 0],
          [0.35, 0, -12],
          [0.44, 0, 4],
          [0.54, 0, -2],
          [1, 0],
        ])
      }
      return
    }
    const move = sequence(root, speed, 720)
    if (cls === 'bard') {
      root?.querySelectorAll('.ha-playing, .ha-dueling').forEach((layer) => {
        const rest = layer.classList.contains('ha-playing') ? 1 : 0
        active.get(layer)?.cancel()
        active.set(
          layer,
          layer.animate(
            [
              { opacity: rest },
              { opacity: 1 - rest, offset: 0.12 },
              { opacity: 1 - rest, offset: 0.87 },
              { opacity: rest },
            ],
            { duration: 720 / speed },
          ),
        )
      })
    }
    const { lean, pull, cut, elbow } = styles[cls]
    const load = weight === 'heavy' ? 1.3 : weight === 'light' ? 0.7 : 1
    // Перенос веса на переднюю ногу опережает движение кисти.
    move('pose', [
      [0, 0],
      [0.29, -3 * load, -2, 4 * load],
      [0.48, lean * 0.45, 1, 2],
      [0.6, lean, 3, 1],
      [0.7, lean * 0.94, 3, 2],
      [0.88, 1, 0, 1],
      [1, 0],
    ])
    move('lead', [
      [0, 0],
      [0.34, 3, 0, -6 * load],
      [0.51, -5 * load, 0, -2],
      [0.74, -5 * load, 0, -2],
      [0.89, -2, 0, -4],
      [1, 0],
    ])
    move('trail', [
      [0, 0],
      [0.29, -1, 0, -3 * load],
      [0.58, 2 * load, 0, -1],
      [0.72, 2 * load],
      [1, 0],
    ])
    move('head', [
      [0, 0],
      [0.38, 5],
      [0.6, -lean + aim * 12],
      [1, 0],
    ])
    move('arm', [
      [0, 0],
      [0.4, -16],
      [0.58, -10 + aim * 18, 3, -2],
      [0.74, 2],
      [1, 0],
    ])
    move('elbow', [
      [0, 0],
      [0.4, -11],
      [0.6, elbow + aim * 13],
      [1, 0],
    ])
    move('wrist', [
      [0, 0],
      [0.44, pull * load],
      [0.6, cut + aim * 18],
      [0.71, cut + aim * 20 + 10 * load],
      [1, 0],
    ])
    move('cape', [
      [0, 0],
      [0.45, -5 * load],
      [0.73, 13 * load],
      [0.92, -2],
      [1, 0],
    ])
    if (cls === 'rogue')
      move('guard', [
        [0, 0],
        [0.32, 34],
        [0.51, -31],
        [0.73, 15],
        [1, 0],
      ])
    else
      move('guard', [
        [0, 0],
        [0.36, -12],
        [0.62, 19],
        [1, 0],
      ])
  }
  function react(root: Root, speed: number, kind: string) {
    const move = sequence(root, speed, 350)
    const block = kind === 'block'
    move('pose', [
      [0, 0],
      [0.26, block ? -3 : -7, 0, block ? 6 : 1],
      [1, 0],
    ])
    move('head', [
      [0, 0],
      [0.35, kind === 'hit' ? -13 : 6],
      [1, 0],
    ])
    move('guard', [
      [0, 0],
      [0.26, block ? -49 : 15, block ? 17 : 0, block ? -12 : 0],
      [0.46, block ? -43 : 8],
      [1, 0],
    ])
    move('arm', [
      [0, 0],
      [0.35, block ? -14 : 15],
      [1, 0],
    ])
  }
  return { attack, react }
})()
