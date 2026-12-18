import {
  at,
  black,
  blood,
  bone,
  bones,
  chain,
  cut,
  eye,
  fill,
  gold,
  hatch,
  horn,
  hues,
  joint,
  nail,
  repeat,
  scratch,
  shade,
  skull,
  teeth,
  type Pigment,
} from './ink'
import { armed, fist } from './arms'
import { talons, wing } from './beasts'
const skins = {
  zombie: hues.corpse,
  mummy: hues.linen,
  ghoul: hues.rot,
  ghast: hues.sinew,
  troll: hues.moss,
  ogre: hues.ox,
  hezrou: hues.rot,
  nalfeshnee: hues.ox,
}
type Monster = keyof typeof skins
const bandages = repeat(5, (i) =>
  at(
    0,
    i * 16,
    cut('M-16 -7L20 -11L17 4L-13 12Z', '#aa855f', 3) +
      fill('M-14 -6L16 -9L-8 -3L-10 5L-14 8Z', bone) +
      hatch(7, -7, 3, 9, -4),
    1 - i * 0.03,
    ((i % 3) - 1) * 21,
  ),
)
function face(id: Monster, [lit, mid, dark]: Pigment) {
  const boar = id === 'nalfeshnee',
    frog = id === 'hezrou',
    troll = id === 'troll',
    ogre = id === 'ogre',
    ghast = id === 'ghast'
  if (id === 'mummy')
    return at(
      103,
      81,
      skull +
        eye(6, -1, 0.58, '#6dfeee') +
        cut('M-17 -5L-20 -17L7 -25L19 -15L22 -8L6 -11Z', '#bca17c', 3) +
        scratch('M-16 -10L13 -18M-14 -8L9 -14M-12 9L11 14M-14 14L9 18', bone, 3),
      2.08,
      -7,
    )
  if (id === 'zombie')
    return (
      cut(
        'M61 65L74 43L97 39L109 45L119 39L139 64L124 87L130 99L94 111L88 128L67 117L70 99L60 99L67 84Z',
        mid,
        7,
      ) +
      fill('M66 70L77 46L95 45L83 53L121 60L89 64L88 77L73 85L84 86L80 96L66 95L71 88Z', lit) +
      fill(
        'M83 64L96 63L107 72L94 82L78 78ZM106 96L130 65L109 83L115 86L124 77L118 100L87 113L85 122L68 106Z',
      ) +
      eye(91, 74, 0.86, '#fffba7') +
      teeth(71, 103, 4, 0.83, 8) +
      cut('M92 46L108 38L132 44L141 61L119 54L109 61Z', '#913328', 4) +
      hatch(118, 47, 4, 10, 8) +
      scratch('M79 49L72 66M106 58L114 68M96 105L97 123', blood, 3)
    )
  const ears = boar
    ? at(129, 72, horn, 1.27, 43) + at(75, 70, horn, 0.88, -38)
    : frog
      ? at(75, 65, eye(0, 0, 1.3, '#ecdb4c'), 1.4) + at(124, 67, eye(0, 0, 1.3, '#ecdb4c'), 1.4)
      : troll || ghast
        ? cut('M115 69L178 41L139 92Z', dark) + fill('M125 74L161 52L134 76Z', lit)
        : fill('M64 71L75 24L81 35L107 14L95 31L143 17L122 42L163 32L121 74Z')
  return (
    ears +
    fill('M45 87L135 75L126 130L94 149L46 124Z') +
    joint(
      'be-jaw',
      124,
      101,
      cut('M120 88L151 112L128 141L86 153L49 143L30 116L78 127Z', dark, 6) +
        fill('M38 121L71 136L121 117L97 136L124 131L78 146L57 139Z', mid) +
        (boar || troll
          ? cut('M53 134Q16 124 18 74Q34 110 64 115ZM97 132Q76 99 97 70Q95 106 118 114Z', bone, 4)
          : teeth(47, 124, 9, 1, 1, true)) +
        (ghast || id === 'ghoul'
          ? cut('M100 113Q81 136 50 131T21 163L35 155Q27 171 8 189Q43 185 50 151L93 140Z', '#9b2b2d', 4) +
            scratch('M83 129Q25 124 34 149M32 177L42 157', '#e17854', 3)
          : ''),
    ) +
    cut('M48 75L71 45L109 37L138 53L153 91L127 87L112 104L81 110L35 98Z', mid, 7) +
    fill('M39 94L65 67L71 53L111 41L126 52L80 57L104 64L73 73L79 83Z', lit) +
    fill('M66 74L89 65L139 58L120 72L137 72L104 95L79 96L100 81ZM45 89L56 79L61 94L92 98L80 108L30 99Z') +
    (frog
      ? eye(65, 63, 1.14, '#e7eb39') +
        eye(114, 59, 1.16, '#e7eb39') +
        fill('M28 103L63 94L124 94L145 83L121 104L62 110Z', lit)
      : ogre
        ? at(88, 69, cut('M-24 -6L-1 -9L22 -18L14 12L-11 13Z', shade, 3) + eye(1, -2, 1.37, '#ffb03d'))
        : eye(92, 75, 1.16, '#ff4416', -18)) +
    (boar
      ? cut('M22 84L51 74L78 81L64 105L30 107Z', '#9e5e4d') +
        fill('M31 91L43 84L37 100ZM50 86L66 83L53 100Z') +
        at(41, 106, nail)
      : troll
        ? cut('M65 70L18 103L47 109L78 83Z', mid, 4) + fill('M20 102L61 76L47 96Z', lit)
        : teeth(42, 102, 8, 0.99, 3)) +
    hatch(113, 81, 6, 9, -7) +
    hatch(84, 46, 5, 10, 4)
  )
}
function bulkLegs([lit, mid, dark]: Pigment, hoof: boolean, mummy: boolean) {
  const leg =
    cut('M9 -8L52 7L42 42L34 71L42 94L4 100L-4 74L1 55L-21 25Z', dark, 7) +
    fill('M-16 25L12 3L34 17L11 49L21 49L7 66L19 83L7 86L3 59L8 46Z', mid) +
    fill('M-14 26L0 14L25 22L2 24L-1 35Z', lit) +
    hatch(10, 26, 6, 14, -4) +
    (mummy ? at(12, 21, bandages, 0.95) : '') +
    cut('M2 85L31 81L48 109L-31 114L-22 98Z', hoof ? shade : dark, 6) +
    fill('M-26 109L-18 98L6 92L3 102L15 91L39 101L10 104L3 100L-4 109Z', mid) +
    (hoof ? fill('M0 94L-10 115L2 116ZM27 90L19 111L33 118Z') : teeth(-25, 106, 4, 1.1, -3))
  return (
    joint('be-lead', 106, 178, at(93, 169, leg, 1, 6)) +
    joint('be-stride', 190, 182, at(190, 176, leg, 1, -9))
  )
}
export function horde(id: Monster) {
  const skin = skins[id],
    [lit, mid, dark] = skin
  const boar = id === 'nalfeshnee',
    frog = id === 'hezrou',
    ogre = id === 'ogre',
    heavy = boar || frog || ogre,
    troll = id === 'troll',
    mummy = id === 'mummy',
    zombie = id === 'zombie'
  const arm = joint(
    'dd-arm-l',
    184,
    98,
    cut('M153 109L165 75L200 61L227 77L242 111L229 105L242 156L210 173L183 143L185 114Z', dark, 7) +
      fill(
        'M157 109L171 78L199 64L225 87L196 79L211 94L219 137L200 123L206 137L191 114L203 99L179 111L195 88Z',
        mid,
      ) +
      fill('M160 102L172 78L195 68L208 70L183 79L191 79L170 88Z', lit) +
      hatch(214, 92, 5, 24, -4) +
      (mummy ? at(190, 86, bandages, 1.1, -18) : '') +
      joint(
        'be-elbow',
        215,
        145,
        cut('M211 130L246 142L232 179L237 174L198 214L166 193L191 153Z', dark, 6) +
          fill('M175 185L195 151L211 134L236 143L213 146L217 151L182 189L209 175L188 197Z', mid) +
          scratch('M185 170L198 149L210 137M200 160L222 146', lit, 3) +
          hatch(214, 159, 5, 20, -7) +
          (mummy ? at(219, 150, bandages, 0.97, 37) : troll ? at(206, 161, horn, 0.6, 77) : '') +
          at(178, 202, mummy || zombie ? fist(0, 0, skin, 1.55) : talons(skin), heavy ? 1.32 : 1.16, 25),
      ),
    mummy || zombie ? 'swing' : 'claw',
  )
  const far = joint(
    'dd-arm-r',
    121,
    101,
    cut('M131 85L84 119L68 166L22 190L52 213L98 184L132 148Z', dark, 6) +
      fill('M41 188L79 164L95 129L86 178Z', mid) +
      (mummy ? at(79, 152, bandages, 0.8, 53) : '') +
      at(42, 197, talons(skin), 0.97, 31),
  )
  const torso =
    cut('M72 135L117 56L162 34L217 58L219 109L188 160L205 192L146 205L89 188Z', dark, 8) +
    fill('M88 127L129 55L164 38L201 59L170 57L188 66L148 87L127 119L107 145Z', mid) +
    fill('M126 63L163 39L194 54L159 48L164 54Z', lit) +
    hatch(153, 54, 8, 19, -7) +
    (heavy
      ? cut('M111 106L164 88L206 121L212 181L168 227L100 217L67 179L73 138Z', mid, 7) +
        fill('M77 179L129 194L119 187L174 181L165 174L199 147L189 193L163 214L114 214Z', dark) +
        fill('M74 161L86 140L115 144L80 153L84 173ZM110 172L146 156L137 168Z', lit) +
        scratch('M101 172L112 185L138 179M156 167L149 185M167 163L158 182', black, 3) +
        (frog
          ? repeat(6, (i) => at(152 + i * 6, 56 + (i % 2) * 13, nail, 0.64 + (i % 2) * 0.22))
          : cut('M66 176L120 192L199 176L195 193L116 211L71 195Z', '#42262a') + bones(107, 195, 0.88))
      : mummy
        ? repeat(6, (i) =>
            at(
              127,
              114 + i * 14,
              cut('M-47 -5L56 -8L50 9L-37 13Z', '#97704b', 4) +
                fill('M-43 -3L42 -5L-32 6Z', bone) +
                hatch(7, -4, 7, 9),
              1,
              ((i % 3) - 1) * 11,
            ),
          )
        : fill('M92 126L128 87L171 116L158 181L117 181Z') +
          repeat(5, (i) =>
            at(122, 111 + i * 13, cut('M-30 6L0 10L47 -8L32 10L0 18Z', bone, 4), 0.94 - i * 0.05),
          ) +
          cut('M91 170L129 183L186 164L213 213L165 202L182 224L125 209L101 236L105 207L71 215Z', '#50272b') +
          (zombie ? at(116, 172, skull, 0.89) : scratch('M102 179L122 186L177 176', gold, 4)))
  const head = joint('dd-head', 125, 89, face(id, skin), troll || boar || frog ? 'bite' : undefined)
  const accoutrement =
    id === 'ghast'
      ? joint(
          'be-cloak',
          138,
          68,
          cut('M152 50L230 19L188 63L265 52L192 104L132 122Z', '#732427') +
            scratch('M155 59L215 29M162 92L246 58', lit, 3) +
            at(235, 75, chain(9), 1, -12) +
            bones(260, 189, 0.88),
        )
      : id === 'zombie'
        ? cut('M64 126L83 91L148 120L177 96L150 150L133 131L118 180L94 160L69 192L83 146Z', '#474345', 5) +
          fill('M72 127L87 99L141 119L106 120L99 147L85 127L86 167Z', '#817573') +
          hatch(104, 127, 4, 23) +
          at(103, 121, nail, 0.89)
        : id === 'ogre'
          ? at(156, 73, chain(9), 1.25, 22) + at(118, 179, skull, 0.89)
          : frog
            ? repeat(4, (i) =>
                at(
                  146 + i * 16,
                  50 + Math.abs(2 - i) * 6,
                  cut('M-16 0L-9 -17L7 -19L15 -7L9 8Z', dark, 4) + eye(0, -6, 0.62, '#ffc01b'),
                  1,
                  i * 9,
                ),
              )
            : id === 'mummy'
              ? cut('M61 48L95 20L147 31L183 98L148 131L116 101L143 83L123 51Z', '#67452c') +
                scratch('M65 47L95 24L144 34L179 94M129 43L160 108M147 57L161 93', gold, 4) +
                at(114, 36, nail, 1.38)
              : ''
  const limbs = ogre ? armed('club', skin, -14) : arm
  return (
    (boar ? at(80, -7, wing(hues.wine), 0.75) : '') +
    bulkLegs(skin, boar, mummy) +
    joint(
      'be-body',
      151,
      184,
      (zombie || mummy ? at(131, 101, at(-131, -101, far), 0.81, 38) : far) +
        torso +
        (troll
          ? repeat(5, (i) => at(127 + i * 21, 60 + Math.abs(2 - i) * 6, horn, 0.87, i * 24 - 8))
          : mummy
            ? joint(
                'be-cloak',
                169,
                85,
                cut('M131 65L251 107L270 176L298 187L253 194L234 125L175 114Z', '#977d5c') +
                  scratch('M176 84L240 114L246 128', bone, 4),
              )
            : '') +
        accoutrement +
        at(troll ? -12 : 0, heavy ? 4 : -6, head, heavy ? 1.03 : 0.95, zombie ? -14 : -3) +
        limbs,
    )
  )
}
