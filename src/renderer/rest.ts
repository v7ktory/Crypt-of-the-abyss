import { Sound } from '../audio/sound'
import { playback } from './playback'
import { campScene, springScene } from './restArt'

function director(layer: HTMLElement, speed: number) {
  function animate(
    target: Element | string,
    delay: number,
    duration: number,
    frames: Keyframe[],
    iterations = 1,
    easing = 'ease-out',
  ) {
    const node = typeof target === 'string' ? layer.querySelector(target)! : target
    node.animate(frames, {
      delay: delay / speed,
      duration: duration / speed,
      fill: 'both',
      iterations,
      easing,
    })
  }
  function each(selector: string, draw: (node: Element, i: number) => void) {
    layer.querySelectorAll(selector).forEach(draw)
  }
  function fade(duration: number) {
    animate(
      layer,
      0,
      duration,
      [{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.81 }, { opacity: 0 }],
      1,
      'linear',
    )
  }
  return { animate, each, fade, wait: (ms: number) => playback.wait(ms / speed) }
}

type Director = ReturnType<typeof director>
const appear = [{ opacity: 0 }, { opacity: 1 }]

async function pitchCamp({ animate, each, fade, wait }: Director, speed: number) {
  fade(2700)
  each('.wall-flame', (node, i) =>
    animate(
      node,
      0,
      390 + i * 70,
      [
        { transform: 'scaleY(.9) skewX(-5deg)' },
        { transform: 'scaleY(1.12) skewX(9deg)' },
        { transform: 'scaleY(.9) skewX(-5deg)' },
      ],
      7,
      'ease-in-out',
    ),
  )
  animate('.camp-hero', 90, 560, [
    { opacity: 0, transform: 'translateX(-22px)' },
    { opacity: 1, transform: 'none' },
  ])
  animate('.tent', 170, 685, [
    { transform: 'scale(1.14,.02) skewX(30deg)' },
    { transform: 'scale(.93,1.08) skewX(-5deg)', offset: 0.7 },
    { transform: 'none' },
  ])
  animate('.lantern', 725, 245, appear)
  animate('.logs', 520, 390, [
    { opacity: 0, transform: 'translateY(-28px)' },
    { opacity: 1, transform: 'none' },
  ])
  animate('.ignition', 880, 480, [
    { opacity: 0, transform: 'scale(.05)' },
    { opacity: 1, transform: 'scale(1.13)', offset: 0.7 },
    { transform: 'scale(1)' },
  ])
  each('.firelight', (node) =>
    animate(
      node,
      870,
      710,
      [{ opacity: 0 }, { opacity: 0.9 }, { opacity: 0.54 }, { opacity: 0.75 }, { opacity: 0.6 }],
      1,
    ),
  )
  each('.flame', (node, i) =>
    animate(
      node,
      885,
      396 + i * 65,
      [
        { transform: 'scaleY(.9) skewX(-3deg)' },
        { transform: 'scaleY(1.08) skewX(5deg)' },
        { transform: 'scaleY(.81) skewX(-6deg)' },
        { transform: 'scaleY(.9) skewX(-3deg)' },
      ],
      5,
      'ease-in-out',
    ),
  )
  each('.ember', (node, i) => {
    const x = ((i * 31) % 49) - 24,
      drift = 12 + ((i * 7) % 40)
    animate(
      node,
      945 + i * 37,
      670 + ((i * 43) % 555),
      [
        { opacity: 0, transform: `translate(${x}px,-22px)` },
        { opacity: 1, transform: `translate(${x + drift / 2}px,-67px) rotate(25deg)` },
        { opacity: 0.85, transform: `translate(${x - drift / 3}px,-108px) rotate(-17deg)` },
        { opacity: 0, transform: `translate(${x + drift}px,${-134 - (i % 7) * 11}px) scale(.4)` },
      ],
      1,
      'linear',
    )
  })
  Sound.canvasRustle(speed)
  await wait(880)
  if (playback.instant) return
  Sound.kindle(speed)
  await wait(640)
  if (playback.instant) return
  Sound.rest()
  await wait(1180)
}

async function drawWater(
  { animate, each, fade, wait }: Director,
  speed: number,
  host: HTMLElement,
  source: SVGSVGElement,
) {
  const box = host.getBoundingClientRect()
  const unit = Math.min(box.width / 480, box.height / 320)
  if (!unit) return
  // Match the source and destination even in the four-prop vault.
  function center(node: Element) {
    const rect = node.getBoundingClientRect()
    return {
      x: (rect.left + rect.width / 2 - box.left - box.width / 2) / unit,
      y: (rect.top + rect.height / 2 - box.top - box.height / 2) / unit,
    }
  }
  const start = center(source)
  const end = center(host.querySelector('#sc-hero .hero-sp')!)
  const scale = source.getBoundingClientRect().height / (140 * 2.12 * unit)
  const origin = `translate(${start.x}px,${start.y - 7}px) scale(${scale})`
  fade(2050)
  animate(
    '.spring-focus',
    0,
    2050,
    [
      { transform: origin },
      { transform: 'none', offset: 0.23 },
      { transform: 'none', offset: 0.8 },
      { transform: origin },
    ],
    1,
    'ease-in-out',
  )
  animate('.spring-aura', 310, 1330, [
    { opacity: 0, transform: 'scale(.35)' },
    { opacity: 1, transform: 'scale(1.05)', offset: 0.36 },
    { opacity: 1, transform: 'scale(1)', offset: 0.73 },
    { opacity: 0, transform: 'scale(1.4)' },
  ])
  animate('.runes', 260, 1500, [{ transform: 'rotate(-58deg)' }, { transform: 'rotate(28deg)' }])
  animate('.spring-gem', 380, 950, [
    { transform: 'none' },
    { transform: 'translateY(-9px)' },
    { transform: 'none' },
  ])
  each('.water', (node) => animate(node, 1420, 265, [{ opacity: 1 }, { opacity: 0 }]))
  each('.ripple', (node, i) =>
    animate(node, 410 + i * 265, 895, [
      { opacity: 0, transform: 'scale(.16)' },
      { opacity: 0.8, offset: 0.2 },
      { opacity: 0, transform: 'scale(1.24)' },
    ]),
  )
  each('.spray', (node, i) =>
    animate(
      node,
      470 + (i % 3) * 78,
      900,
      [{ strokeDashoffset: 100 }, { strokeDashoffset: -100 }],
      1,
      'linear',
    ),
  )
  each('.mote', (node, i) => {
    const x = (i % 2 ? 1 : -1) * (34 + ((i * 29) % 113))
    animate(
      node,
      355 + ((i * 67) % 604),
      650 + ((i * 53) % 487),
      [
        { opacity: 0, transform: `translate(${x * 0.42}px,0)` },
        { opacity: 1, transform: `translate(${x}px,-88px) scale(${0.5 + (i % 3) * 0.34})` },
        { opacity: 0, transform: `translate(${x * 0.76}px,${-132 - (i % 6) * 15}px) rotate(90deg)` },
      ],
      1,
      'linear',
    )
  })
  animate(
    '.blessing',
    1070,
    960,
    [
      { opacity: 0, transform: 'scale(.15)' },
      { opacity: 1, transform: 'scale(.69)', offset: 0.2 },
      { opacity: 1, transform: `translate(${end.x * 0.55}px,-35px) scale(.38)`, offset: 0.44 },
      { opacity: 1, transform: `translate(${end.x}px,${end.y + 78}px) scale(.72)`, offset: 0.76 },
      { opacity: 0, transform: `translate(${end.x}px,${end.y + 78}px) scale(1.7)` },
    ],
    1,
    'ease-in-out',
  )
  Sound.spring(speed)
  await wait(1040)
  if (playback.instant) return
  Sound.waterChime(speed)
  await wait(1010)
}

type RestScene = { kind: 'camp'; hero: string; skipLabel: string } | { kind: 'spring'; source: SVGSVGElement }
export async function playRest(host: HTMLElement, scene: RestScene, speed: number) {
  if (!speed) return
  const layer = document.createElement('div')
  layer.className = 'rest-scene ' + scene.kind + '-scene'
  layer.innerHTML = `<svg aria-hidden="true" viewBox="0 0 480 320" overflow="visible">${scene.kind === 'camp' ? campScene(scene.hero) : springScene}</svg>`
  if (scene.kind === 'camp' && host.id === 'scr-tavern') {
    const skip = document.createElement('button')
    skip.className = 'btn tiny'
    skip.textContent = scene.skipLabel
    skip.onclick = () => playback.skipTurn()
    layer.append(skip)
  }
  host.append(layer)
  try {
    const fx = director(layer, speed)
    if (scene.kind === 'camp') await pitchCamp(fx, speed)
    else await drawWater(fx, speed, host, scene.source)
  } finally {
    layer.getAnimations({ subtree: true }).forEach((a) => a.cancel())
    layer.remove()
    if (scene.kind === 'spring') scene.source.classList.add('used')
  }
}
