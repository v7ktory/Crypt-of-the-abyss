import {
  at,
  black,
  blood,
  bone,
  bones,
  cut,
  fill,
  flare,
  gold,
  hatch,
  hues,
  joint,
  nail,
  paper,
  repeat,
  scratch,
  shade,
  type Pigment,
} from './ink'

export type Weapon =
  | 'sabre'
  | 'knife'
  | 'sword'
  | 'cleaver'
  | 'axe'
  | 'club'
  | 'censer'
  | 'inferno'
  | 'grave'
  | 'rapier'
  | 'brand'
const guard =
  cut('M-34 -25L-19 -18L-21 -8L-14 -1L-23 21L-34 25L-28 1Z', '#8d5832', 4) +
  fill('M-32 -22L-23 -17L-26 -6L-27 4L-30 20L-22 10L-28 -2Z', bone) +
  at(-24, 0, nail, 0.82)
const haft = cut('M-45 -6L31 -5L34 5L-44 7Z', '#69422f', 4) + at(32, 0, nail, 1.3)
export function weapon(w: Weapon) {
  if (w === 'axe')
    return (
      cut('M-114 -7L43 -5L46 4L-113 8Z', '#804732') +
      hatch(-74, -4, 10, 9, -7) +
      cut(
        'M-130 -9L-111 -19L-117 -49Q-90 -32 -66 -38L-86 -19L-93 -15L-93 14Q-79 32 -60 24L-79 46L-73 47Q-92 60 -126 54L-120 39L-126 31L-114 13Z',
        '#685554',
      ) +
      fill('M-115 -45L-98 -26L-78 -33L-94 -24L-98 17L-86 30L-108 24L-110 -13L-125 -7L-105 -19Z') +
      fill(
        'M-116 -46L-95 -37L-66 -38L-75 -34L-101 -32ZM-124 51Q-94 53 -67 31L-81 48L-93 50L-95 45L-99 52L-124 54Z',
        bone,
      ) +
      fill('M-122 32L-112 38L-111 27L-103 40L-91 35L-103 47L-121 49Z', blood) +
      at(-104, -2, nail)
    )
  if (w === 'club')
    return (
      cut('M-143 -4L-135 -30L-105 -23L-85 -28L-39 -12L39 -6L42 4L-49 14L-117 32L-137 21Z', '#69412e', 7) +
      fill('M-137 -4L-131 -22L-74 -13L-90 -9L-43 -6L-110 -2L-96 -5ZM-116 14L-51 8L-103 18Z', '#ba8251') +
      fill('M-140 15L-104 5L-118 12L-55 2L-105 19L-117 28L-134 19Z') +
      repeat(2, (i) =>
        at(
          -118 + 46 * i,
          0,
          cut('M-12 -26L-5 -50L2 -24L11 -22L8 16L12 21L1 26L-7 48L-9 24L-15 19Z', '#494045') +
            fill('M-10 -25L-5 -45L-5 -23L7 -22L-10 -12Z', bone) +
            at(-4, 3, nail),
          1 - i * 0.25,
          -5,
        ),
      )
    )
  if (w === 'censer')
    return (
      cut('M-97 -6H30L39 0L30 6H-97Z', '#b07c3f') +
      cut(
        'M-115 -15L-125 -42L-99 -27L-84 -39L-65 -17L-59 0L-65 17L-84 39L-99 27L-125 42L-115 15L-143 0Z',
        '#7e4c2b',
      ) +
      fill('M-138 0L-111 -7L-117 -31L-96 -16L-84 -31L-82 -12L-65 1L-87 -4L-84 31L-96 14L-118 30L-112 5Z') +
      bones(-99, 0, 1.1) +
      scratch('M-119 -32L-102 -21L-83 -34M-135 0H-121M-85 29L-74 13', bone, 4)
    )
  const fire = w === 'inferno' || w === 'brand'
  const wide = fire || w === 'cleaver' || w === 'grave'
  const curved = w === 'sabre' || w === 'rapier'
  const metal = w === 'grave' ? '#99ece1' : fire ? '#ffc459' : bone
  const d = curved
    ? 'M-22 -8Q-99 -3 -141 -41Q-124 -3 -102 4L-108 5Q-81 20 -22 8Z'
    : wide
      ? 'M-22 -13L-52 -17L-54 -12L-61 -17L-111 -21L-122 -12L-135 -14L-148 6L-107 22L-85 17L-77 11L-75 17L-25 13Z'
      : 'M-22 -10L-99 -9L-137 0L-100 10L-68 10L-61 5L-61 10L-23 9Z'
  return (
    (fire ? repeat(4, (i) => at(-117 + i * 23, -4, flare, 0.72 + (i % 2) * 0.33, 21)) : '') +
    haft +
    cut(d, fire ? '#a53420' : '#6e6970', 5) +
    (curved
      ? fill('M-135 -34Q-101 -6 -37 -5Q-105 -2 -123 -17L-101 3L-78 7Q-115 4 -135 -34Z', metal) +
        fill('M-105 -8Q-61 5 -33 -3L-41 5L-84 7Z')
      : wide
        ? fill('M-142 4L-111 -13L-75 -8L-90 -4L-34 -5L-47 4L-122 2Z') +
          fill(
            'M-141 5L-104 13L-77 10L-109 20ZM-69 11L-25 5L-28 11ZM-130 -12L-117 -10L-108 -18L-62 -14L-102 -13L-120 -5Z',
            metal,
          ) +
          repeat(4, (i) => at(-98 + i * 16, -1, fill('M-5 0L0 -5L4 0L0 6Z', i === 1 ? paper : metal), 0.8))
        : fill('M-129 0L-88 -7L-35 -7L-47 -3ZM-119 3L-72 5L-100 8Z', metal) +
          fill('M-113 1L-29 -2L-35 5L-66 2L-65 5Z')) +
    (w === 'cleaver' ? hatch(-125, -8, 6, 16, 6, blood) : '') +
    guard
  )
}
export function fist(x: number, y: number, [lit, mid, dark]: Pigment = hues.ox, s = 1) {
  return at(
    x,
    y,
    cut('M-17 5L-20 -7L-11 -18L4 -17L19 -9L16 11L7 18L-10 14Z', dark, 5) +
      fill('M-18 -6L-10 -15L5 -14L15 -8L7 -2L-3 -8L-15 4Z', mid) +
      fill('M-17 -6L-11 -14L1 -13L-10 -10L-9 -6L-4 -9L-2 -3L-9 -4L-13 3Z', lit) +
      scratch('M-8 9L-6 2L8 -3M-1 14L0 6L10 1M9 10L14 5', black, 3),
    s,
  )
}
export function armed(w: Weapon, metal: Pigment, angle = -12, scale = 1) {
  const [lit, mid, dark] = metal
  const plate =
    cut('M155 108L167 77L201 75L221 95L232 121L212 115L211 132L163 120Z', dark, 6) +
    fill('M158 109L169 81L198 78L216 96L179 94L169 113L187 117L162 116Z', mid) +
    fill('M160 104L170 81L198 77L212 91L195 83L175 87L168 94L188 91L169 99Z', lit) +
    fill('M175 110L184 97L208 99L221 111L197 106L209 115L174 115Z') +
    at(189, 107, nail, 0.71) +
    hatch(197, 86, 4, 10, -4)
  const upper =
    cut('M169 104L203 105L217 147L207 174L178 164L182 148L171 138Z', dark) +
    fill('M183 123L202 128L209 141L192 138L180 148L193 130L182 134Z', mid)
  const forearm =
    cut('M122 171L151 158L152 150L204 134L224 159L203 176L161 192L134 202Z', dark) +
    fill('M136 173L158 161L155 153L201 139L212 150L169 159L180 159L145 174Z', mid) +
    fill('M155 156L200 138L186 148L174 149L206 172L181 163L160 179Z') +
    scratch('M153 156L165 181M158 157L195 143M205 139L218 155', lit, 3) +
    hatch(162, 156, 5, 13, 7) +
    at(204, 157, nail, 0.8) +
    at(132, 182, weapon(w), scale, angle) +
    fist(132, 182, metal)
  return joint('dd-arm-l', 186, 102, upper + joint('be-elbow', 198, 157, forearm) + plate, 'swing')
}
export function aim(kind: 'bow' | 'bolt' | 'knife') {
  const bow = kind === 'bow'
  const weapon =
    kind === 'knife'
      ? joint(
          'be-ammo',
          88,
          120,
          at(88, 120, cut('M4 5L-9 -6L-66 -10L-82 -1L-56 8Z', bone) + scratch('M-16 -14L-16 13', gold, 5)),
        )
      : cut('M31 49Q77 93 47 122Q27 156 59 203L40 156L32 119L49 85Z', '#92643c') +
        joint('be-string', 44, 119, scratch('M31 49L92 119L59 203', bone, 2)) +
        (bow ? '' : cut('M19 113L136 111L155 137L117 124L51 125Z', '#876040')) +
        joint(
          'be-ammo',
          92,
          119,
          scratch('M14 121L93 117', bone, 4) + fill('M3 121L23 113L19 121L25 126Z', bone),
        )
  return joint(
    'be-aim',
    168,
    110,
    cut('M184 99L135 116L94 101L44 108L41 136L80 140L124 147L180 131Z', shade, 6) +
      fill('M174 103L122 125L86 112L47 112L68 120L53 125L137 137Z', '#856052') +
      hatch(60, 125, 6, 12) +
      weapon +
      fist(kind === 'knife' ? 86 : 48, 124, hues.ox, 0.86) +
      joint('be-draw', 101, 114, fist(101, 114, hues.plate, 0.72)),
  )
}
