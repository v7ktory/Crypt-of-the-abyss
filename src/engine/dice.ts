import type { GameState } from './types'

// ─── ГПСЧ (mulberry32) и кости ───
export function rseed(state: GameState) {
  state.seed = (state.seed + 0x6d2b79f5) | 0
  let t = state.seed
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
export function ri(state: GameState, a: number, b: number) {
  return a + Math.floor(rseed(state) * (b - a + 1))
}
export function rfloat(state: GameState) {
  return rseed(state)
}
// бросок выражения вида '2d6+3'
export function rollDice(state: GameState, expr: string) {
  const m = /^(\d*)d(\d+)([+-]\d+)?$/.exec(expr)
  if (!m) throw new RangeError('Invalid dice expression')
  const n = m[1] ? +m[1] : 1,
    s = +m[2],
    add = m[3] ? +m[3] : 0
  let total = add
  const parts = []
  for (let i = 0; i < n; i++) {
    const r = ri(state, 1, s)
    parts.push(r)
    total += r
  }
  return { total, parts, nat: s === 20 && n === 1 ? parts[0] : null }
}
export function dieStr(exprD: string, parts: number[]) {
  const m = /d(\d+)/.exec(exprD)
  return parts.length + 'd' + (m ? m[1] : '?') + '=' + parts.join('+')
}
export function modStr(v: number, label: string) {
  return (v < 0 ? '− ' + Math.abs(v) : '+ ' + v) + ' (' + label + ')'
}
