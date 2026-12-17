import { at, bone, cut, eye, fill, flare, gold, hatch, hues, joint, repeat, scratch, teeth } from './ink'
import { coils } from './abyss'

export function anaconda() {
  const [lit, mid, dark] = hues.moss
  const neck =
    cut('M87 71Q170 6 241 88Q280 133 212 198L241 217L142 220Q107 194 160 147Q210 104 121 132Z', dark, 8) +
    fill(
      'M107 67Q182 2 241 98L201 74L219 105Q186 75 123 126ZM223 135Q219 168 183 206L200 197L228 215L157 210L138 185Z',
      mid,
    ) +
    repeat(7, (i) =>
      at(
        160 + 30 * Math.sin(i * 0.65),
        87 + i * 17,
        cut('M-29 -6L11 -11L24 -3L11 9L-26 13Z', '#928358', 4) +
          fill('M-26 -5L8 -8L-11 0L-17 8L-26 10Z', lit),
        1,
        24 - i * 8,
      ),
    ) +
    hatch(194, 74, 7, 23, 11) +
    scratch('M118 59Q174 19 225 68', bone, 4)
  const head =
    fill('M34 102L156 79L158 132L65 151Z') +
    joint(
      'be-jaw',
      141,
      104,
      cut('M118 91L157 104L126 150L65 171L38 151Z', mid, 7) +
        fill('M42 150L116 110L128 125L90 147L113 140L63 163Z', lit) +
        teeth(49, 147, 8, 1.19, -24, true) +
        cut('M117 117Q59 156 33 177L5 178L24 173L19 161L36 168Z', '#a13a2a', 3),
    ) +
    cut('M14 91L64 58L124 48L164 67L172 94L128 114L89 102L57 118L26 112Z', mid, 7) +
    fill('M21 91L65 62L127 51L144 62L102 61L116 65L56 83L69 86L41 95L47 109L28 107Z', lit) +
    fill('M25 92L40 86L32 100ZM59 81L131 59L112 84L157 74L116 101L92 91L69 100L87 86Z') +
    hatch(129, 72, 5, 21, -4) +
    eye(92, 78, 1.37, '#ffb314') +
    teeth(62, 107, 6, 0.94, -6) +
    cut('M32 110L50 114L43 151ZM69 107L82 104L72 129Z', bone, 4)
  return coils(hues.moss) + joint('be-body', 187, 201, neck + joint('dd-head', 125, 89, head, 'bite'))
}

export function ashworm() {
  const segment =
    cut('M-56 -28L50 -21L78 -1L52 7L52 48L-20 41L-62 17Z', '#743626', 7) +
    fill('M-54 -24L38 -18L62 -3L26 -8L11 0L-19 -6L-32 6L-38 -9Z', '#cf713c') +
    fill('M-56 4L-21 2L22 11L43 -3L33 17L46 13L38 35L-25 29Z') +
    at(2, 34, flare, 0.59, 48) +
    hatch(-26, -13, 7, 18, -7)
  const jaws = repeat(8, (i) =>
    at(
      0,
      0,
      cut('M-33 -34L-28 -73L-10 -98L9 -76L29 -78L19 -39L4 -28Z', '#9a3725', 5) +
        fill('M-28 -37L-20 -68L-11 -92L0 -64L-18 -61L-12 -52L16 -69L9 -46Z', gold) +
        cut('M-25 -50L-4 -64L9 -56L-7 -16L-12 -32Z', bone, 4) +
        hatch(-12, -54, 4, 13, 3),
      1,
      45 * i,
    ),
  )
  return (
    fill('M93 287L126 266L174 268L221 219L227 255L298 281Z') +
    at(215, 237, segment, 1.07, -23) +
    joint(
      'be-body',
      194,
      219,
      at(185, 202, segment, 1, -17) +
        at(168, 158, segment, 1, -29) +
        at(149, 120, segment, 0.95, -10) +
        joint(
          'dd-head',
          129,
          102,
          at(
            112,
            98,
            cut('M-74 0L-49 -74L57 -58L78 3L47 71L-42 63Z', '#130b11') +
              repeat(10, (i) => at(0, 0, fill('M-23 -37L-7 -11L3 -40Z', '#b74320'), 1, i * 36)) +
              joint('be-maw', 0, 0, jaws),
            1.03,
          ),
          'bite',
        ),
    )
  )
}
