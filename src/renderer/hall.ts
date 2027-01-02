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
