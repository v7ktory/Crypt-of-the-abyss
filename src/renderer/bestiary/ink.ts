// The plates share a 300-unit drafting grid. Left is the torch and the target.
// Keep paint in a joint's own space so the Pixi atlas can lift it unchanged.
export const black = '#0d0b10',
  shade = '#251d24',
  bone = '#e7d2a4',
  gold = '#c18d48',
  iron = '#797477',
  blood = '#aa3026',
  paper = '#fff0c4'
export type Pigment = readonly [light: string, mid: string, dark: string]
export const hues = {
  plate: ['#ded0ad', '#827c73', '#3b3940'],
  night: ['#a0adb1', '#505367', '#252334'],
  rust: ['#e4aa64', '#95502e', '#482325'],
  rot: ['#cfbd82', '#83794c', '#41382c'],
  moss: ['#b8b580', '#697043', '#33332a'],
  corpse: ['#dad1a3', '#94947b', '#413f3d'],
  sinew: ['#efb179', '#af5c42', '#532630'],
  ox: ['#d08959', '#814432', '#442228'],
  wine: ['#ee7850', '#992c24', '#4a1820'],
  linen: ['#ffedbc', '#b39266', '#574031'],
  violet: ['#c3a9a4', '#72586b', '#38293d'],
  brine: ['#a9d8c8', '#54878c', '#253c4a'],
  ice: ['#e7fcf8', '#92b3bb', '#3e546b'],
  void: ['#b28e89', '#594456', '#2e1f31'],
} as const satisfies Record<string, Pigment>
export const fill = (d: string, c = black) => `<path fill="${c}" d="${d}"/>`
export const cut = (d: string, c = shade, w = 5) =>
  `<path fill="${c}" stroke="${black}" stroke-width="${w}" d="${d}"/>`
export const scratch = (d: string, c = black, w = 2) =>
  `<path stroke="${c}" stroke-width="${w}" fill="none" d="${d}"/>`
export const at = (x: number, y: number, art: string, s = 1, angle = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${s})">${art}</g>`
export const joint = (
  name: string,
  x: number,
  y: number,
  art: string,
  attack?: 'swing' | 'bite' | 'claw' | 'reach',
) =>
  `<g class="${name}"${attack ? ' data-attack="' + attack + '"' : ''} style="transform-origin:${x}px ${y}px">${art}</g>`
export const repeat = (count: number, fn: (i: number) => string) =>
  Array.from({ length: count }, (_, i) => fn(i)).join('')
// Finite tapered strokes, in a single paint call. Stagger to avoid a regular screen.
export function hatch(x: number, y: number, n: number, h = 13, dx = -7, color = black, step = 4) {
  return fill(
    repeat(
      n,
      (i) => `M${x + i * step} ${y + (i % 3) * 1.5}l${dx} ${h - (i % 2) * 4}l${2 - dx} ${-h + (i % 2) * 4}Z`,
    ),
    color,
  )
}
export function eye(x: number, y: number, s = 1, c = '#ff531f', angle = -12) {
  return at(
    x,
    y,
    fill('M-16 -5L0 -2L18 -9L8 5L-6 7Z') +
      `<g class="be-stare">${fill('M-10 -2L-1 0L10 -3L4 4L-6 4Z', c)}${fill('M-6 -1H2L-2 4H-5Z', '#fff6c2')}</g>`,
    s,
    angle,
  )
}
export function teeth(x: number, y: number, n: number, size: number, angle = 0, up = false) {
  return at(
    x,
    y,
    cut(
      repeat(
        n,
        (i) =>
          `M${i * 8} 0l${3 + (i % 3)} ${(up ? -1 : 1) * (9 + (i % 3) * 3 + (i === 0 ? 7 : 0))}l4 ${(up ? 1 : -1) * (8 + (i % 3) * 3 + (i === 0 ? 7 : 0))}Z`,
      ),
      bone,
      1.8,
    ),
    size,
    angle,
  )
}
export const horn =
  cut('M-3 5Q-16 -13 -14 -31L-8 -24Q-13 -44 -3 -71Q-3 -38 17 -16L14 -11L24 -4Z', '#805b43', 4) +
  fill('M-3 -64Q-7 -38 8 -22L-5 -26L9 -16L-6 -19L4 -11L-11 -16L-10 -23L-6 -18Q-12 -43 -3 -64', bone) +
  fill('M-4 -46L3 -32L-5 -36L8 -30L15 -19L5 -25L17 -10L8 -11L19 -3L1 3L-9 -6L4 -4L-7 -13L10 -8Z')
export const nail = cut('M-6 -4L5 -6L7 3L0 8L-7 4Z', gold, 3) + fill('M-5 -2L4 -5L-1 1L-5 2Z', paper)
export const skull =
  cut('M-15 -12L-7 -21L7 -22L18 -13L16 4L8 11L5 21L-10 19L-12 8L-18 2Z', '#ad916e', 4) +
  fill('M-13 -10L-5 -19L9 -18L14 -10L2 -7L0 0L-4 -7L-14 -5ZM-15 2L-6 8L-3 5L-6 13L-10 9Z', bone) +
  fill('M-14 -4L-4 0L-8 6L-14 3ZM2 0L14 -6L10 3L3 6ZM-3 4L1 12L-6 10ZM-8 14L-4 21H-6ZM0 13L0 20L3 15Z')
export const flare =
  fill('M0 0Q-26 -21 -12 -48L-9 -31Q5 -58 -4 -80Q23 -51 11 -26L23 -41Q31 -18 0 0', '#9e241e') +
  fill('M2 -1Q-17 -13 -8 -34L-4 -21L9 -57L8 -15L18 -29L14 -10Z', '#f5802d') +
  fill('M-2 -3L-4 -15L2 -11L6 -34L8 -7Z', '#ffec98')
export const bones = (x: number, y: number, s = 1) => at(x, y, skull, s, -12)

// A broken fetter. Alternating profiles keep the links legible at phone scale.
export const chain = (length: number) =>
  repeat(length, (i) =>
    at(
      0,
      i * 12,
      i % 2
        ? cut('M-3 -8L1 -10L4 7L0 10Z', gold, 2)
        : cut('M-7 -4L-1 -10L7 -5L8 4L0 10L-7 5Z', iron, 3) +
            fill('M-4 -3L1 -6L4 -2L2 4L-2 5Z') +
            scratch('M-6 2L-5 -4L-1 -7', bone, 1.7),
    ),
  )
