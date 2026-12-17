import { playback } from './playback'
import { chestArt } from './treasureArt'
import { Sound } from '../audio/sound'
import type { Gear } from '../engine/types'

const emblems: Record<string, string> = {
  key: 'M-6 -12a12 12 0 1 1 12 0L5 22H-6V15H-1V9H-6ZM-4 -23a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
  weapon: 'M0 -32 6 -19 4 10 16 7 16 14 3 15 3 25 6 29 0 33 -6 29 -3 25 -3 15 -16 14 -16 7 -4 10 -6 -19Z',
  armor: 'M-10 -24Q0 -7 10 -24L26 -16 21 -3 15 -6 13 21 0 26 -13 21 -15 -6 -21 -3 -26 -16Z',
  potion: 'M-9 -24H9V-17H6V-7A17 17 0 1 1-6 -7V-17H-9ZM-11 5Q-10 -1 -4 -2L-3 2 -7 7Z',
  shield: 'M0 -26 22 -17 18 7 0 27 -18 7 -22 -17ZM0 -15 5 0 0 16 -5 0Z',
  ring: 'M-10 -23H10L14 -17 9 -10A17 17 0 1 1-9 -10L-14 -17ZM-11 5a11 11 0 1 0 22 0 11 11 0 1 0-22 0',
  scroll: 'M-18 -21H14Q24 -21 19 -10H14V18Q14 24 8 24H-17Q-24 24 -21 13H-15V-15ZM-9 -7V-4H8V-7ZM-9 2V5H5V2Z',
  cloak: 'M-12 -14Q0 -35 12 -14L22 24 0 16 -22 24ZM0 -16 -6 -7 6 -7Z',
  talisman: 'M0 -28 19 0 0 28 -19 0ZM0 -15 -9 0 0 15 9 0Z',
  gold: 'M-23 0a23 23 0 1 0 46 0 23 23 0 1 0-46 0M0 -16 11 0 0 16 -11 0Z',
}
const repeat = (n: number, draw: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => draw(i)).join('')
function stage(kind: string) {
  return `<svg viewBox="0 0 400 320" overflow="visible">
<defs>
<radialGradient id="hoard-light"><stop stop-color="#fffad4"/><stop offset=".24" stop-color="currentColor"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient>
<linearGradient id="hoard-ray" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity="0"/><stop offset="1" stop-color="#ffffde"/></linearGradient>
</defs>
<g transform="translate(200 217)">
<g class="sun">
<ellipse rx="255" ry="196" fill="url(#hoard-light)" opacity=".6"/>
<g fill="url(#hoard-ray)">${repeat(19, (i) => `<path transform="rotate(${i * 9 - 81})" d="M-1 0 -${6 + (i % 4) * 4} -${145 + (i % 3) * 34} 10 -212 2 0Z"/>`)}</g>
</g>
<circle class="wave" r="95" fill="none" stroke="currentColor" stroke-width="2"/>
<g transform="scale(1.75)"><g class="shake"><g transform="translate(-50 -90)">${chestArt()}</g></g></g>
<ellipse class="seam" rx="94" ry="9" fill="url(#hoard-light)"/>
<g class="burst"><ellipse rx="87" ry="15" fill="url(#hoard-light)"/><ellipse rx="137" ry="84" fill="url(#hoard-light)"/><path fill="#fffada" d="M-124 0 -8 -6 0 -49 8 -6 124 0 8 5 0 23 -8 5Z"/></g>
${repeat(40, (i) => (i % 4 === 0 ? `<g class="spark"><circle r="6" fill="#ed962e" stroke="#fff299" stroke-width="2"/><path fill="#fff299" d="M0 -4 2 0 0 4 -2 0Z"/></g>` : `<path class="spark" fill="${i % 2 ? 'currentColor' : '#fffee0'}" d="M0 -6 1 -1 4 0 1 1 0 6 -1 1 -4 0 -1 -1Z"/>`))}
<g class="prize">
<circle r="89" fill="url(#hoard-light)"/>
<g class="halo" stroke="currentColor" fill="none">
<circle r="53"/><circle r="49" stroke-dasharray="1 3"/><circle r="40" stroke="#fff6ca"/>
${repeat(12, (i) => `<path transform="rotate(${30 * i})" fill="#361a24" d="M0 -${i % 3 ? 58 : 68} 4 -53 0 -44 -4 -53Z"/>`)}
</g>
<circle r="37" fill="#1e1022" stroke="#fff0ba" stroke-width="2"/>
<path transform="rotate(22)" fill="currentColor" stroke="#fffbcf" stroke-width="1.5" fill-rule="evenodd" d="${emblems[kind] ?? emblems.talisman}"/>
</g></g></svg><div class="treasure-title"></div>`
}

export async function revealChest(anchor: SVGElement, item: Gear | undefined, title: string, speed: number) {
  const scene = anchor.closest('#scene')
  if (!scene) return
  const layer = document.createElement('div')
  try {
    if (!speed) return
    const kind = item?.kind ?? 'gold'
    layer.className = 'treasure-show'
    layer.setAttribute('aria-hidden', 'true')
    layer.style.color =
      kind === 'key'
        ? '#69faff'
        : item?.rarity === 'rare'
          ? '#cd90ff'
          : item?.rarity === 'unique'
            ? '#ff8140'
            : '#ffcb56'
    layer.innerHTML = stage(kind)
    layer.querySelector('.treasure-title')!.textContent = title
    scene.append(layer)
    const box = layer.getBoundingClientRect(),
      from = anchor.getBoundingClientRect()
    const unit = Math.min(box.width / 400, box.height / 320)
    const dx = from.left + from.width / 2 - box.left - box.width / 2
    const dy = from.top + (from.height * 90) / 140 - box.top - box.height / 2 - 57 * unit
    const scale = from.height / (140 * 1.75 * unit)
    anchor.style.visibility = 'hidden'
    const animate = (
      target: string | Element,
      delay: number,
      duration: number,
      frames: Keyframe[],
      easing = 'ease-out',
    ) => {
      const node = typeof target === 'string' ? layer.querySelector(target)! : target
      node.animate(frames, { delay: delay / speed, duration: duration / speed, fill: 'both', easing })
    }
    const appear = [{ opacity: 0 }, { opacity: 1 }]
    animate(
      layer,
      0,
      2260,
      [{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.88 }, { opacity: 0 }],
      'linear',
    )
    animate(
      '.shake',
      0,
      630,
      [
        { transform: `translate(${dx / (unit * 1.75)}px,${dy / (unit * 1.75)}px) scale(${scale})` },
        { transform: 'scale(1.06)', offset: 0.47 },
        ...[-2, 2, -3, 3, -4, 4, 0].map((x) => ({ transform: `translateX(${x}px) rotate(${x * 0.6}deg)` })),
      ],
      'ease-in-out',
    )
    animate('.seam', 240, 490, [{ opacity: 0 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }])
    animate('.coffer-lock', 430, 240, [{ opacity: 1 }, { opacity: 0, transform: 'translateY(-21px)' }])
    animate('.coffer-lid', 590, 145, [
      { transform: 'none' },
      { transform: 'translateY(90px) scaleY(0) translateY(-90px)' },
    ])
    animate('.inner-lid', 680, 220, [
      { transform: 'translateY(90px) scaleY(0) translateY(-90px)' },
      { transform: 'none' },
    ])
    animate('.sun', 575, 560, [
      { opacity: 0, transform: 'scale(.1)' },
      { opacity: 1, transform: 'scale(1.12)' },
      { opacity: 0.75, transform: 'scale(1)' },
    ])
    animate('.wave', 610, 680, [
      { opacity: 0, transform: 'scale(.15)' },
      { opacity: 1, offset: 0.14 },
      { opacity: 0, transform: 'scale(2.4)' },
    ])
    animate('.burst', 585, 1450, [
      { opacity: 0 },
      { opacity: 1, offset: 0.1 },
      { opacity: 0.42, offset: 0.37 },
      { opacity: 0.29 },
    ])
    animate('.halo', 675, 1600, [{ transform: 'rotate(-65deg)' }, { transform: 'rotate(40deg)' }])
    animate('.prize', 670, 1430, [
      { opacity: 0, transform: 'scale(.1)' },
      { opacity: 1, transform: 'translateY(-117px) scale(.93)', offset: 0.37 },
      { opacity: 1, transform: 'translateY(-109px) scale(.84)', offset: 0.61 },
      { opacity: 1, transform: 'translateY(-113px) scale(.87)' },
    ])
    animate('.treasure-title', 970, 310, appear)
    // Fixed trajectories keep the visual effects independent of the run's random stream.
    layer.querySelectorAll('.spark').forEach((node, i) => {
      const x = ((i + Math.floor(i / 4)) % 2 ? -1 : 1) * (68 + ((i * 83) % 215)),
        h = 72 + ((i * 47) % 146)
      animate(
        node,
        610 + ((i * 43) % 280),
        880 + ((i * 73) % 540),
        Array.from({ length: 13 }, (_, j) => {
          const t = j / 12
          return {
            opacity: Math.min(1, t * 9, (1 - t) * 4),
            transform: `translate(${x * t}px,${-4 * h * t * (1 - t) + 80 * t * t}px) rotate(${t * 450}deg) scaleX(${i % 4 ? 1 : Math.cos(t * 14)})`,
          }
        }),
        'linear',
      )
    })
    Sound.chestUnlock(speed)
    await playback.wait(610 / speed)
    if (playback.instant) return
    Sound.chestReveal(speed)
    await playback.wait(1650 / speed)
  } finally {
    layer.getAnimations({ subtree: true }).forEach((a) => a.cancel())
    layer.remove()
    anchor.style.visibility = ''
    anchor.classList.add('opened')
  }
}
