// Ноль HP ещё не означает гибель. Корпус остаётся в последней позе
// удара до события die или успешного спасброска Стойкости нежити.
export const staggerMs = 180
export const fallMs = 630
export type Fall = 'collapse' | 'heavy' | 'spirit' | 'shadow' | 'embers' | 'mist' | 'frost'

export function fallStyle(family: string, shadow: boolean): Fall {
  if (shadow) return 'shadow'
  if (family === 'undead') return 'spirit'
  if (family === 'elemental') return 'embers'
  if (family === 'dragon' || family === 'giant') return 'heavy'
  return 'collapse'
}

type Pose = [angle: number, x?: number, y?: number]
type Joint = [part: string, kick: Pose, stagger: Pose, fall: Pose, drift: Pose]
const joints: Joint[] = [
  ['be-body', [16, 14, -4], [6, 9, 8], [-32, -6, 14], [12, 4, -11]],
  ['dd-head', [23, 8, -4], [9], [-24, -2, 8], [19, 0, -4]],
  ['dd-arm-l', [-21], [-10], [-37], [23]],
  ['be-elbow', [-11], [-6], [-34], [9]],
  ['dd-arm-r', [19], [6], [-22], [28]],
  ['dd-tail', [-13], [-5], [21], [13]],
  ['dd-wing-l', [-19], [-9], [42], [-31]],
  ['dd-wing-r', [-19], [-9], [42], [-31]],
  ['be-cloak', [15], [6], [-18], [18]],
  ['be-lead', [-6], [0], [-16], [6]],
  ['be-stride', [5], [0], [17], [-7]],
]
function frame([angle, x = 0, y = 0]: Pose, offset: number, factor = 1): Keyframe {
  return {
    transform: `translate(${x * factor}px,${y * factor}px) rotate(${angle * factor}deg)`,
    offset,
    easing: 'cubic-bezier(.27,.05,.35,1)',
  }
}
const held = new WeakMap<Element, Animation[]>()

export function stagger(root: Element | null, speed: number, critical: boolean) {
  if (!root || !speed) return
  const tracks: Animation[] = []
  for (const [part, kick, stop] of joints) {
    const node = root.querySelector('.' + part)
    if (!node) continue
    const frames = [
      frame([0], 0),
      frame(kick, part === 'dd-head' ? 0.56 : 0.39, critical ? 1.32 : 1),
      frame(stop, 1),
    ]
    tracks.push(node.animate(frames, { duration: staggerMs / speed, fill: 'forwards' }))
  }
  held.set(root, tracks)
}

export function settle(root: Element | null, speed: number, style: Fall | 'rise', length = fallMs) {
  if (!root) return
  const tracks = held.get(root)
  held.delete(root)
  tracks?.forEach((track) => track.cancel())
  const rise = style === 'rise'
  if (!speed || (rise && !tracks)) return
  const drift = style === 'spirit' || style === 'shadow' || style === 'mist'
  const duration = (rise ? 380 : length) / speed
  for (const [part, , stop, fall, float] of joints) {
    const node = root.querySelector('.' + part)
    if (!node) continue
    const start = frame(tracks ? stop : [0], 0)
    const frames = rise
      ? [start, frame(fall, 0.29, 0.45), frame(stop, 0.74, 0.5), frame([0], 1)]
      : [
          start,
          frame(drift ? float : fall, part === 'dd-head' ? 0.68 : 0.55),
          frame(drift ? float : fall, 1, 0.86),
        ]
    node.animate(frames, { duration, fill: rise ? 'none' : 'forwards' })
  }
  if (rise) return

  // Вращение вокруг стоп. После касания пола остаётся короткий отскок.
  const heavy = style === 'heavy'
  const fade = { opacity: 0, offset: 1 }
  const frames: Keyframe[] =
    style === 'frost'
      ? [
          { opacity: 1 },
          { opacity: 1, transform: 'translateY(3%)', filter: 'saturate(.25) brightness(1.7)', offset: 0.35 },
          { opacity: 0.8, transform: 'translateY(3%)', filter: 'saturate(0) brightness(3)', offset: 0.42 },
          { ...fade, transform: 'translateY(8%) scale(1.15,.42)', offset: 0.74 },
          fade,
        ]
      : style === 'mist'
        ? [
            { opacity: 1 },
            { opacity: 0.78, transform: 'translateY(-3%) scale(.91,1.05)', offset: 0.36 },
            { ...fade, transform: 'translateY(-11%) scale(1.64,.52)', filter: 'blur(8px)' },
          ]
        : drift
          ? [
              { opacity: 1, transform: 'translateY(0) scale(1)' },
              { opacity: 0.85, transform: 'translateY(-8%) scale(1.04)', offset: 0.38 },
              {
                ...fade,
                transform: style === 'shadow' ? 'translateY(-23%) scale(.12)' : 'translateY(-31%) scale(.94)',
                filter: 'blur(5px)',
              },
            ]
          : style === 'embers'
            ? [
                { opacity: 1 },
                { opacity: 0.78, filter: 'brightness(1.7)', offset: 0.26 },
                { ...fade, transform: 'translateY(6%)', filter: 'brightness(.35)' },
              ]
            : [
                { opacity: 1, transform: 'rotate(0deg)', easing: 'cubic-bezier(.46,0,.9,.55)' },
                { opacity: 0.88, transform: heavy ? 'rotate(-34deg)' : 'rotate(-40deg)', offset: 0.55 },
                { opacity: 0.61, transform: heavy ? 'rotate(-31deg)' : 'rotate(-35deg)', offset: 0.69 },
                {
                  ...fade,
                  transform: heavy ? 'rotate(-35deg)' : 'rotate(-42deg)',
                  filter: 'brightness(.38)',
                },
              ]
  root.animate(frames, { duration, fill: 'forwards' })
}
