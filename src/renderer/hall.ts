import { sceneryRandom } from './sceneryRandom'
import { ABYSS_BANDS } from '../content/floors'
import { halls, rifts } from '../content/halls'
import { paintNiche } from './hallPanel'

export function hallAt(depth: number) {
  const band = ABYSS_BANDS.findIndex((b) => depth >= b.from && depth <= b.to)
  return halls[depth - 1] ?? rifts[band] ?? rifts[rifts.length - 1]
}

export function chamberAir(room: number, section: number) {
  const next = sceneryRandom((room * 1973 + section * 3181 + 17) >>> 0)
  return Array.from({ length: 22 }, () => ({
    x: Math.floor(next() * 100),
    y: Math.floor(next() * 58),
    size: 1 + next() * 3,
    delay: -next() * 18,
    duration: 5 + next() * 12,
    drift: next() * 90 - 45,
  }))
}
export function displayHall(host: HTMLElement, depth: number, room: number, section: number) {
  const h = hallAt(depth)
  const decor = host.querySelector('#sc-decor')!
  if (host.dataset.depth !== String(depth) || !decor.querySelector('.hall-niche')) {
    const panels = [-1, 1].map((side) => {
      const panel = document.createElement('canvas')
      panel.className = 'hall-niche ' + (side < 0 ? 'west' : 'east')
      panel.setAttribute('aria-hidden', 'true')
      paintNiche(panel, h, depth, side)
      return panel
    })
    for (const node of decor.querySelectorAll('.hall-niche')) node.remove()
    decor.prepend(...panels)
    host.dataset.depth = String(depth)
    host.dataset.hall = h.motif
    host.dataset.air = h.air
    host.style.setProperty('--beam', h.gate)
    host.style.setProperty('--lamp', h.torch)
  }
  const air = host.querySelector<HTMLElement>('.hall-air')!
  const key = room + '/' + section
  if (air.dataset.chamber === key) return
  air.dataset.chamber = key
  air.replaceChildren(
    ...chamberAir(room, section).map((p) => {
      const mote = document.createElement('i')
      mote.style.cssText = `left:${p.x}%;top:${p.y}%;width:${p.size}px;animation-delay:${p.delay}s;animation-duration:${p.duration}s;--drift:${p.drift}px`
      return mote
    }),
  )
  if ((h.air === 'dust' || h.air === 'spores') && (room + section) % 3 === 1) {
    for (let i = 0; i < 2; i++) {
      const bat = document.createElement('span')
      bat.className = 'hall-bat'
      air.append(bat)
    }
  }
}

// Короткий отсвет магии на полу и стенах не требует перерисовки карты теней.
const reflections: Record<string, string> = {
  fire: '#ff7625',
  cold: '#74daff',
  thunder: '#c5d6ff',
  lightning: '#847aff',
  psychic: '#da72ff',
  poison: '#9de54f',
  acid: '#c5e953',
  necrotic: '#8755f4',
  radiant: '#ffe6a1',
}
export function reflectSpell(element: string | undefined, speed: number) {
  const wall = document.querySelector<HTMLElement>('#scene .hall-reflection')
  if (!speed || !wall) return
  wall.style.color = reflections[element ?? ''] ?? '#c794ff'
  const duration = 740 / speed
  wall.animate(
    [{ opacity: 0 }, { opacity: 0.44, offset: 0.14 }, { opacity: 0.17, offset: 0.43 }, { opacity: 0 }],
    { duration, id: 'hall-reflection' },
  )
  for (const flame of document.querySelectorAll('#scene .crypt-fire,#sc-torches .dd-flame')) {
    const peak = element === 'fire' ? '1.22 1.65' : element === 'cold' ? '.76 .38' : '1.4 .68'
    flame.animate(
      [{ scale: '1' }, { scale: peak, offset: 0.19 }, { scale: '.86 1.13', offset: 0.65 }, { scale: '1' }],
      { duration, easing: 'ease-out' },
    )
  }
}
