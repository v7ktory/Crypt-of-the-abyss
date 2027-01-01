// The engine chooses an attack from the monster's ordered list. No localized
// text or random rolls here. The same pose drives SVG, Pixi and the floor cast.
export const enemyContact = 430
export const enemyRelease = 260
export const enemyRecovery = 650
export const repertoire = {
  rat: ['bite'],
  kobold: ['bite'],
  bandit: ['cut', 'bolt'],
  eric_pinsow: ['thrust', 'knife'],
  skeleton: ['thrust', 'bow'],
  zombie: ['smash'],
  goblin: ['cut', 'bow'],
  orc: ['chop'],
  hobgoblin: ['thrust'],
  ghoul: ['rake'],
  harpy: ['dive'],
  anaconda: ['bite'],
  specter: ['drain'],
  erinni: ['sting'],
  ghast: ['rake'],
  mummy: ['smash'],
  basilisk: ['bite'],
  troll: ['bite', 'rake'],
  fireelemental: ['burn'],
  ogre: ['crush'],
  werewolf: ['pounce'],
  dragon: ['bite', 'rake'],
  ancient_white_dragon: ['bite', 'rake', 'lash'],
  firegiant: ['chop'],
  vrock: ['dive'],
  hezrou: ['bite', 'rake'],
  cornugon: ['rake'],
  glabrezu: ['pincer'],
  nalfeshnee: ['bite', 'stomp'],
  icedevil: ['rake'],
  marilith: ['flurry'],
  deathknight: ['cut'],
  pitfiend: ['chop'],
  padalshchik: ['pounce'],
  sirena: ['shards'],
  ashworm: ['maw'],
  rustedbaron: ['chop'],
  erarkh: ['crush'],
} as const
export type Kind = keyof typeof repertoire
export type Style = (typeof repertoire)[Kind][number]
export type Special = 'cry' | 'breath' | 'song' | 'gaze' | 'dirtytrick' | 'abyss'
export function enemyStyle(kind: string, index = 0): Style {
  const moves = repertoire[kind as Kind]
  return moves?.[index] ?? moves?.[0] ?? 'rake'
}

type Pose = [degrees: number, x?: number, y?: number, scale?: number]
const active = new WeakMap<Element, Animation>()
function play(node: Element | null, speed: number, frames: Keyframe[], end: number) {
  if (!node?.animate || !speed) return
  active.get(node)?.cancel()
  active.set(node, node.animate(frames, { duration: end / speed }))
}
function track(root: Element, speed: number) {
  return (
    part: string | Element,
    wind: Pose,
    strike: Pose,
    hit = enemyContact,
    end = enemyRecovery,
    load = 0.59,
  ) => {
    const el = typeof part === 'string' ? root.querySelector('.' + part) : part
    if (!el) return
    const pose = (ms: number, [r, x = 0, y = 0, s = 1]: Pose, easing = 'ease-out') => ({
      offset: ms / end,
      transform: `translate(${x}px,${y}px) rotate(${r}deg) scale(${s})`,
      easing,
    })
    // После контакта тяжёлая конечность ещё движется по дуге, затем возвращается.
    const carry = part === 'dd-arm-l' || part === 'be-elbow' || part === 'be-body'
    const [angle, x = 0, y = 0, scale] = strike
    play(
      el,
      speed,
      [
        { offset: 0, easing: 'cubic-bezier(.36,.03,.35,1)' },
        pose(hit * load, wind, 'ease-in'),
        pose(hit * (load + 0.055), wind, 'cubic-bezier(.43,0,.32,1)'),
        pose(hit, strike),
        ...(carry && hit === enemyContact
          ? [pose(hit + 55, [angle + (angle - wind[0]) * 0.055, x * 1.08, y + 1, scale], 'ease-in-out')]
          : []),
        { offset: 1 },
      ],
      end,
    )
  }
}
function drawWeapon(root: Element, speed: number, style: Style) {
  const release = enemyRelease / 510
  const pull = style === 'bow' ? 22 : 0
  play(
    root.querySelector('.be-string'),
    speed,
    [
      { transform: 'scaleX(1)' },
      { transform: 'scaleX(' + (1 + pull / 48) + ')', offset: release - 0.045 },
      { transform: 'scaleX(.04)', offset: release + 0.03 },
      { transform: 'scaleX(.16)', offset: 1 },
    ],
    510,
  )
  play(
    root.querySelector('.be-ammo'),
    speed,
    [
      { opacity: 1, transform: 'none' },
      { opacity: 1, transform: 'translateX(' + pull + 'px)', offset: release - 0.06 },
      { opacity: 0, transform: 'translateX(-22px)', offset: release },
      { opacity: 0, transform: 'none' },
    ],
    510,
  )
  play(
    root.querySelector('.be-draw'),
    speed,
    [
      { transform: 'none' },
      { transform: 'translateX(' + pull + 'px)', offset: release },
      { transform: 'translateX(' + (pull + 10) + 'px)', offset: release + 0.09 },
      { transform: 'none' },
    ],
    510,
  )
  for (const part of ['be-aim', 'dd-arm-l', 'dd-arm-r']) {
    const shown = part === 'be-aim' ? 1 : 0
    const node = root.querySelector('.' + part)
    // Transform and opacity are separate tracks. The melee atlas never draws
    // the alternate equipment since ranged actors stay at their origin.
    node?.animate(
      [
        { opacity: 1 - shown },
        { opacity: shown, offset: 0.21 },
        { opacity: shown, offset: 0.88 },
        { opacity: 1 - shown },
      ],
      { duration: 510 / speed },
    )
  }
}
// Arm and paw lengths differ. Set shoulder and elbow angles at contact so
// the leading claw clears the face. Quadrupeds rotate the whole foreleg.
const extension: Partial<Record<Kind, [number, number]>> = {
  glabrezu: [68, -45],
  dragon: [58, 0],
  ancient_white_dragon: [58, 0],
  werewolf: [67, -13],
  padalshchik: [63, 0],
}
export function enemyAttack(root: Element, kind: Kind, style: Style, speed: number) {
  if (!speed) return
  const move = track(root, speed)
  const heavy = style === 'crush' || style === 'chop' || style === 'smash' || style === 'stomp'
  const shot = style === 'bow' || style === 'bolt' || style === 'knife' || style === 'shards'
  const claw = style === 'rake' || style === 'pounce' || style === 'dive' || style === 'pincer'
  const bite = style === 'bite' || style === 'maw'
  const leap = style === 'pounce' || style === 'dive'
  const reach = style === 'thrust' || style === 'drain' || style === 'burn'
  const drop = style === 'dive' ? -38 : style === 'pounce' ? 19 : 0
  const beat = shot ? enemyRelease : enemyContact
  const coil = kind === 'anaconda' || kind === 'ashworm'
  const wind = heavy ? 18 : shot ? 4 : coil ? 22 : 11
  const lean = heavy ? -16 : shot ? -5 : coil ? -24 : reach ? -17 : -12
  if (style === 'lash') move('be-body', [19, 9, -7], [-8, -29, 13], beat, 664)
  else
    move(
      'be-body',
      [wind, heavy ? 11 : 6, drop],
      [lean, shot ? -5 : reach || leap ? -26 : -15, leap ? -13 : heavy ? 6 : 1],
      beat,
      shot ? 510 : 652,
      heavy ? 0.65 : 0.54,
    )
  move('be-cloak', [-12], [20], beat + 39, 685)
  move('dd-wing-l', [24], [-17], beat - 35, 645)
  move('dd-wing-r', [-27], [22], beat - 35, 645)
  move('dd-arm-r', [20], [-24], beat, 615)
  if (style !== 'lash' && style !== 'sting') move('dd-tail', [14], [-18], beat + 15, 640)
  move(
    'dd-head',
    [bite ? 12 : -wind * 0.75],
    bite ? [coil ? 15 : -4, -19, coil ? -12 : 3] : [-lean * 0.73],
    beat,
  )
  if (style === 'shards') {
    move('dd-arm-l', [-29], [91, -8, -6], beat)
    move('be-elbow', [-13], [-34], beat)
    return
  }
  if (shot) {
    drawWeapon(root, speed, style)
    move('be-aim', style === 'knife' ? [-34, 28, -24] : [-7, 12, 4], [4, -23, -7], beat)
    move('dd-arm-l', [-38], [23], beat)
    return
  }
  if (bite) {
    move('be-jaw', [-31], [5], beat, enemyRecovery, 0.65)
    move('be-maw', [-33, 0, 0, 1.14], [40, 0, 0, 0.75])
    move('dd-arm-l', [-14], [11], beat, 620)
  } else if (style === 'lash') {
    move('dd-tail', [17], [-100, -29, 9, 1.48], beat, 668)
    move('dd-arm-l', [14], [-31])
  } else if (style === 'sting') {
    move('dd-tail', [-16, 11, -9], [32, -13, -9])
    move('dd-arm-l', [-14], [-39])
  } else if (style === 'stomp') {
    move('be-stride', [44, -29, -48], [32, -38, 0], beat, 623, 0.68)
    move('dd-arm-l', [38], [-19])
  } else if (claw || style === 'smash' || style === 'drain' || style === 'burn') {
    const [shoulder, elbow] = extension[kind] ?? [96, heavy ? -26 : -37]
    move('dd-arm-l', [heavy ? -62 : -31, 6, -6], [shoulder, -12, heavy ? 10 : -3])
    move('be-elbow', [heavy ? 54 : -13], [elbow], beat, 603)
  } else {
    const thrust = style === 'thrust'
    move('dd-arm-l', [thrust ? -49 : heavy ? -62 : -45], [thrust ? 28 : heavy ? 22 : 25, -4, thrust ? -4 : 1])
    move('be-elbow', [thrust ? 68 : heavy ? 148 : 128], [thrust ? 21 : heavy ? 16 : 23], beat, 590, 0.61)
    if (style === 'flurry') {
      root
        .querySelectorAll('.be-sabre')
        .forEach((arm, i) => move(arm, [-44 - i * 8], [94 + i * 23, -12, -12], 312 + i * 39, 626))
    }
  }
}
export function enemyCast(root: Element, type: Special, speed: number) {
  const move = track(root, speed)
  const sound = type === 'song' || type === 'cry'
  move('be-body', [11, 8, 7], [sound ? 7 : -13, -12, -6], 338, 754)
  move('dd-head', [9], [sound ? 21 : -4, -13, 1], 330, 706)
  move('be-jaw', [2], [-29], 318, 690)
  move('dd-arm-l', [-18], [type === 'dirtytrick' ? 55 : 26], 322, 684)
  move('dd-arm-r', [13], [34], 335, 602)
  move('dd-wing-r', [18], [-23], 315, 775)
  move('dd-wing-l', [-14], [21], 315, 775)
  move('dd-tail', [-12], [16], 339, 720)
}
