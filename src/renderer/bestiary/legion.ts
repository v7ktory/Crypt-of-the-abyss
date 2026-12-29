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
import { aim, armed, fist, type Weapon } from './arms'

const uniforms = {
  bandit: [hues.ox, hues.wine, 'sabre', -14],
  eric_pinsow: [hues.night, hues.linen, 'rapier', -24],
  skeleton: [hues.plate, hues.void, 'knife', -22],
  goblin: [hues.rust, hues.moss, 'sabre', -22],
  orc: [hues.rust, hues.moss, 'axe', -19],
  hobgoblin: [hues.plate, hues.wine, 'sword', -22],
  firegiant: [hues.rust, hues.wine, 'brand', -13],
  deathknight: [hues.night, hues.brine, 'grave', -26],
  erarkh: [hues.plate, hues.violet, 'censer', -19],
  rustedbaron: [hues.rust, hues.ox, 'cleaver', -28],
} as const satisfies Record<string, [Pigment, Pigment, Weapon, number]>
type Soldier = keyof typeof uniforms
function legs(id: Soldier, [lit, mid, dark]: Pigment) {
  if (id === 'erarkh')
    return (
      cut(
        'M116 154L199 169L216 249L258 282L166 269L154 282L144 259L102 283L108 265L54 278L92 235Z',
        '#3c263a',
        7,
      ) +
      fill(
        'M119 182L87 262L104 247L133 195L114 263L151 231L165 267L171 196L199 259L190 206L229 269L180 257L166 278L144 255L100 280L109 256L71 272Z',
      ) +
      scratch('M138 210L121 262M148 205L146 246M174 212L187 261', gold, 5)
    )
  if (id === 'skeleton')
    return (
      joint(
        'be-lead',
        141,
        178,
        cut(
          'M141 160L154 181L97 222L96 236L86 239L91 267L85 277L47 279L54 269L72 265L67 235L60 221L71 211L78 213Z',
          '#9d8c6e',
          6,
        ) +
          scratch('M79 239L84 261M68 221L80 216L86 221M98 211L123 190M59 272L73 272', paper, 4) +
          hatch(55, 271, 6, 9, -3),
      ) +
      joint(
        'be-stride',
        180,
        177,
        cut(
          'M177 170L207 181L229 214L222 226L240 263L236 282L191 282L197 272L222 266L205 231L196 223L199 216Z',
          '#9d8c6e',
          6,
        ) +
          scratch('M210 219L210 229L228 260', paper, 4) +
          hatch(198, 274, 6, 9, -3),
      )
    )
  return (
    joint(
      'be-lead',
      134,
      174,
      cut('M112 149L160 179L114 232L94 265L99 279L41 281L50 264L70 256L85 218L80 211Z', dark, 7) +
        fill('M112 174L87 215L98 219L77 258L99 238L114 213L102 215L130 192ZM47 271L79 259L76 269Z', mid) +
        scratch('M87 214L104 221M83 223L101 230M49 270L71 262', lit, 3),
    ) +
    joint(
      'be-stride',
      176,
      177,
      cut(
        'M149 181L195 155L226 201L219 217L238 258L243 280L176 284L181 271L205 259L185 229L164 218Z',
        dark,
        7,
      ) +
        fill(
          'M168 194L194 187L216 207L177 212L200 214L218 249L201 233L183 215L174 218ZM183 274L211 261L221 271Z',
          mid,
        ) +
        fill(
          'M172 201L194 192L207 197L183 201L180 209ZM189 221L200 222L211 243ZM187 273L208 263L199 271Z',
          lit,
        ) +
        fill('M216 218L213 230L194 216L219 208L203 211L215 200ZM218 238L235 260L213 255Z') +
        hatch(192, 202, 5) +
        hatch(205, 269, 5, 9, 6),
    )
  )
}
function mantle([lit, mid, dark]: Pigment) {
  return joint(
    'be-cloak',
    169,
    85,
    cut(
      'M107 74L157 43L208 69L235 128L224 119L271 213L253 199L278 257L239 235L245 254L208 237L166 250L140 195L105 223L111 202L59 228L88 167L82 170Z',
      dark,
      6,
    ) +
      fill('M185 70L217 94L251 192L222 151L256 230L227 203L236 239L201 203ZM85 199L103 122L113 155Z', mid) +
      fill(
        'M196 78L229 121L202 98L229 172L218 162L245 213L216 180L225 210L177 152ZM94 179L111 118L109 186Z',
      ) +
      scratch('M217 104L234 151M215 133L233 178M232 208L244 221', lit, 2),
  )
}
function harness([lit, mid, dark]: Pigment, cloth: Pigment, id: Soldier) {
  return (
    cut(
      'M87 93L144 63L195 84L195 116L184 150L206 174L223 203L177 194L157 226L133 198L90 214L109 171L104 148L84 125Z',
      dark,
      7,
    ) +
    fill('M99 100L143 83L181 105L164 124L126 130L110 124L121 134L175 132L163 145L124 147L98 121Z', mid) +
    fill(
      'M95 105L123 98L144 108L156 100L169 107L134 123L113 121L102 115L124 116ZM109 135L126 141L159 134L150 142L121 145Z',
    ) +
    scratch('M92 117L110 131L124 133L156 128M112 144L126 149L161 143', lit, 3) +
    hatch(123, 115, 8) +
    cut('M83 79L126 101L185 77L162 105L134 112L148 118L112 113L98 104L107 115L78 102Z', cloth[1], 5) +
    fill('M82 86L126 104L171 88L129 109L108 103L116 109L92 99Z', cloth[0]) +
    cut('M122 156L168 155L159 220L144 201L137 211L125 180L110 199Z', cloth[1], 4) +
    fill('M149 164L148 193L133 170L138 204L154 200L167 179L176 194L174 168Z') +
    cut('M102 142L124 152L181 145L188 163L122 171L99 159Z', '#4a2b23', 5) +
    (id === 'deathknight' || id === 'firegiant' ? bones(131, 164, 0.83) : at(127, 162, nail, 1.52)) +
    at(150, 158, nail, 0.59)
  )
}
function mask(id: Soldier, [lit, mid, dark]: Pigment) {
  const lord = id === 'deathknight'
  const chapel = id === 'erarkh'
  const lock = id === 'rustedbaron'
  const crown = chapel
    ? cut('M79 71L72 29L92 -18L136 18L150 56Z', '#8a633f') +
      fill('M76 37L92 -12L127 19L141 52L80 62Z', '#362636') +
      fill('M94 41L93 20L82 19L93 14L93 -2L103 13L119 14L105 19L108 39Z', gold) +
      bones(102, 40, 0.64)
    : lord
      ? repeat(5, (i) => at(83 + i * 16, 50 - i * 3, horn, 0.72 + Math.sin(i * 0.72) * 0.32, -38 + i * 28))
      : lock
        ? at(129, 40, horn, 0.62, 47) + at(92, 47, horn, 0.44, -28)
        : cut('M89 46L111 5L155 0L212 22L228 61L200 44L208 72L166 35L133 35L125 59Z', '#691923') +
          fill('M101 35L113 10L160 7L197 23L155 16L175 27L139 17L158 29L125 24L116 38Z', '#cc5136') +
          hatch(145, 13, 6, 13, 9)
  return (
    crown +
    cut('M76 52L96 35L135 29L157 46L153 74L169 98L135 89L112 114L83 101L80 77L68 74Z', dark, 7) +
    fill('M77 57L95 40L132 33L147 43L115 42L113 53L149 47L140 61L119 72L133 82L106 101L83 93L90 74Z', mid) +
    fill('M72 71L104 56L151 54L121 80L121 93L111 109L84 97L82 76Z') +
    fill('M72 65L90 46L120 38L100 47L95 55L124 49L107 55L92 65Z', lit) +
    eye(102, 71, 1.06, lord ? '#64fdff' : '#ff521e', -19) +
    (chapel || lord
      ? at(
          98,
          92,
          teeth(-14, -4, 4, 0.86, -6) + fill('M-16 -5L-9 -15L-3 -9L10 -12L18 -16L13 -7L2 -4L-8 -3Z', bone),
        )
      : cut('M78 80L99 82L134 66L128 89L108 109L82 99Z', mid, 4) +
        fill('M79 81L104 82L130 69L104 87L83 85Z', lit) +
        hatch(85, 86, 8, 15, 2) +
        at(138, 64, nail)) +
    (lock
      ? scratch('M85 57L93 51M114 42L109 59M122 79L110 103M144 46L151 55', '#793423', 5)
      : hatch(129, 39, 4, 10, 7))
  )
}
function rogue(eric: boolean) {
  return (
    (eric
      ? cut('M136 68L182 25L227 19L201 26L220 32L173 42L156 69Z', '#87251f') +
        scratch('M155 51L194 27M186 29L196 18', '#ec6742', 3)
      : '') +
    cut('M75 66L85 44L121 19L162 43L179 91L149 78L125 109L74 96L55 103Z', eric ? '#42393c' : '#661e20', 7) +
    fill(
      'M65 91L80 63L121 29L145 38L123 36L104 53L143 50L162 73L121 60L86 72Z',
      eric ? '#ad824e' : '#c4452a',
    ) +
    fill('M73 87L96 56L128 55L153 73L124 104L83 100Z') +
    fill('M82 83L94 69L128 64L117 83L101 93L80 90Z', '#ba7850') +
    eye(108, 76, 0.88, '#fff6ce') +
    (eric
      ? cut('M42 70L93 56L115 12L155 5L166 45L202 42L160 62L91 67Z', shade, 6) +
        fill('M58 67L96 56L111 36L111 49L155 34L159 45L130 53L179 50L112 62Z', gold) +
        bones(136, 44, 0.68) +
        fill('M86 89L100 90L123 80L116 103L94 123L96 108L85 116Z') +
        scratch('M91 93L110 90M93 99L105 97', bone, 3)
      : cut('M75 80L92 86L131 75L112 103L81 105Z', shade, 4) +
        fill('M76 83L96 86L124 78L101 90L115 89L87 98L99 92L79 91Z', '#906354') +
        scratch('M71 69L116 28L145 38', gold, 3))
  )
}
function savage(id: Soldier, [lit, mid, dark]: Pigment) {
  const big = id === 'firegiant',
    small = id === 'goblin'
  return (
    (big
      ? repeat(5, (i) => at(86 + i * 16, 59, flare, 0.82 + (i % 2) * 0.27, 32))
      : cut('M78 74L36 45L57 83L82 97Z', mid)) +
    cut('M69 62L93 34L134 36L161 67L136 91L121 112L84 121L59 97L72 86L54 84Z', mid, 7) +
    fill('M72 74L86 46L114 39L127 51L95 51L106 58L78 66L61 81L75 79L84 89L76 88L84 97L65 95Z', lit) +
    fill('M65 94L87 90L120 77L110 73L131 59L138 85L112 107L93 114L74 104Z', dark) +
    fill('M66 93L84 95L121 80L96 102L79 103ZM78 79L88 63L111 63L91 76Z') +
    teeth(74, 95, 5, 0.88, -10) +
    eye(100, 67, 1.18, big ? '#ff8b19' : '#ffc01b', -16) +
    cut('M84 105L95 99L93 75L106 95L103 107Z', bone, 3) +
    (big
      ? fill('M59 99L86 113L120 104L148 77L142 130L117 161L118 138L95 167L87 132L77 146Z', '#311723') +
        fill('M74 113L98 120L129 100L109 134L113 123L96 153L94 129L83 132Z', '#c84b23') +
        at(115, 44, cut('M-44 10L-49 -26L-25 0L-19 -37L-4 -9L25 -40L20 -8L51 -26L36 12Z', '#955331') + nail)
      : cut(small ? 'M121 60L199 12L169 67L151 77L123 83L139 65Z' : 'M121 59L170 38L146 72L126 86Z', mid) +
        fill(small ? 'M135 61L188 27L159 60L164 48L149 69L132 76Z' : 'M129 62L158 47L136 72Z', dark) +
        at(139, 76, nail, 0.74) +
        (small
          ? cut('M69 61L92 28L138 18L178 34L126 37L151 45L111 56L121 48Z', '#583921')
          : fill('M72 53L93 20L106 26L113 2L134 16L161 12L155 26L188 23L155 45L126 40L110 33Z') +
            hatch(102, 21, 6, 17, 7, blood))) +
    hatch(113, 64, 3, 11, -5)
  )
}
export function soldier(id: Soldier) {
  const [metal, cloth, w, angle] = uniforms[id]
  const cadaver = id === 'skeleton'
  const small = id === 'goblin'
  const broad = id === 'orc' || id === 'firegiant'
  const head =
    id === 'eric_pinsow' || id === 'bandit'
      ? rogue(id === 'eric_pinsow')
      : cadaver
        ? at(109, 68, skull + eye(6, -1, 0.49) + scratch('M-7 -18L-1 -13L-4 -12L1 -8'), 2.15, -7)
        : small || broad
          ? savage(id, cloth)
          : mask(id, metal)
  const bow = id === 'bandit' ? 'bolt' : id === 'eric_pinsow' ? 'knife' : cadaver || small ? 'bow' : undefined
  const buckler =
    cut('M33 106L65 95L91 117L91 155L62 180L32 168L14 138Z', metal[1], 6) +
    cut('M33 116L60 105L82 121L80 152L59 170L34 157L24 134Z', cloth[2], 4) +
    scratch('M40 107L35 158M60 100L56 168M78 120L70 154', metal[0], 3) +
    at(53, 137, nail, 1.73)
  const offhand =
    id === 'erarkh'
      ? fist(55, 141, metal) + at(54, 152, chain(5), 0.9, 8) + bones(46, 211, 1)
      : id === 'eric_pinsow'
        ? at(
            56,
            139,
            cut('M-5 12L-16 -46L-8 -68L3 -36L8 2Z', bone) + scratch('M-20 -9L21 -13', gold, 6) + fist(0, 0),
            1,
            -7,
          )
        : id === 'orc' || id === 'firegiant'
          ? fist(57, 139, metal, 1.45) + at(42, 158, chain(4), 0.84, 8)
          : small || cadaver
            ? buckler
            : id === 'rustedbaron'
              ? cut('M31 80L55 99L82 72L101 113L91 184L45 227L23 192L19 128Z', metal[2], 7) +
                scratch('M26 124L44 197L63 116L68 177L83 101', gold, 5) +
                bones(52, 151, 1.32)
              : cut('M29 117L65 98L97 119L88 167L53 216L31 167Z', metal[1], 6) +
                cut('M36 121L64 106L88 122L80 164L54 202L37 163Z', cloth[2], 4) +
                fill('M39 123L64 110L53 185L48 161L40 156Z', cloth[1]) +
                fill('M40 143L56 129L67 120L80 133L66 130L55 169L52 137Z', black) +
                at(58, 143, id === 'deathknight' ? skull : nail, 1.43) +
                scratch('M30 126L31 157M34 115L64 99L76 107', metal[0], 3) +
                hatch(68, 147, 4, 16)
  const shield = joint(
    'dd-arm-r',
    109,
    104,
    cut('M109 87L70 117L37 124L51 154L101 149L128 122Z', metal[2]) + offhand,
  )
  const body =
    shield +
    harness(metal, cloth, id) +
    (cadaver
      ? repeat(4, (i) => at(116, 109 + i * 9, cut('M-22 -8L0 -2L38 -9L40 -3L3 5L-18 1Z', bone, 3)))
      : '') +
    (id === 'deathknight'
      ? at(164, 136, chain(6), 0.82, -15)
      : id === 'rustedbaron'
        ? at(192, 102, chain(7), 0.97, -29)
        : '') +
    joint('dd-head', 131, 87, head) +
    armed(w, metal, angle, cadaver ? 0.79 : small ? 0.89 : 1) +
    (bow ? aim(bow) : '')
  return (
    (broad || small || cadaver ? '' : mantle(cloth)) +
    legs(id, metal) +
    joint(
      'be-body',
      150,
      176,
      at(150, 174, at(-150, -174, body), broad ? 1.13 : small ? 0.94 : 1, small ? -9 : broad ? -4 : 0),
    )
  )
}
