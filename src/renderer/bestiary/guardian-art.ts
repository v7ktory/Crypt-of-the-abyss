import type { Guardian } from './guardians'
import { at, repeat, fill, scratch } from './ink'

const ivory = '#fff4c9'
const ink = 'currentColor'
const star = fill('M0 -8 1 -1 5 0 1 1 0 8 -1 1 -5 0 -1 -1Z', ivory)
const diamond = fill('M0 -6 3 0 0 6 -3 0Z', ink)
export const wheel =
  `<g stroke="currentColor" fill="none"><circle r="49" stroke-width=".8"/><circle r="46" stroke-dasharray="17 2 1 4"/><circle r="40" stroke-width=".6"/><path d="M0 -40 38 12 -23 32 -23 -32 38 -12 0 40 -38 -12 23 -32 23 32 -38 12Z" stroke-width=".45"/></g>` +
  repeat(12, (i) => at(0, 0, at(0, -45, i % 3 ? diamond : star, 0.8), 1, i * 30))
export const ground = at(50, 134, `<g transform="scale(1 .16)">${wheel}</g>`)
export function medallion(p: Guardian) {
  return (
    '<circle r="21" fill="#141018" stroke="currentColor" stroke-width="1.5"/><circle r="18" stroke="currentColor" fill="none" stroke-dasharray="1 3"/>' +
    scratch(p.glyph, ink, 1.9)
  )
}

const ice = fill('M-3 -2 0 -20 4 -5 1 4Z', ink) + fill('M0 -18 1 2 -2 -3Z', ivory)
const fire =
  fill('M0 2Q-8 -2 -3 -12L-1 -7 2 -22Q1 -15 5 -9L6 -11Q8 -3 0 2Z', ink) +
  fill('M0 0 -2 -4 1 -11 3 -4Z', ivory)
const stone = fill('M-5 -1 -3 -6 2 -8 6 -2 3 3 -4 2Z', '#35212a') + fill('M-5 -1 -3 -6 2 -8 6 -2 1 -5Z', ink)
const soul = fill('M0 0C-10 -11 8 -14 1 -29C13 -17 -3 -11 0 0', ink) + star
const mist = fill('M-3 5Q-4 -8 4 -13Q0 -7 -3 5', ink) + diamond
const materials = { frost: ice, ash: fire, stone, soul, mist }

export function plume(p: Guardian) {
  return repeat(11, (i) =>
    at((i - 5) * 10, -Math.abs(5 - i) * 1.8, materials[p.end], 0.6 + ((i * 7) % 5) * 0.24, (i - 5) * 5),
  )
}
export function fragments(p: Guardian, side: number) {
  return repeat(9, (i) =>
    at(
      side * (5 + i * 5),
      -((i * 29) % 53),
      materials[p.end],
      0.42 + ((i * 5) % 7) * 0.11,
      side * (15 + i * 19),
    ),
  )
}
const split = repeat(8, (i) => at(0, 0, fill('M-1 -3 -10 -19 -5 -17 -9 -43 1 -12 -6 -16Z', ink), 1, i * 45))
const talons = repeat(3, (i) => at(17 * i - 17, 0, fill('M-23 -43Q15 -16 21 41Q6 -8 -23 -43', ink)))
const sweep = fill('M-53 34Q-17 -67 58 -24Q-17 -50 -53 34M-45 44Q0 -41 47 -22Q3 -29 -45 44', ink)
export function signature(p: Guardian, style: string) {
  if (style === 'lash') return sweep + at(0, 0, ice, 1.3, 112)
  if (style === 'bite')
    return repeat(6, (i) => at(i * 14 - 35, -20, ice, i % 2 ? 0.6 : 1, 180) + at(i * 14 - 35, 20, ice, 0.7))
  if (style === 'crush' || style === 'stomp') return split + at(0, 20, plume(p), 0.86)
  if (style === 'flurry' || style === 'knife') return repeat(3, (i) => at(0, 0, sweep, 0.85, i * 120))
  if (style === 'rake' || style === 'pounce') return talons + at(0, 0, plume(p), 0.68, -39)
  if (style === 'burn') return repeat(8, (i) => at(0, 0, at(0, -19, fire, 1.25, 36), 1, i * 45))
  return at(0, 0, sweep, 1, 65) + at(0, 0, plume(p), 0.8, 65)
}

// Разорванная печать второй фазы, свободная середина оставляет силуэт читаемым.
export const furyHalo =
  '<circle r="49" fill="none" stroke="#ff5436" stroke-dasharray="17 6 1 4" stroke-width=".8"/>' +
  repeat(10, (i) =>
    at(
      0,
      0,
      fill('M-8 -42 -3 -48 1 -61 4 -48 9 -41 0 -45Z', '#e43324') +
        fill('M-3 -46 1 -57 2 -49 5 -45 0 -48Z', '#ffc16d'),
      1,
      i * 36,
    ),
  )
