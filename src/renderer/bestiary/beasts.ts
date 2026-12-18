import {
  at,
  black,
  blood,
  bone,
  bones,
  cut,
  eye,
  fill,
  gold,
  hatch,
  horn,
  hues,
  joint,
  paper,
  repeat,
  scratch,
  teeth,
  type Pigment,
} from './ink'

export function talons([lit, mid, dark]: Pigment) {
  return (
    cut('M-16 -23L6 -28L24 -3L19 20L5 9L-17 19L-30 6L-24 -7Z', dark) +
    fill('M-24 0L-14 -20L8 -21L-9 -15L-11 -7L12 -12L-9 -3L12 3L-9 3L-26 10Z', mid) +
    fill('M-24 0L-15 -18L-6 -19L-15 -13L-11 -8Z', lit) +
    repeat(3, (i) =>
      at(
        -24 + i * 17,
        5 + i * 4,
        cut('M-7 -6L5 -8L10 6L-6 28L-4 9Z', mid, 4) + cut('M-5 8L4 10Q-3 31 -20 34Q-9 23 -5 8', bone, 3),
        1 - i * 0.09,
        -6 - i * 10,
      ),
    )
  )
}
function snout(kind: string, [lit, mid, dark]: Pigment) {
  const rat = kind === 'rat',
    wolf = kind === 'werewolf',
    dead = kind === 'padalshchik',
    scaled = kind === 'basilisk',
    wyrm = kind === 'dragon' || kind === 'ancient_white_dragon'
  const crest = rat
    ? cut('M93 100Q76 37 114 44Q154 42 129 93L108 108Z', '#74403f', 7) +
      fill('M110 94Q89 61 108 56L125 57L115 65L125 72L109 86Z') +
      scratch('M94 69Q93 41 117 47', bone, 4)
    : wyrm || kind === 'kobold'
      ? at(121, 85, horn, 1.42, 61) + at(92, 75, horn, 1.16, 37) + at(142, 110, horn, 1, 87)
      : scaled
        ? repeat(4, (i) => at(77 + i * 21, 88 + i * 9, horn, 0.77 + (i % 2) * 0.35, i * 16))
        : dead
          ? at(129, 103, bones(0, 0), 1.2)
          : cut('M75 91L53 33L106 73L154 16L142 87Z', mid, 7) +
            fill('M64 49L84 77L73 73ZM108 78L149 28L128 91L129 67Z') +
            scratch('M113 70L148 28', lit, 3)
  const jaw = joint(
    'be-jaw',
    117,
    126,
    cut('M108 116L134 127L99 164L44 182L26 164L86 144Z', dark, 6) +
      fill('M29 165L79 148L109 129L86 155L52 167L61 165L43 176Z', mid) +
      fill('M31 164L67 155L55 162L64 162L37 170Z', lit) +
      teeth(35, 163, 7, 1, -17, true) +
      hatch(72, 158, 5, 11, -4),
  )
  return (
    fill('M34 137L102 111L126 127L87 158L34 168Z') +
    fill('M44 162Q69 140 108 131L82 155Z', blood) +
    jaw +
    crest +
    cut(
      'M56 100L83 74L119 73L143 97L164 92L146 115L159 121L113 143L119 126L90 135L66 130L49 141L26 139L12 117Z',
      mid,
      7,
    ) +
    fill('M20 118L59 102L86 78L116 78L93 89L112 89L68 108L78 111L43 121L50 132L31 131Z', lit) +
    fill(
      'M83 115L134 83L119 102L140 95L123 114L152 102L132 123L116 122L121 110L103 122L98 117L80 126L67 122L36 132L48 122L40 120Z',
      dark,
    ) +
    fill(
      'M13 117L34 115L29 127L21 130ZM69 111L79 94L105 94L125 86L99 110L78 106ZM104 117L123 106L115 120L137 114L109 138L109 122L75 136L86 124L51 137L67 126Z',
    ) +
    teeth(34, 136, 8, 1.04, -8) +
    cut(rat ? 'M30 135L42 134L39 151L29 160Z' : 'M39 133L53 131L47 157Z', paper, 3) +
    eye(89, 101, 1.02, wyrm ? '#65ffff' : '#ff421c', -18) +
    hatch(52, 109, 6, 9, 5) +
    hatch(121, 109, 5, 13, -6) +
    (rat
      ? scratch('M43 122L6 102M39 123L-6 123M46 127L5 149M39 125L-4 132', '#d6ae81', 1.8)
      : wolf
        ? fill('M112 108L175 82L143 119L167 115L121 147L123 139L104 150L131 115L111 124Z', dark) +
          scratch('M123 109L148 98M121 133L144 123', lit, 3)
        : scaled
          ? eye(110, 93, 0.7, '#ffb900') + eye(76, 92, 0.61, '#ffb900')
          : dead
            ? fill(
                'M35 113L54 105L63 112L76 117L54 119L55 124L43 120ZM110 80L116 96L108 103L113 111L98 120L103 106Z',
                bone,
              )
            : cut('M35 113L42 92L48 110ZM104 106L158 66L143 92Z', lit, 4))
  )
}
function paw([lit, mid, dark]: Pigment, back = false) {
  return (
    cut('M5 -17L38 -9L32 32L18 60L34 85L27 108L-3 109L-8 90L-16 63L-11 38L-21 23Z', dark, 6) +
    fill('M-16 18L9 -13L26 -7L12 32L16 23L6 52L10 58L-3 56L2 75L10 94L-4 94L-12 57L-4 39Z', mid) +
    fill('M-13 22L2 -6L19 -10L6 3L-2 28L-3 12ZM-9 62L-1 48L1 55L-5 56L-1 79Z', lit) +
    fill('M-9 48L5 29L15 25L4 38L5 43L22 35L10 58L27 83L4 58Z') +
    hatch(6, 23, 4, 14) +
    at(8, 101, talons(back ? hues.void : [lit, mid, dark]), 0.93, 34)
  )
}
export function wing([lit, mid, dark]: Pigment, feathers = false) {
  if (feathers)
    return (
      repeat(8, (i) =>
        at(
          185,
          99,
          cut('M-8 22Q-27 -45 -2 -118Q6 -69 12 -51L21 -63L12 -26L19 -33L8 16Z', dark, 5) +
            fill('M-2 -110L-3 -57L7 -32L0 -38L2 7L-14 -41L-8 -36Z', mid) +
            fill('M-3 -108L-7 -49L-12 -37Z', lit) +
            hatch(-7, -41, 3, 14, 7),
          1 - i * 0.025,
          24 + i * 14,
        ),
      ) +
      cut('M167 135Q160 81 211 54L240 55L220 71L248 75L218 91L235 95L189 114L183 145Z', mid) +
      fill('M188 78L218 61L199 83L223 80L186 101L207 99L181 121Z')
    )
  return (
    cut(
      'M159 144L183 59L243 1L244 23L275 65L262 61L304 163Q266 136 244 187L225 164L204 193L191 158Z',
      dark,
      7,
    ) +
    fill(
      'M180 96L188 58L241 7L224 42L258 43L283 115L252 72L278 144L252 150L226 61L237 151L221 134L201 155L214 45Z',
      mid,
    ) +
    fill(
      'M179 133L191 67L204 56L194 123L212 63L204 164L222 119L228 130L218 54L247 148L258 158L228 52L253 116L246 84L282 142L296 153L271 140L245 179L222 149L200 174Z',
    ) +
    scratch('M180 93L188 61L237 10L225 37M228 40L257 44L273 79M211 50L191 113', lit, 4) +
    hatch(243, 73, 4, 24, 11)
  )
}
const packs = {
  rat: hues.ox,
  werewolf: hues.night,
  padalshchik: hues.linen,
  basilisk: hues.moss,
  dragon: hues.ice,
  ancient_white_dragon: hues.ice,
  kobold: hues.rust,
}
export function beast(id: keyof typeof packs) {
  const fur = packs[id],
    [lit, mid, dark] = fur
  const rat = id === 'rat',
    wolf = id === 'werewolf',
    lizard = id === 'basilisk',
    kobold = id === 'kobold',
    dead = id === 'padalshchik',
    elder = id === 'ancient_white_dragon',
    dragon = elder || id === 'dragon'
  const tail = joint(
    'dd-tail',
    221,
    172,
    rat
      ? scratch('M204 170C331 215 322 52 257 51S216 135 263 102', black, 20) +
          scratch('M204 170C331 215 322 52 257 51S216 135 263 102', '#9e5e56', 10) +
          scratch('M279 162C329 98 264 21 233 70', bone, 2) +
          hatch(227, 171, 8, 13, -3)
      : cut('M205 160Q278 192 286 84L301 62L298 133Q296 211 230 216L194 205Z', dark) +
          fill('M219 171Q286 201 298 88Q290 193 239 193Z', mid) +
          (dragon || kobold || lizard
            ? at(291, 101, horn, 0.93, 6) +
              repeat(4, (i) => at(257 + i * 10, 175 - i * 13, horn, 0.39, -25 + i * 4))
            : ''),
  )
  const back =
    cut(
      'M81 158L119 100L173 76L205 81L211 94L241 104L265 152L257 189L212 212L171 196L137 209L97 186Z',
      dark,
      7,
    ) +
    fill('M89 156L127 101L173 79L204 86L196 91L232 110L247 132L200 115L221 145L168 121L132 165Z', mid) +
    fill('M141 100L183 79L205 86L179 87L217 111L183 96L193 112L164 100L143 116Z', lit) +
    fill('M150 154L199 114L184 143L225 136L178 164L190 163L142 191L156 167L129 172Z') +
    hatch(177, 111, 8, 28, -14) +
    (dead || rat
      ? repeat(5, (i) =>
          at(159 + i * 13, 125 + i * 4, cut('M1 -6Q24 6 2 47L4 16L-6 -4Z', bone, 4), 0.98 - i * 0.06, 3),
        )
      : lizard
        ? repeat(6, (i) => at(125 + i * 26, 106 + Math.abs(2 - i) * 13, horn, 1 - i * 0.05, 5 + i * 10))
        : repeat(5, (i) => at(160 + i * 13, 104 + i * 7, cut('M-9 3L14 -9L2 20L-9 26Z', mid, 3), 0.78)))
  const neck = dragon
    ? cut('M151 160L115 183Q79 181 94 74L135 55L181 137Z', mid, 6) +
      repeat(6, (i) =>
        at(115 + i * i, 89 + i * 14, cut('M-24 2L5 -8L17 4L-11 16L-24 10Z', lit, 3), 0.87, 8 - i * 5),
      )
    : ''
  const head = joint(
    'dd-head',
    121,
    112,
    snout(id, fur) +
      (elder
        ? repeat(3, (i) => at(99 + i * 20, 84 + i * 12, horn, 1.34, 14 + i * 23)) +
          scratch('M66 109L100 77M68 120L112 86', '#844746', 3)
        : ''),
    wolf || dead ? undefined : 'bite',
  )
  const mane =
    wolf || dead
      ? repeat(6, (i) =>
          at(
            134 + i * 14,
            83 + i * 6,
            cut('M-16 23L-6 -9L21 -48L15 -13L28 -25L8 26Z', dark, 4) +
              fill('M-6 1L18 -40L1 10L11 -5L-5 18Z', mid) +
              scratch('M-3 -8L14 -31', lit, 2),
            1 - i * 0.05,
            i * 8,
          ),
        )
      : ''
  if (kobold || wolf) {
    const hide = wolf
      ? mane
      : cut('M102 90L191 79L227 107L178 100L174 129L111 124Z', '#922b20') +
        scratch('M118 109L165 117L211 103', gold, 3)
    const chest =
      cut('M100 121L158 81L201 96L211 127L180 179L206 197L184 221L148 205L115 221L120 181L93 156Z', dark, 7) +
      fill('M100 130L137 101L177 96L168 121L129 145L165 137L128 160L147 181L121 176Z', mid) +
      scratch('M103 134L130 149L153 142M117 154L131 164L149 159', lit, 3) +
      (wolf
        ? fill('M112 151L138 167L172 136L162 191L153 181L147 205Z')
        : cut('M111 168L138 178L188 166L182 186L143 224L123 193Z', '#862622') + bones(134, 182, 0.76))
    return (
      tail +
      joint('be-lead', 111, 185, at(111, 185, paw(fur), 0.82, 24)) +
      joint('be-stride', 191, 178, at(191, 178, paw(fur), 0.87, -21)) +
      joint(
        'be-body',
        151,
        182,
        joint('dd-arm-r', 116, 121, at(109, 120, paw(fur, true), 0.96, 44)) +
          chest +
          hide +
          at(2, -40, head, 1, 6) +
          joint(
            'dd-arm-l',
            176,
            119,
            cut('M155 134L165 92L201 90L225 121L227 162L243 172L218 219L182 212L196 179L186 144Z', dark, 7) +
              fill(
                'M163 131L172 98L194 95L211 119L187 112L207 147L178 129L181 141ZM190 204L215 154L231 174L212 170Z',
                mid,
              ) +
              scratch('M162 122L172 98L188 95M195 180L211 165', lit, 4) +
              hatch(206, 118, 5, 21, -4) +
              joint('be-elbow', 209, 168, at(200, 218, talons(fur), wolf ? 1.52 : 1.15, 10)),
            wolf ? 'claw' : undefined,
          ),
      )
    )
  }
  if (rat)
    return (
      tail +
      joint('be-lead', 203, 182, at(203, 182, paw(fur), 0.73, -25)) +
      joint(
        'be-body',
        207,
        173,
        joint('be-stride', 87, 178, at(87, 178, paw(fur), 0.74, 16)) +
          back +
          at(-13, 31, head, 1.04, -6) +
          joint('be-lead', 146, 159, joint('dd-arm-l', 146, 159, at(148, 162, paw(fur), 0.91, 22))),
      ) +
      joint('be-stride', 239, 162, at(239, 162, paw(fur), 0.88, -1))
    )
  const arm = joint('dd-arm-l', 148, 137, at(145, 144, paw(fur), 1.04, 9), dead ? 'claw' : undefined)
  const body =
    (dragon ? joint('dd-wing-r', 176, 119, at(-28, -26, wing(fur), 1.15, -3)) : '') +
    joint('be-stride', 83, 149, at(83, 149, paw(hues.void, true), 0.94, 15)) +
    back +
    mane +
    neck +
    at(dragon ? -2 : -4, dragon ? -36 : 7, head) +
    joint('be-lead', 148, 137, arm)
  return (
    (elder ? '' : tail) +
    joint('be-lead', 206, 154, at(206, 154, paw(hues.void, true), 0.93, 2)) +
    (lizard ? at(176, 161, paw(fur), 0.92, -7) : '') +
    joint('be-body', 207, 173, body) +
    joint('be-stride', 224, 149, at(224, 149, paw(fur), 1, -7)) +
    (elder ? tail : '')
  )
}
