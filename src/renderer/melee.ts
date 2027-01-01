import type { Attack } from '../engine/types'
import { enemyContact as contactFrame, type Style } from './enemy-motion'
import { playback } from './playback'

export type ComboStep = { hit: number; more: boolean }
export const single: ComboStep = { hit: 0, more: false }

export type Weight = 'light' | 'normal' | 'heavy'

// Поза контакта в исходной анимации. Длительность замаха зависит от оружия.
export function weaponWeight(id?: string): Weight {
  if (!id || id === 'dagger' || id === 'rapier') return 'light'
  if (id === 'greataxe' || id === 'warhammer' || id === 'battleaxe') return 'heavy'
  return 'normal'
}
export function enemyWeight(style: Style): Weight {
  if (['crush', 'chop', 'smash', 'stomp', 'maw', 'lash'].includes(style)) return 'heavy'
  if (['bite', 'thrust', 'flurry', 'sting', 'rake'].includes(style)) return 'light'
  return 'normal'
}

const timings = {
  light: { wind: 214, swing: 86, stop: 42, follow: 100 },
  normal: { wind: 255, swing: 105, stop: 55, follow: 140 },
  heavy: { wind: 336, swing: 124, stop: 82, follow: 180 },
}
export function meleeTiming(weight: Weight, result: Attack['res'], step = single) {
  const { wind, swing, stop, follow } = timings[weight]
  return {
    wind: step.hit ? Math.round(wind * 0.68) : wind,
    swing,
    follow: step.more ? 190 : follow,
    stop: result === 'miss' ? 0 : result === 'crit' ? 115 : stop,
  }
}

type Stroke = {
  actor: Element | null
  target: Element | null
  timing: ReturnType<typeof meleeTiming>
  speed: number
  guard?: Animation[]
  pose: () => void
  swing: () => void
  contact: () => void
}

// Синхронно ведём суставы до точки контакта даже при пропуске кадров.
// Pixi считывает те же матрицы, что и SVG. Эффекты на арене продолжают играть.
export async function playMelee({ actor, target, timing, speed, guard = [], pose, swing, contact }: Stroke) {
  if (!speed || playback.instant) return
  const animations = () => actor?.getAnimations({ subtree: true }) ?? []
  const existing = new Set(animations())
  pose()
  const joints = animations().filter((a) => !existing.has(a) && !('animationName' in a))
  joints.push(...guard)
  const idle: Animation[] = []
  const { wind, swing: stroke, stop } = timing
  let swung = false
  try {
    for (const a of joints) {
      a.pause()
      a.currentTime = 0
    }
    await playback.frames((wind + stroke) / speed, (progress) => {
      const ms = progress * (wind + stroke)
      if (!swung && ms >= wind) {
        swung = true
        swing()
      }
      for (const a of joints) a.currentTime = (contactFrame * progress) / speed
    })
    if (playback.instant) return
    if (stop) {
      for (const a of [...existing, ...(target?.getAnimations({ subtree: true }) ?? [])]) {
        if ('animationName' in a && a.playState === 'running') {
          a.pause()
          idle.push(a)
        }
      }
    }
    contact()
    if (stop) await playback.wait(stop / speed)
  } finally {
    for (const a of idle) if (a.playState === 'paused') a.play()
    for (const a of joints) {
      if (playback.instant) a.cancel()
      else if (a.playState === 'paused') a.play()
    }
  }
}
