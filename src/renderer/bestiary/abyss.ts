import {
  at,
  bone,
  bones,
  chain,
  cut,
  eye,
  fill,
  flare,
  gold,
  hatch,
  horn,
  hues,
  joint,
  nail,
  paper,
  repeat,
  scratch,
  shade,
  skull,
  teeth,
  type Pigment,
} from './ink'
import { armed, fist, weapon } from './arms'
import { talons, wing } from './beasts'
const skins = {
  harpy: hues.linen,
  vrock: hues.void,
  erinni: hues.wine,
  cornugon: hues.ox,
  glabrezu: hues.rust,
  icedevil: hues.ice,
  pitfiend: hues.wine,
  marilith: hues.violet,
  sirena: hues.brine,
  specter: hues.night,
  fireelemental: hues.wine,
}
type Form = keyof typeof skins
const iceShard =
  cut('M-16 -23L-9 -68L3 -99L12 -36L3 0Z', '#395470') +
  fill('M-13 -24L2 -92L0 -49L9 -36L-7 -24L3 -39L1 -8Z', '#97dfeb') +
  scratch('M-13 -33L1 -89L7 -55', paper, 3)
function demonHead(id: Form, [lit, mid, dark]: Pigment) {
  if (id === 'vrock')
    return (
      cut('M129 107L81 92L68 62L90 39L131 35L152 52L139 70L154 81Z', '#968877', 7) +
      fill('M76 59L91 42L127 39L138 47L98 50L120 56L92 60L86 74Z', bone) +
      cut('M89 62Q20 78 54 143Q58 105 85 109L112 78Z', '#baa172', 7) +
      fill('M47 122Q46 83 92 70L64 95L75 91Z', paper) +
      fill('M65 91L70 79L80 78ZM51 132L61 104L108 77L85 110L62 111Z') +
      eye(111, 65, 1.35, '#ffc635') +
      hatch(128, 49, 5, 21)
    )
  const ice = id === 'icedevil',
    fire = id === 'fireelemental',
    king = id === 'pitfiend',
    pincer = id === 'glabrezu'
  const head = fire
    ? at(104, 80, skull, 2.1, -9)
    : cut('M64 74L90 36L136 42L145 68L164 74L119 94L105 126L83 105L62 101L73 88L51 89Z', mid, 7) +
      fill('M61 84L87 50L116 43L105 56L130 54L78 72L84 77ZM78 92L109 86L99 97L86 106Z', lit) +
      fill(
        'M72 77L79 59L107 63L135 49L111 76L132 75L104 88L81 85L104 79L81 71L86 76ZM65 96L102 86L97 106L104 103L104 121L92 106Z',
      ) +
      hatch(113, 64, 5, 14, -4) +
      teeth(72, 94, 4, 0.83, -10)
  const horns = fire
    ? repeat(6, (i) => at(70 + i * 16, 70, flare, 0.97 + (i % 2) * 0.24, 31))
    : ice
      ? at(80, 60, iceShard, 1, -34) + at(115, 59, iceShard, 1.18, 34) + at(130, 66, iceShard, 1.01, 70)
      : at(98, 51, horn, king ? 1.52 : 1.04, -30) +
        at(132, 70, horn, king ? 1.92 : 1.48, 62) +
        (king ? at(137, 66, horn, 1.23, 16) + at(79, 67, horn, 0.86, -74) : '')
  return (
    horns +
    head +
    eye(98, 70, 1.13, ice ? '#76faff' : '#ffb12b', -16) +
    (pincer
      ? repeat(4, (i) =>
          at(
            73 + i * 12,
            98,
            cut('M-7 0Q-30 20 -8 48Q-12 30 9 2Z', '#864337', 4) + scratch('M-3 3Q-16 20 -11 29', bone, 2),
            1 + (i % 2) * 0.45,
            25 - i * 17,
          ),
        )
      : ice
        ? cut('M64 86L30 54L58 102L90 117L110 113L143 83L101 97L92 80L87 103Z', lit, 4)
        : king
          ? cut('M85 92L97 111L119 100L101 153L94 127L90 137Z', shade)
          : '')
  )
}
function oracle(id: Form, [lit, mid, dark]: Pigment) {
  const cold = id === 'sirena' || id === 'specter'
  return (
    repeat(6, (i) =>
      at(
        119,
        66,
        cut('M-6 28Q-11 -29 25 -63L19 -46L35 -55L22 -8L13 -12L12 26Z', dark, 4) +
          fill('M3 4L4 -28L21 -51L11 -17L26 -38L11 -6Z', mid),
        1.4 - i * 0.05,
        6 + i * 22,
      ),
    ) +
    (id === 'specter'
      ? at(101, 77, skull, 2.1)
      : cut('M69 51L96 33L134 49L138 72L119 84L110 100L86 111L76 93L65 86L72 74Z', mid, 6) +
        fill('M72 57L96 39L126 49L103 51L88 66L82 81L106 74L85 88L89 98L80 89L69 85Z', lit) +
        fill('M72 60L102 63L120 57L109 72L88 76L80 83L82 71L73 68ZM79 93L95 85L106 85L95 94Z') +
        scratch('M84 91L98 88', paper, 2) +
        hatch(114, 72, 3, 11)) +
    eye(100, 68, 1, cold ? '#79fdf9' : '#ff7623') +
    (id === 'harpy'
      ? cut('M65 63L70 36L140 12L168 17L127 39L160 35L124 48L149 59L112 52L95 54L108 46Z', '#352234') +
        scratch('M68 55L79 37L138 16M108 43L140 24', bone, 3)
      : repeat(5, (i) =>
          at(
            74 + i * 14,
            52,
            cut('M-8 7L-6 -44L6 -7L9 6Z', cold ? '#72c2c6' : gold, 4),
            0.84 + (i % 2) * 0.48,
            -21 + i * 14,
          ),
        ) + at(100, 49, nail, 1.3)) +
    scratch('M130 67L131 118M138 72L140 101', gold, 2) +
    at(131, 118, nail, 0.78)
  )
}
export function coils(skin: Pigment) {
  const [lit, mid, dark] = skin
  return (
    cut(
      'M102 164Q269 156 261 223L296 189Q294 239 261 259Q220 308 40 280Q-6 267 26 232L96 212L80 190Q147 209 151 225Q153 252 63 254L176 254Q271 210 102 204Z',
      dark,
      7,
    ) +
    fill(
      'M115 169Q254 168 249 228L239 235Q235 187 107 191ZM20 259Q14 236 126 222L100 234L128 230L62 248L79 241Q52 243 20 259ZM108 265Q225 268 285 220L260 248L268 248Q230 279 150 276L170 272Z',
      mid,
    ) +
    scratch('M121 169Q233 168 248 208M28 247Q54 229 111 226M150 267L198 261L236 250', lit, 4) +
    repeat(8, (i) => at(41 + i * 23, 270 - Math.abs(3 - i) * 1.3, fill('M-13 -7L3 3L12 -7L2 10Z'), 1, -10)) +
    hatch(40, 245, 8, 13, 5) +
    hatch(175, 186, 8, 16, -7)
  )
}
function nether(id: Form, skin: Pigment) {
  const [lit, mid, dark] = skin
  if (id === 'marilith') return coils(skin)
  if (id === 'erinni')
    return joint(
      'dd-tail',
      161,
      154,
      cut('M121 167L186 151L213 196Q247 276 116 262L74 245L124 229L157 210Z', shade, 7) +
        repeat(4, (i) =>
          at(
            166 + i * 9,
            177 + i * 19,
            cut('M-28 1L11 -11L31 -2L23 10L-15 17Z', i % 2 ? gold : mid),
            1 - i * 0.035,
            21 * i,
          ),
        ) +
        cut('M144 230L100 222L103 234L4 246L98 254L113 271L164 254Z', dark, 6) +
        fill('M12 245L97 239L113 231L133 238Z', bone),
      'reach',
    )
  if (id === 'sirena')
    return repeat(7, (i) => at(157 + i * 6, 277 - (i % 3) * 7, iceShard, 1.2 + (i % 3) * 0.45, i * 16 - 60))
  if (id === 'specter' || id === 'fireelemental')
    return joint(
      'dd-tail',
      153,
      146,
      id === 'specter'
        ? cut(
            'M99 142L69 219L100 206L61 256Q125 203 186 238Q224 260 271 226Q226 289 126 254L92 282L145 267Q252 309 291 196Q232 219 187 154Z',
            dark,
            6,
          ) +
            fill(
              'M119 182L141 164L95 221L148 203Q233 244 275 217Q234 260 156 223L179 224L139 216Z',
              '#6ea6ae',
            )
        : repeat(7, (i) => at(65 + i * 24, 266 + (i % 2) * 13, flare, 1.8 + (i % 2) * 0.5, -15 + i * 8)),
    )
  return repeat(2, (i) =>
    joint(
      i ? 'be-stride' : 'be-lead',
      i ? 191 : 96,
      179,
      at(
        i ? 191 : 96,
        179,
        cut('M-30 -9L21 -27L45 18L18 60L34 97L-32 106L-21 87L1 78L-19 53L-11 38Z', dark, 7) +
          fill('M-25 -8L13 -12L25 14L-5 5L4 39L25 24L3 57L14 76L-14 54L-4 35Z', mid) +
          scratch('M-21 -10L4 -12L12 -6M-13 47L-5 56L8 51', lit, 3) +
          (id === 'vrock' || id === 'harpy'
            ? at(2, 89, talons(skin), 0.86, 40)
            : teeth(-25, 98, 5, 1.1, -6, true) + hatch(7, 66, 4, 14)),
        1,
        i ? -12 : 5,
      ),
    ),
  )
}
export function abyss(id: Form) {
  const skin = skins[id],
    [lit, mid, dark] = skin
  const spirit = id === 'specter',
    fire = id === 'fireelemental',
    ice = id === 'icedevil',
    blades = id === 'marilith',
    king = id === 'pitfiend',
    bird = id === 'vrock' || id === 'harpy',
    bug = id === 'erinni',
    crystal = id === 'sirena'
  const oracleBody = spirit || crystal || bug || blades || id === 'harpy'
  const wings =
    bird || king || id === 'cornugon'
      ? joint('dd-wing-r', 176, 111, wing(skin, bird)) +
        at(
          295,
          33,
          '<g transform="scale(-1 1)">' + joint('dd-wing-l', 174, 111, wing(skin, bird)) + '</g>',
          0.94,
        )
      : bug
        ? joint(
            'dd-wing-r',
            177,
            136,
            repeat(3, (i) =>
              at(
                166,
                127,
                cut('M0 0Q46 -159 116 -103Q148 -45 0 0Z', '#bb8955', 6) +
                  fill('M6 -5L95 -97L52 -67L98 -94L80 -61L125 -90Z', '#463036') +
                  scratch('M10 -8L102 -92M70 -60L108 -63', bone, 3),
                1 - i * 0.15,
                i * 28,
              ),
            ),
          )
        : ice || crystal
          ? joint(
              'dd-wing-r',
              161,
              162,
              repeat(5, (i) => at(172, 162, iceShard, 1.5 + (i % 2) * 0.43, i * 19)),
            )
          : ''
  const chest =
    cut('M71 101L111 73L173 62L218 98L173 161L213 187L174 195L150 221L135 197L77 211L102 169Z', dark, 7) +
    fill('M77 106L106 81L136 106L195 77L166 118L134 126L103 119L139 143L117 155L95 143Z', mid) +
    fill('M84 105L101 94L118 108L98 104L103 119ZM127 116L179 91L148 115L154 108L136 120Z', lit) +
    fill(
      'M81 120L126 130L167 119L137 143L141 134L116 138L139 154L121 176L152 160L151 195L183 177L172 136L139 151L183 113L203 136L189 171L213 187L174 197L156 213L145 181L119 195L105 166Z',
    ) +
    (fire
      ? at(122, 163, flare, 1.1)
      : ice || crystal
        ? at(136, 181, iceShard, 0.75, 12)
        : at(127, 136, oracleBody ? nail : skull, 1.19) +
          scratch('M94 162L124 177L175 152M111 176L126 196L151 171', gold, 3))
  const hand =
    id === 'glabrezu'
      ? cut(
          'M-98 -2L-64 -34L-6 -38L31 -8L28 34L-18 83L-97 62L-27 46L-40 23L-6 17L-81 17L-45 -8Z',
          '#974526',
          7,
        ) +
        fill(
          'M-90 -4L-59 -29L-12 -32L12 -12L-17 -22L-51 -19L-29 -14L-52 8L-26 8L-76 14L-42 -9ZM-78 62L-27 52L-9 34L-12 58L6 46L-18 71Z',
          bone,
        ) +
        hatch(-26, -23, 8, 14, 7)
      : blades
        ? at(0, 0, weapon('sabre'), 0.95, -7) + fist(0, 0)
        : talons(skin)
  const upper =
    cut('M163 114L171 78L204 74L228 100L243 145L218 169L191 126Z', dark, 6) +
    fill('M166 107L174 80L199 77L223 103L190 90L211 132L176 105Z', mid) +
    scratch('M167 98L177 79L202 78L185 86M209 114L215 143', lit, 4) +
    hatch(211, 99, 4, 19, 6)
  const lower =
    cut('M213 130L244 150L206 210L167 195L178 164Z', dark, 6) +
    fill('M174 193L181 165L210 137L192 173L220 155L190 187Z', mid) +
    scratch('M185 165L207 144M192 180L228 151', lit, 3) +
    (ice ? at(203, 164, iceShard, 0.64, 51) : fire ? at(206, 173, flare, 1.31, 21) : '') +
    at(178, 200, hand, king || id === 'cornugon' ? 1.41 : 1.07, blades ? 0 : 22)
  const insignia = spirit
    ? at(176, 107, chain(10), 1, -19) + bones(221, 227, 0.84)
    : king
      ? repeat(3, (i) => at(178 + i * 18, 78, horn, 0.72, 30 + i * 18))
      : id === 'cornugon'
        ? at(201, 93, horn, 1.45, 69) + at(219, 120, horn, 0.79, 110) + at(205, 176, chain(7), 1, -21)
        : id === 'vrock'
          ? cut('M88 91L99 115L155 84L173 126L159 108L126 145L122 125L83 148Z', '#72362b') +
            hatch(121, 112, 6, 16)
          : ''
  const arm = king
    ? armed('inferno', hues.rust, -23)
    : joint(
        'dd-arm-l',
        184,
        98,
        upper + joint('be-elbow', 221, 149, lower),
        bug ? undefined : blades ? 'swing' : spirit || fire || crystal ? 'reach' : 'claw',
      )
  const far = joint(
    'dd-arm-r',
    103,
    102,
    cut('M114 87L73 101L60 148L18 159L47 189L93 158L130 111Z', dark, 6) +
      fill('M33 156L72 138L86 104L87 154L61 172Z', mid) +
      at(44, 176, blades ? at(0, 0, weapon('sabre'), 0.7, 66) + fist(0, 0) : talons(skin), 0.97, 44),
  )
  const swords = blades
    ? repeat(4, (i) =>
        joint(
          'be-sabre',
          154,
          116,
          at(
            154,
            116,
            cut('M-5 -10L86 -25L101 7L0 21Z', dark) + at(88, -9, weapon('sword'), 0.79, 174) + fist(88, -7),
            0.84,
            [-136, -64, -16, 32][i],
          ),
        ),
      )
    : ''
  return (
    wings +
    nether(id, skin) +
    joint(
      'be-body',
      151,
      175,
      swords +
        far +
        chest +
        insignia +
        joint('dd-head', 124, 82, oracleBody ? oracle(id, skin) : demonHead(id, skin)) +
        arm,
    )
  )
}
