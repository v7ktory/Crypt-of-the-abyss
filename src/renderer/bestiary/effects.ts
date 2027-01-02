import { gameRect, gameMatrix } from '../../app/desktop'
import type { Kind, Style, Special } from '../enemy-motion'
import { at, bone, fill, repeat, scratch } from './ink'

const slash = 'M-74 55Q-46 -38 70 -53Q-39 -25 -74 55M-46 17Q-1 -27 73 -35Q6 -16 -46 17'
const claw = repeat(3, (i) => `M${-74 + i * 21} -70q50 29 89 128q-33 -52 -89 -128`)
const hollow =
  'M-70 -8Q-45 -61 11 -60L-6 -38Q38 -52 63 -21Q11 -34 -44 -7L-25 -28ZM68 5Q39 85 -31 56L-16 45L-62 27L-13 30L15 10L8 37Z'
const bite = repeat(
  5,
  (i) => `M${-52 + i * 22} -40l10 ${i % 2 ? 25 : 38}l7 -32ZM${-50 + i * 22} 43l9 ${i % 2 ? -28 : -38}l7 31Z`,
)
const burst =
  'M-78 3L-29 -6L-56 -33L-10 -14L-15 -69L9 -21L35 -51L21 -16L75 -35L23 3L58 29L15 16L29 69L1 28L-17 56L-13 12L-66 37L-30 6Z'
const point = 'M-75 -1L52 -9L34 -3L79 0L45 4L58 11ZM-43 4L-24 23L-6 7ZM-48 -6L-29 -27L-12 -9Z'
const ice = repeat(6, (i) => `M${-55 + i * 20} ${-46 + (i % 2) * 28}l-1 35l28 -62Z`)
const strokes: Record<Style, string> = {
  cut: slash,
  thrust: point,
  chop: 'M-40 -76L36 68L11 48L18 76L-5 36L-1 50Z',
  crush: burst,
  smash: burst,
  stomp: burst,
  pincer: bite,
  rake: claw,
  dive: claw,
  pounce: claw,
  lash: slash,
  sting: point,
  shards: ice,
  drain: hollow,
  burn: hollow,
  maw: bite,
  bite,
  flurry: slash + 'M-63 -56Q31 -18 66 64Q34 10 -63 -56',
  bow: point,
  bolt: point,
  knife: point,
}
const pigment: Partial<Record<Kind, string>> = {
  ancient_white_dragon: '#b1faff',
  dragon: '#a9eaff',
  icedevil: '#66eaff',
  sirena: '#86ffee',
  firegiant: '#ff7827',
  fireelemental: '#ff9c28',
  pitfiend: '#ff571d',
  specter: '#77ffeb',
  deathknight: '#5fe2e2',
  basilisk: '#d7db6b',
  erinni: '#cedf46',
  anaconda: '#c6df4e',
  rat: '#e6c63c',
  marilith: '#ffb75c',
  mummy: '#ccab65',
}
export function accent(kind: Kind) {
  return pigment[kind] ?? '#fc6340'
}
export function impact(style: Style) {
  const d = strokes[style]
  return `<svg viewBox="-80 -80 160 160"><path d="${d}" stroke="#210f14" stroke-width="4" fill="currentColor"/>${at(0, 0, fill(d, '#fff7d5'), 0.76)}</svg>`
}
export function projectile(style: Style) {
  const shape =
    style === 'shards'
      ? fill('M-42 0L14 -9L49 0L10 11Z', '#69dbed') + fill('M-33 0L17 -6L44 0L15 2L8 9Z', '#fff')
      : style === 'knife'
        ? fill('M-35 -3H-15L-11 -11L-6 -5L17 -7L47 0L11 8L-11 5L-15 12L-17 3H-35Z', bone) +
          fill('M-8 0L42 0L9 6L-5 4Z', '#6e6c7b')
        : fill('M-44 -9L-26 -7L-12 -2H22L18 -9L47 0L18 9L22 2L-12 3L-26 8H-44L-34 0Z', bone)
  return `<svg viewBox="-50 -15 100 30">${shape}</svg>`
}
export function wave(type: Special, kind: Kind) {
  const path =
    type === 'song' || type === 'cry'
      ? repeat(4, (i) =>
          at(
            30 + i * 51,
            0,
            scratch('M0 -46Q62 0 0 46', 'currentColor', 6 - i) +
              fill('M-1 -47Q71 0 0 45Q48 0 -1 -47', '#fff'),
            0.45 + i * 0.36,
          ),
        )
      : type === 'dirtytrick' && kind === 'eric_pinsow'
        ? repeat(25, (i) =>
            at(
              31 + i * 8,
              Math.sin(i * 42) * i * 1.6,
              fill('M-7 0L-1 -3L4 2L-1 4Z', i % 3 ? bone : '#aa8661'),
            ),
          )
        : type === 'gaze'
          ? fill('M0 0L213 -21L245 0L212 21Z', 'currentColor') +
            fill('M7 0L216 -9L240 0L216 9Z', '#fffbcb') +
            fill('M193 0L217 -22L211 1L217 22Z')
          : kind === 'deathknight' || kind === 'glabrezu'
            ? repeat(4, (i) =>
                scratch(`M0 0Q82 ${i * 51 - 80} 129 ${29 - i * 18}T240 0`, 'currentColor', 4 - i * 0.6),
              )
            : fill(
                'M0 0L167 -41L134 -19L239 -58L216 -27L251 -34L212 -3L247 6L207 12L232 47L143 17L159 39Z',
                'currentColor',
              ) +
              fill('M0 0L197 -22L140 -6L243 -17L179 1L221 18L159 11L178 25Z', '#fff6da') +
              repeat(10, (i) =>
                at(
                  98 + i * 14,
                  (i % 2 ? -1 : 1) * (18 + i * 4),
                  fill('M-31 0L6 -3L18 3L0 6Z', 'currentColor'),
                  0.62 + i * 0.036,
                  i % 2 ? -16 : 16,
                ),
              )
  return `<svg viewBox="0 -80 250 160" preserveAspectRatio="none">${path}</svg>`
}

// Coordinates live in the moving joint, before its parents' transforms.
// Sample it during emission so a turning head never breathes from empty space.
const anchors: Partial<Record<Kind, [number, number]>> = {
  ancient_white_dragon: [60, 158],
  dragon: [60, 158],
  basilisk: [89, 101],
  nalfeshnee: [48, 115],
  vrock: [62, 108],
  harpy: [87, 92],
  eric_pinsow: [130, 181],
  glabrezu: [136, 202],
}
export function emitter(model: SVGGElement, kind: Kind, type: Special, scene: HTMLElement) {
  const joint = model.querySelector<SVGGElement>(type === 'dirtytrick' ? '.dd-arm-l' : '.dd-head')
  const [x, y] = anchors[kind] ?? [85, 92]
  const local = new DOMPoint(x, y)
  return () => {
    const transform = joint && gameMatrix(joint)
    if (!transform) return
    const rect = gameRect(scene)
    const p = local.matrixTransform(transform)
    return { x: p.x - rect.left, y: p.y - rect.top }
  }
}

export function follow(cone: HTMLElement, source: ReturnType<typeof emitter>, end: { x: number; y: number }) {
  function update() {
    if (!cone.isConnected) return
    const p = source()
    if (!p) {
      cone.remove()
      return
    }
    const dx = end.x - p.x,
      dy = end.y - p.y
    cone.style.left = p.x + 'px'
    cone.style.top = p.y + 'px'
    cone.style.width = Math.max(1, Math.hypot(dx, dy)) + 'px'
    cone.style.rotate = Math.atan2(dy, dx) + 'rad'
    requestAnimationFrame(update)
  }
  update()
}
