import type { HeroClass } from '../engine/types'
import type { ComboStep, Weight } from './melee'
import { nextStrike, type Strike } from './strikes'
import { HeroArt } from './heroes'

type Root = Element | null | undefined
type Stroke = {
  ranged?: boolean
  spell?: boolean
  aim?: number
  weight?: Weight
  step?: ComboStep
  strike?: Strike
}

// Двигаем только суставы внутри SVG: перемещение по сцене, прыжок и
// эффекты движка по-прежнему управляют внешней фигурой.
export const HeroMotion = (() => {
  const active = new WeakMap<Element, Animation>()
  // Общая промежуточная стойка соединяет конец одного удара с началом другого.
  const ready: Record<string, number[]> = {
    pose: [4, 2, 3],
    head: [-3],
    lead: [-4, 0, -2],
    trail: [2],
    arm: [-4],
    elbow: [16],
    wrist: [64],
    guard: [12],
    cape: [6],
  }
  const meleeDuration = 720
  const linkDuration = 600
  function sequence(root: Root, speed: number, duration: number, step?: ComboStep) {
    const end = step?.more ? linkDuration : duration
    // Не сдвигаем контакт на 60% исходной шкалы, сжимаем только возврат.
    const impact = duration * 0.6
    const time = (p: number) => (p <= 0.6 ? p * duration : impact + ((p - 0.6) / 0.4) * (end - impact))
    return (name: string, keys: number[][]) => {
      const joint = root?.querySelector('.ha-' + name)
      if (!speed || !joint?.animate) return
      active.get(joint)?.cancel()
      const link = ready[name]
      if (step?.hit && link) keys[0] = [0, ...link]
      if (step?.more && link) keys[keys.length - 1] = [1, ...link]
      const frames = keys.map(([offset, deg, x = 0, y = 0]) => ({
        offset: step?.more ? time(offset) / end : offset,
        transform: `translate(${x}px,${y}px) rotate(${deg}deg)`,
        easing: 'cubic-bezier(.32,0,.4,1)',
      }))
      active.set(
        joint,
        joint.animate(frames, { duration: end / speed, fill: step?.more ? 'forwards' : 'none' }),
      )
    }
  }

  // Углы суставов в исходной позе замаха и в точке контакта.
  const styles = {
    fighter: { lean: 6, pull: 4, cut: 61, elbow: 19 },
    paladin: { lean: 5, pull: 3, cut: 73, elbow: 24 },
    rogue: { lean: 9, pull: -10, cut: 45, elbow: 16 },
    bard: { lean: 5, pull: -4, cut: 48, elbow: 12 },
    sorcerer: { lean: 4, pull: 1, cut: 32, elbow: 10 },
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
    { ranged, spell, aim = 0, weight = 'normal', step, strike }: Stroke = {},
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
    const motion = strike ?? nextStrike(root ?? null, cls)
    const duration = step?.more ? linkDuration : meleeDuration
    const move = sequence(root, speed, meleeDuration, step)
    if (cls === 'bard') {
      root?.querySelectorAll('.ha-playing, .ha-dueling').forEach((layer) => {
        const rest = layer.classList.contains('ha-playing') ? 1 : 0
        active.get(layer)?.cancel()
        active.set(
          layer,
          layer.animate(
            [
              { opacity: step?.hit ? 1 - rest : rest },
              { opacity: 1 - rest, offset: 0.12 },
              { opacity: 1 - rest, offset: 0.87 },
              { opacity: step?.more ? 1 - rest : rest },
            ],
            { duration: duration / speed, fill: step?.more ? 'forwards' : 'none' },
          ),
        )
      })
    }
    const { pull, cut, elbow } = styles[cls]
    const thrust = motion === 'thrust'
    const rise = motion === 'rise'
    const high = motion === 'overhead'
    const lean = styles[cls].lean + (thrust ? 4 : high ? 2 : 0)
    const load = weight === 'heavy' ? 1.3 : weight === 'light' ? 0.7 : 1
    // Перенос веса на переднюю ногу опережает движение кисти.
    move('pose', [
      [0, 0],
      [0.29, (high ? -6 : -3) * load, thrust ? -7 : -2, rise ? 7 : high ? -1 : 4 * load],
      [0.48, lean * 0.45, 1, rise ? 9 : 2],
      [0.6, lean, thrust ? 10 : 3, high ? 3 : 1],
      [0.7, lean * 0.94, thrust ? 8 : 3, high ? 4 : 2],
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
      [0.58, load, 0, lean * 0.72],
      [0.72, load, 0, lean * 0.54],
      [1, 0],
    ])
    move('head', [
      [0, 0],
      [0.38, 5],
      [0.6, -lean + aim * 12],
      [1, 0],
    ])
    // Кисть остаётся на рукояти. Меняем траекторию от плеча и локтя.
    const drop = aim * 18
    if (thrust) {
      // Клинок выравнивается до выпада. Предплечье разгибается вдоль цели.
      move('arm', [
        [0, 0],
        [0.33, 8, -3, 1],
        [0.6, -34 + drop, 5, -2],
        [0.72, -29 + drop],
        [1, 0],
      ])
      move('elbow', [
        [0, 0],
        [0.36, -23],
        [0.6, 48 + aim * 10],
        [0.74, 36],
        [1, 0],
      ])
      move('wrist', [
        [0, 0],
        [0.34, 78],
        [0.6, cls === 'rogue' ? 43 : 54],
        [0.72, 55],
        [1, 0],
      ])
    } else if (rise) {
      // Обратный срез от бедра с проводкой вверх.
      move('arm', [
        [0, 0],
        [0.36, 8, 1, 6],
        [0.6, -21 + drop, 3, -2],
        [0.75, -32],
        [1, 0],
      ])
      move('elbow', [
        [0, 0],
        [0.39, 42],
        [0.6, elbow + 8 + aim * 13],
        [0.76, 3],
        [1, 0],
      ])
      move('wrist', [
        [0, 0],
        [0.4, 86],
        [0.6, cut - 5 + drop],
        [0.76, 10 + drop],
        [1, 0],
      ])
    } else if (high) {
      // Рука поднимается выше плеча, корпус следует за оружием вниз.
      move('arm', [
        [0, 0],
        [0.36, -85, 0, -6],
        [0.6, -14 + drop, 4, 0],
        [0.74, 5],
        [1, 0],
      ])
      move('elbow', [
        [0, 0],
        [0.4, 20],
        [0.6, elbow + 3 + aim * 13],
        [0.74, 29],
        [1, 0],
      ])
      move('wrist', [
        [0, 0],
        [0.42, 38],
        [0.6, cut + drop],
        [0.74, cut + 18 + drop],
        [1, 0],
      ])
    } else {
      move('arm', [
        [0, 0],
        [0.4, -25],
        [0.58, -10 + drop, 3, -2],
        [0.74, 2],
        [1, 0],
      ])
      move('elbow', [
        [0, 0],
        [0.4, 1],
        [0.6, elbow + aim * 13],
        [1, 0],
      ])
      move('wrist', [
        [0, 0],
        [0.44, pull * load],
        [0.6, cut + drop],
        [0.71, cut + aim * 20 + 10 * load],
        [1, 0],
      ])
    }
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
        [0.32, rise ? -22 : 34],
        [0.51, rise ? 36 : -31],
        [0.73, 15],
        [1, 0],
      ])
    else
      move('guard', [
        [0, 0],
        [0.36, high ? -26 : -12],
        [0.62, cls === 'paladin' && thrust ? -32 : thrust ? 31 : 19, cls === 'paladin' && thrust ? 16 : 0],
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
