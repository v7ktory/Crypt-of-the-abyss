import { guardianFor, type Guardian } from './bestiary/guardians'
import { fragments, furyHalo, ground, medallion, plume, wheel } from './bestiary/guardian-art'
import { at } from './bestiary/ink'

const ns = 'http://www.w3.org/2000/svg'
const bound = new WeakMap<Element, Guardian>()
export function guardianOf(sprite: Element | null) {
  return sprite ? bound.get(sprite) : undefined
}

// Отдельный слой под моделью. В атласе и тени остаются только части тела.
export function mountGuardian(sprite: SVGSVGElement, enemy: Parameters<typeof guardianFor>[0]) {
  const p = guardianFor(enemy)
  const holder = sprite.parentElement
  if (!p || !holder) return
  bound.set(sprite, p)
  const [chest, head, arm] = p.stance
  sprite.dataset.guardian = enemy.id
  sprite.style.setProperty('--guard-chest', chest + 'deg')
  sprite.style.setProperty('--guard-head', head + 'deg')
  sprite.style.setProperty('--guard-arm', arm + 'deg')
  const seal = document.createElementNS(ns, 'svg')
  seal.setAttribute('viewBox', '0 0 100 140')
  seal.setAttribute('aria-hidden', 'true')
  seal.classList.add('guard-seal')
  seal.style.color = p.tone
  seal.innerHTML = '<g class="guard-ground">' + ground + '</g>'
  sprite.before(seal)
}

function sceneOf(sprite: SVGSVGElement | null, speed: number) {
  const profile = guardianOf(sprite)
  const seal = sprite?.parentElement?.querySelector<SVGSVGElement>('.guard-seal')
  if (!speed || !profile || !seal) return
  function effect(key: string, art: string, y: number, duration: number, frames: Keyframe[]) {
    if (!seal) return
    const node = document.createElementNS(ns, 'g')
    node.setAttribute('transform', `translate(50 ${y})`)
    node.dataset.guardFx = key
    const drawing = document.createElementNS(ns, 'g')
    drawing.innerHTML = art
    drawing.setAttribute('opacity', '0')
    node.append(drawing)
    seal.append(node)
    const anim = drawing.animate(frames, { duration: duration / speed })
    const clear = () => node.remove()
    void anim.finished.then(clear, clear)
  }
  return { profile, seal, effect }
}

type Pose = [x: number, y: number, rotation: number, scale: number]
const paths: Record<Guardian['arrival'], [Pose, Pose]> = {
  land: [
    [12, -72, 9, 0.88],
    [0, 2, -4, 1.02],
  ],
  leap: [
    [64, 2, 6, 0.83],
    [21, -21, -7, 1.02],
  ],
  rise: [
    [0, 26, 0, 0.68],
    [0, -5, 2, 1.05],
  ],
  soar: [
    [44, -47, 12, 0.76],
    [-4, -13, -6, 1.07],
  ],
  ambush: [
    [47, 4, 14, 0.62],
    [-9, -4, -9, 1.04],
  ],
  march: [
    [29, 0, 3, 0.94],
    [11, -4, -3, 0.99],
  ],
}
function pose([x, y, a, s]: Pose) {
  return `translate(${x}px,${y}px) rotate(${a}deg) scale(${s})`
}
export function enterGuardian(sprite: SVGSVGElement | null, speed: number) {
  const scene = sceneOf(sprite, speed)
  if (!sprite || !scene) return 0
  const { profile: p, effect } = scene
  const ms = sprite.closest('.mini') ? 850 : p.arrival === 'soar' ? 1430 : 1220
  const [start, mid] = paths[p.arrival]
  sprite.animate(
    [
      { opacity: 0, transform: pose(start) },
      {
        opacity: 0,
        transform: pose(start),
        offset: 0.13,
        easing: p.arrival === 'land' ? 'ease-in' : 'ease-out',
      },
      { opacity: 1, transform: pose(mid), offset: 0.49, easing: 'ease-out' },
      {
        opacity: 1,
        transform: 'translateY(2px) rotate(-2deg) scale(1)',
        offset: 0.68,
        easing: 'ease-in-out',
      },
      { opacity: 1, transform: 'none' },
    ],
    ms / speed,
  )
  const [body, head, arm, lift] = p.stance
  function joint(key: string, wind: number, land: number, down = 0) {
    sprite
      ?.querySelector('.' + key)
      ?.animate(
        [
          { transform: `rotate(${wind}deg)` },
          { transform: `rotate(${wind}deg)`, offset: 0.32, easing: 'ease-in' },
          { transform: `translateY(${down}px) rotate(${land}deg)`, offset: 0.58, easing: 'ease-out' },
          { offset: 1 },
        ],
        ms / speed,
      )
  }
  joint('be-body', body - 9, body + 8, Math.abs(lift))
  joint('dd-head', head + 19, head - 15)
  joint('dd-arm-l', arm - 28, arm + 20)
  joint('dd-arm-r', 17, -24)
  joint('be-jaw', -28, 3)
  joint('dd-wing-l', 44, -24)
  joint('dd-wing-r', -48, 27)
  joint('dd-tail', -22, 16)
  const card = sprite.closest('.enemy-unit')?.querySelector('.e-card')
  card?.animate([{ opacity: 0 }, { opacity: 0, offset: 0.49 }, { opacity: 1 }], ms / speed)
  effect('gateway', wheel, 77, ms, [
    { opacity: 0, transform: 'rotate(-73deg) scale(.25)' },
    { opacity: 0.95, transform: 'rotate(-15deg) scale(1.09)', offset: 0.36 },
    { opacity: 0.72, transform: 'rotate(0) scale(1.19)', offset: 0.58 },
    { opacity: 0, transform: 'rotate(28deg) scale(1.48)' },
  ])
  effect('crest', medallion(p), 77, ms, [
    { opacity: 0, transform: 'scale(.42)' },
    { opacity: 1, transform: 'scale(1.25)', offset: 0.16 },
    { opacity: 0, transform: 'scale(1.48)', offset: 0.54 },
    { opacity: 0 },
  ])
  effect('landing', plume(p), 133, ms, [
    { opacity: 0, transform: 'scale(.4,.1)' },
    { opacity: 0, transform: 'scale(.45,.1)', offset: 0.45 },
    { opacity: 1, transform: 'scale(1.15,1.52)', offset: 0.61 },
    { opacity: 0, transform: 'translateY(-18px) scale(1.46,.68)' },
  ])
  return ms
}

export function chargeGuardian(sprite: SVGSVGElement | null, speed: number) {
  const scene = sceneOf(sprite, speed)
  if (!scene) return
  scene.effect('charge', wheel + at(0, 0, medallion(scene.profile), 0.8), 75, 760, [
    { opacity: 0, transform: 'scale(1.45) rotate(-48deg)' },
    { opacity: 1, transform: 'scale(1.17) rotate(0)', offset: 0.36 },
    { opacity: 0.6, transform: 'scale(1.27) rotate(14deg)', offset: 0.57 },
    { opacity: 0, transform: 'scale(1.45) rotate(29deg)' },
  ])
}

export function breakGuardian(sprite: SVGSVGElement | null, speed: number) {
  const scene = sceneOf(sprite, speed)
  if (!scene || !sprite) return
  const { profile: p, effect, seal } = scene
  const ms = sprite.closest('.mini') ? 840 : 1120
  const rising = p.end === 'soul' || p.end === 'mist' || p.end === 'ash'
  seal
    .querySelector('.guard-ground')
    ?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: (ms * 0.62) / speed, fill: 'forwards' })
  effect('fracture', wheel, 78, ms, [
    { opacity: 0, transform: 'scale(1.4) rotate(0)' },
    { opacity: 1, transform: 'scale(.66) rotate(28deg)', offset: 0.37 },
    { opacity: 0, transform: 'scale(1.58) rotate(80deg)', offset: 0.82 },
    { opacity: 0 },
  ])
  for (const direction of [-1, 1]) {
    const dx = direction * (rising ? 14 : 28)
    effect('debris', fragments(p, direction), rising ? 112 : 129, ms, [
      { opacity: 0, transform: 'scale(.13)' },
      { opacity: 0, transform: 'scale(.13)', offset: 0.33 },
      { opacity: 1, transform: `translate(${dx * 0.5}px,-19px) scale(.96)`, offset: 0.58 },
      {
        opacity: 0,
        transform: `translate(${dx}px,${rising ? -84 : 39}px) rotate(${direction * 24}deg) scale(1.18)`,
      },
    ])
  }
  effect('remnant', medallion(p), 83, ms, [
    { opacity: 0, transform: 'scale(.45)' },
    { opacity: 0, transform: 'scale(.45)', offset: 0.4 },
    { opacity: 1, transform: 'scale(1.08)', offset: 0.65 },
    { opacity: 0, transform: rising ? 'translateY(-36px) scale(.12)' : 'translateY(37px) scale(.18)' },
  ])
  return { ms, end: p.end, tone: p.tone }
}

export function showFury(sprite: SVGSVGElement | null, cooldown: number, speed = 0) {
  const unit = sprite?.closest<HTMLElement>('.enemy-unit')
  const seal = unit?.querySelector('.guard-seal')
  if (!sprite || !unit || !seal) return 0
  unit.dataset.fury = String(cooldown)
  let label = unit.querySelector('.fury-label')
  if (!label) {
    label = document.createElement('span')
    label.className = 'fury-label'
    unit.querySelector('.e-card')?.append(label)
  }
  label.textContent = cooldown
    ? 'До приёма ярости · ' + cooldown + (cooldown === 1 ? ' ход' : ' хода')
    : 'Ярость · приём готов'
  if (seal.querySelector('.fury-halo')) return 0
  const halo = document.createElementNS(ns, 'g')
  halo.setAttribute('transform', 'translate(50 79)')
  halo.classList.add('fury-halo')
  halo.innerHTML = furyHalo
  seal.append(halo)
  const scene = sceneOf(sprite, speed)
  if (!scene) return 0
  const ms = 980
  scene.effect('fury', furyHalo, 79, ms, [
    { opacity: 0, transform: 'rotate(-45deg) scale(1.46)' },
    { opacity: 1, transform: 'rotate(-18deg) scale(.7)', offset: 0.37 },
    { opacity: 1, transform: 'rotate(0) scale(1.16)', offset: 0.53 },
    { opacity: 0, transform: 'rotate(24deg) scale(1.73)' },
  ])
  scene.effect('eruption', plume(scene.profile), 134, ms, [
    { opacity: 0, transform: 'scale(.4,.1)' },
    { opacity: 0, transform: 'scale(.5,.2)', offset: 0.34 },
    { opacity: 1, transform: 'scale(1.1,2.4)', offset: 0.58 },
    { opacity: 0, transform: 'translateY(-46px) scale(1.55,1.3)' },
  ])
  for (const [part, angle] of [
    ['be-body', -9],
    ['dd-head', 24],
    ['dd-arm-l', -44],
    ['dd-arm-r', 38],
    ['be-jaw', -31],
    ['dd-wing-r', 42],
    ['dd-wing-l', -42],
  ] as const) {
    sprite
      .querySelector('.' + part)
      ?.animate(
        [
          { offset: 0, easing: 'ease-in' },
          { transform: `translateY(4px) rotate(${-angle * 0.35}deg)`, offset: 0.32, easing: 'ease-out' },
          { transform: `rotate(${angle}deg)`, offset: 0.5 },
          { transform: `rotate(${angle * 0.84}deg)`, offset: 0.68, easing: 'ease-in-out' },
          { offset: 1 },
        ],
        ms / speed,
      )
  }
  return ms
}
