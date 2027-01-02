import { gameRect } from '../app/desktop'
import { Sound } from '../audio/sound'
import type { GameEvent } from '../engine/types'
import { playback } from './playback'

type DiscoveryEvent = Extract<GameEvent, { t: 'discovery' }>
export async function revealDiscovery(ev: DiscoveryEvent, speed: number) {
  const root = document.querySelector<HTMLElement>('#sc-prop .discovery')
  if (!root || !speed || playback.instant) return
  const running: Animation[] = []
  let needle: HTMLElement | undefined
  function play(node: Element, frames: Keyframe[], ms: number, delay = 0) {
    running.push(
      node.animate(frames, {
        duration: ms / speed,
        delay: delay / speed,
        fill: 'forwards',
        easing: 'ease-out',
      }),
    )
  }
  const fade = [{ opacity: 1 }, { opacity: 0 }]
  root.dataset.revealing = ev.mode
  root.toggleAttribute('data-failed', ev.failed)
  try {
    if (ev.kind === 'barrel') {
      Sound.hit()
      root.querySelectorAll('.staves > g').forEach((part, i) => {
        const dx = (i - 2.5) * 39
        play(
          part,
          [
            { transform: 'none' },
            { transform: `translate(${dx * 0.6}px,-67px) rotate(${dx * 0.7}deg)`, offset: 0.32 },
            { transform: `translate(${dx}px,57px) rotate(${dx * 1.6}deg)`, opacity: 0 },
          ],
          550,
        )
      })
      play(
        root.querySelector('.hoops')!,
        [{ transform: 'none' }, { transform: 'translateY(38px) scaleY(.5) rotate(-17deg)', opacity: 0 }],
        390,
      )
      play(root.querySelector('.remains')!, [{ opacity: 0 }, { opacity: 1 }], 220, 190)
    } else if (ev.mode === 'salvage') {
      Sound.thunk()
      play(
        root.querySelector('.gilding')!,
        [{ transform: 'none' }, { transform: 'translate(0,-25px) rotate(15deg)', opacity: 0 }],
        440,
      )
    } else {
      Sound.door()
      play(
        root.querySelector('.lid')!,
        [
          { transform: 'none' },
          { transform: 'translate(-4px,-3px)' },
          { transform: 'translate(3px,1px)' },
          { transform: 'translate(7px,-10px)' },
          { transform: 'translate(78px,-21px) rotate(5deg)' },
        ],
        690,
      )
      root.querySelectorAll('.gilding,.find-rune').forEach((part) => play(part, fade, 240, 270))
    }
    if (ev.kind === 'tomb' && ev.mode === 'open') {
      const fx = document.querySelector<HTMLElement>('#sc-fx')!
      const layer = gameRect(fx)
      const origin = gameRect(root)
      const hero = gameRect(document.querySelector('#sc-hero .hero-sp')!)
      const x = origin.left + origin.width * 0.45
      const y = origin.top + origin.height * 0.64
      const dx = (hero.left + hero.width / 2 - x) * (ev.failed ? 1 : 1.4)
      const dy = ev.failed ? hero.top + hero.height * 0.48 - y : (hero.top - 32 - y) * 1.4
      needle = document.createElement('span')
      needle.className = 'tomb-needle'
      needle.style.left = x - layer.left + 'px'
      needle.style.top = y - layer.top + 'px'
      needle.style.rotate = Math.atan2(-dy, -dx) + 'rad'
      fx.append(needle)
      play(
        needle,
        [
          { opacity: 0, translate: '0px 0px' },
          { opacity: 1, offset: 0.06 },
          { opacity: 1, translate: dx + 'px ' + dy + 'px', offset: 0.91 },
          { opacity: 0, translate: dx + 'px ' + dy + 'px' },
        ],
        ev.failed ? 380 : 530,
        470,
      )
    }
    root.querySelectorAll('.find-burst i').forEach((part, i) => {
      const dx = (i % 2 ? 1 : -1) * (28 + ((i * 73) % 123)),
        height = 52 + ((i * 47) % 97)
      play(
        part,
        [
          { opacity: 0, transform: 'none' },
          { opacity: 1, offset: 0.12 },
          { transform: `translate(${dx * 0.5}px,-${height}px) rotate(${dx * 2}deg)`, offset: 0.4 },
          { opacity: 0.94, offset: 0.78 },
          { opacity: 0, transform: `translate(${dx}px,37px) rotate(${dx * 4}deg)` },
        ],
        560 + (i % 4) * 80,
        ev.kind === 'barrel' ? 30 : 300,
      )
    })
    await playback.wait((ev.kind === 'barrel' ? 870 : 1120) / speed)
  } finally {
    running.forEach((a) => a.cancel())
    needle?.remove()
    delete root.dataset.revealing
    root.removeAttribute('data-failed')
  }
}
