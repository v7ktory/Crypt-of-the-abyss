import { art } from './technique-art'

type Pose = [degrees: number, x?: number, y?: number]
type Path = [x: number, y: number, scale: number, degrees?: number]
const transform = ([x, y, scale, angle = 0]: Path) =>
  `translate(${x}px,${y}px) rotate(${angle}deg) scale(${scale})`
const gold = '#ffcb59'
const mint = '#73ffcd'
let reflection = 0

// Время в миллисекундах игрового темпа. Оба слоя живут внутри SVG бойца,
// поэтому не влияют на размеры арены и следуют за движением модели.
export function invoke(hero: SVGSVGElement | null, id: string, speed: number, target?: SVGSVGElement | null) {
  const model = hero?.querySelector<SVGGElement>('.ha-model')
  if (!speed || !hero || !model?.animate) return 0
  const ms =
    id === 'cuttingwords'
      ? 400
      : id === 'smite'
        ? 540
        : ['inspiration', 'layonhands', 'mirrorimage', 'recover'].includes(id)
          ? 800
          : 660
  const duration = ms / speed
  function move(joint: string, ...keys: Pose[]) {
    const poses: Pose[] = [[0], ...keys, [0]]
    model?.querySelector('.ha-' + joint)?.animate(
      poses.map(([a, x = 0, y = 0]) => ({
        transform: `translate(${x}px,${y}px) rotate(${a}deg)`,
        easing: 'cubic-bezier(.36,0,.32,1)',
      })),
      duration,
    )
  }
  function layer(
    mark: string,
    color: string,
    start: Path,
    peak: Path,
    end: Path,
    {
      behind = false,
      parent = hero,
      anchor = 'translate(50 70) scale(.5)',
      opacity = 1,
      delay = 0,
    }: {
      behind?: boolean
      parent?: SVGElement | null
      anchor?: string
      opacity?: number
      delay?: number
    } = {},
  ) {
    if (!parent) return
    const wrap = document.createElementNS('http://www.w3.org/2000/svg', 'g')
    wrap.dataset.technique = id
    wrap.setAttribute('transform', anchor)
    wrap.setAttribute('fill', 'currentColor')
    wrap.style.color = color
    wrap.style.pointerEvents = 'none'
    wrap.setAttribute('aria-hidden', 'true')
    const ink = document.createElementNS(wrap.namespaceURI, 'g')
    ink.setAttribute('opacity', '0')
    ink.innerHTML = mark
    wrap.append(ink)
    if (behind) parent.prepend(wrap)
    else parent.append(wrap)
    const animation = ink.animate(
      [
        { opacity: 0, transform: transform(start), easing: 'ease-out' },
        { opacity, transform: transform(peak), offset: 0.42 },
        { opacity: 0, transform: transform(end), easing: 'ease-in' },
      ],
      { duration: duration * (1 - delay), delay: duration * delay },
    )
    // Отмена до первого кадра отклоняет finished даже без события cancel.
    const remove = () => wrap.remove()
    void animation.finished.then(remove, remove)
  }
  function rise(mark: string, color: string, y = 0) {
    layer(mark, color, [0, y + 100, 0.44], [0, y, 1], [0, y - 138, 1.18], { delay: 0.12 })
  }
  function halo(mark: string, color: string) {
    layer(mark, color, [0, 0, 0.44, -50], [0, 0, 1], [0, 0, 1.23, 42], { behind: true })
  }
  function channel() {
    move('chest', [6], [-5], [-3])
    move('head', [12], [-9], [-6])
    move('arm', [9], [-23], [-16])
    move('wrist', [-8], [29], [20])
    move('cape', [-3], [9], [4])
  }
  switch (id) {
    case 'secondwind':
      move('chest', [9, 0, 8], [-8], [-4])
      move('head', [10], [-13], [-5])
      move('guard', [-28], [-12], [4])
      rise(art.stream, mint, 16)
      rise(art.shards, gold, -28)
      break
    case 'actionsurge':
      move('pose', [-4], [6, 9, 0], [4])
      move('arm', [-27], [12], [3])
      move('wrist', [12], [47], [9])
      move('cape', [2], [16], [7])
      halo(art.crescent, gold)
      layer(art.crescent, '#fffada', [0, 0, 0.52, 204], [0, 0, 1.26, 97], [0, 0, 1.45, -10], {
        opacity: 0.78,
      })
      break
    case 'flameblade':
    case 'divinefavor': {
      channel()
      const fire = id === 'flameblade'
      const parent = model.querySelector<SVGGElement>('.ha-wrist')
      layer(
        fire ? art.plume : art.cross,
        fire ? '#ffbf35' : gold,
        [0, 0, 0.15],
        [0, fire ? 0 : -56, 1],
        [0, -40, 1.25],
        { parent, anchor: 'rotate(9)', delay: 0.16 },
      )
      layer(art.shards, gold, [0, 0, 0.1], [0, -55, 0.65], [0, -115, 1], {
        parent,
        anchor: 'rotate(9)',
        delay: 0.26,
      })
      if (!fire) halo(art.rays, gold)
      break
    }
    case 'hide':
    case 'mistystep':
    case 'invisibility':
      move('pose', [3, -4, 4], [-6, -15, 14], [-4, -9, 10])
      move('chest', [6], [14], [9])
      move('cape', [3], [11], [7])
      model.animate(
        [
          { opacity: 1 },
          { opacity: 0.12, offset: 0.46 },
          { opacity: 0.28, offset: 0.74 },
          { opacity: id === 'mistystep' ? 1 : 0.48 },
        ],
        duration,
      )
      layer(
        art.smoke,
        id === 'hide' ? '#8352ca' : '#92cee5',
        [0, 82, 0.48, -25],
        [-15, 0, 1.04],
        [24, -80, 1.38, 29],
      )
      layer(
        art.smoke,
        id === 'hide' ? '#bd88ff' : '#eaffff',
        [0, 70, 0.36, 26],
        [4, 8, 0.95, 161],
        [-15, -54, 1.12, 216],
        { behind: true, delay: 0.14 },
      )
      if (id === 'mistystep') rise(art.stream, '#d7eaff', 42)
      if (id === 'invisibility') {
        move('strum', [11], [-16], [7])
        halo(art.seal, '#8e98ff')
      }
      break
    case 'disengage':
      move('pose', [5, 3, 7], [-5, -48, -9], [-3, -39, 3])
      move('lead', [9], [-19], [-5])
      move('trail', [-9], [18], [7])
      move('cape', [3], [-15], [8])
      layer(art.stream, '#87eadb', [52, 70, 0.36], [0, 54, 0.96], [-92, 45, 0.8])
      break
    case 'cuttingwords':
      move('strum', [-18], [17])
      move('head', [-9], [6])
      move('chest', [-4], [9])
      layer(art.notes, '#fb89a4', [0, 0, 0.2], [86, -35, 0.66], [235, -58, 0.48])
      break
    case 'inspiration':
    case 'healingword':
      move('strum', [-19], [16], [-11], [13], [-6])
      move('head', [9], [-13], [5], [-8])
      move('chest', [6], [-7], [3], [-4])
      if (!model.querySelector('.ha-strum')) move('arm', [6], [-22], [-13])
      rise(art.notes, id === 'inspiration' ? '#ff9bdf' : mint, -8)
      if (id === 'inspiration') halo(art.ring, '#f98bcb')
      else rise(art.heal, gold, 48)
      break
    case 'recover':
      move('chest', [4], [9, 0, 7], [7])
      move('head', [8], [16], [12])
      move('guard', [-18], [-32], [-28])
      halo(art.seal, model.classList.contains('ha-bard') ? '#ff97e8' : '#87caff')
      rise(art.shards, mint)
      break
    case 'quicken':
      channel()
      halo(art.seal, '#bf87ff')
      layer(art.bolt, '#ab7aff', [32, -89, 0.33], [18, 0, 0.79], [-22, 62, 0.86])
      break
    case 'melt':
      channel()
      for (const side of [-1, 1])
        layer(
          art.crystal,
          side === 1 ? '#87d6ff' : '#e69bff',
          [side * 126, -66, 0.45],
          [side * 28, -10, 1],
          [0, 0, 0],
        )
      layer(art.cross, '#ffffff', [0, 0, 0], [0, 0, 0.8], [0, 0, 1.4], { delay: 0.52 })
      break
    case 'layonhands':
    case 'curewounds':
      move('head', [12], [18], [-5])
      move('chest', [6], [9], [-4])
      move('guard', [-14], [-34, 10, -4], [-26])
      rise(id === 'layonhands' ? art.feathers : art.heal, id === 'layonhands' ? gold : mint, 20)
      layer(art.cross, gold, [0, 0, 0], [0, 0, 0.74], [0, -21, 1], { delay: 0.17 })
      break
    case 'bless':
      channel()
      halo(art.rays, gold)
      layer(art.shards, gold, [0, -154, 0.7], [0, -70, 1], [0, 80, 1.22])
      break
    case 'shield':
    case 'shieldoffaith':
      move('pose', [-4], [3], [2])
      move('guard', [-19], [-65, 17, -5], [-57, 14, -4])
      move('shield', [20], [67], [57])
      layer(art.shield, id === 'shield' ? '#88d5ff' : gold, [0, 0, 0.4], [14, 0, 0.98], [28, 0, 1.14])
      if (id === 'shieldoffaith') halo(art.rays, gold)
      break
    case 'flameshield':
      channel()
      move('strum', [-17], [14], [-9], [12])
      halo(art.ring, '#ff772b')
      rise(art.fireWall, '#ffbf37', 9)
      break
    case 'mirrorimage':
      channel()
      if (!model.id) model.id = 'mirror-model-' + ++reflection
      for (const [x, y] of [
        [-54, 0],
        [54, 0],
        [0, -26],
      ]) {
        layer(`<use href="#${model.id}"/>`, '#ace3ff', [0, 0, 1], [x, y, 1], [x * 0.35, 0, 1], {
          anchor: 'translate(0 0)',
          behind: true,
          opacity: 0.61,
        })
      }
      break
    case 'abysschains':
      channel()
      for (const side of [-1, 1])
        layer(
          art.chain,
          '#dda6ff',
          [side * 167, side * 76, 0.6, side * 30],
          [0, 0, 1, side * 30],
          [0, 12, 0.87, side * 30],
          { parent: target },
        )
      break
    case 'smite':
      layer(art.rays, gold, [0, 0, 0.2], [0, 0, 1], [0, 0, 1.36], { parent: target, behind: true })
      layer(art.cross, gold, [0, -170, 0.32], [0, 0, 1], [0, 30, 1.26], { parent: target })
      break
    default:
      return 0
  }
  return ms
}
