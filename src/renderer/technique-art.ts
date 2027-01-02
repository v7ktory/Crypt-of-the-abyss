// SVG-рельефы заданы в координатах фигуры 200×280 с центром в груди.
// Разметка статическая, данные персонажа и текст журнала сюда не попадают.
function repeat(count: number, draw: (i: number) => string) {
  return Array.from({ length: count }, (_, i) => draw(i)).join('')
}

const glint = '<path fill="#fff9ce" d="M0 -12L2 -2L8 0L2 2L0 12L-2 2L-8 0L-2 -2Z"/>'
const shards = repeat(
  9,
  (i) =>
    `<g transform="translate(${((i * 53) % 176) - 88} ${((i * 71) % 115) - 45}) scale(${0.45 + (i % 3) * 0.29})">${glint}</g>`,
)
const ring =
  '<circle r="91" fill="none" stroke="currentColor" stroke-width="2"/><circle r="86" fill="none" stroke="#fff4c9" stroke-dasharray="1 9" stroke-width="3"/>'
const rays = repeat(
  12,
  (i) => `<path transform="rotate(${i * 30})" d="M-5 -90L0 -${i % 3 ? 103 : 128}L5 -90L0 -78Z"/>`,
)
const runes = repeat(
  8,
  (i) =>
    `<g transform="rotate(${i * 45}) translate(0 -91)"><path d="M0 -13L7 0L0 13L-7 0Z" fill="#152031" stroke="currentColor" stroke-width="2"/>${glint}</g>`,
)
const seal =
  ring +
  runes +
  '<path d="M0 -86L86 0L0 86L-86 0ZM-61 -61H61V61H-61Z" stroke="currentColor" fill="none" opacity=".8"/>'
const plume =
  '<path fill="#f45318" d="M0 0Q-26 -21 -16 -54L-10 -38Q-18 -81 3 -120Q-1 -85 14 -62L21 -83Q31 -48 14 -24L19 -29Q16 -9 0 0"/><path d="M0 -7Q-12 -25 -7 -50L-3 -37L1 -93L10 -38L13 -48Q16 -25 0 -7"/><path fill="#fffbd7" d="M0 -12L-3 -32L2 -67L6 -34Z"/>'
const shield =
  '<path d="M0 -108Q44 -81 85 -81L80 1Q75 75 0 119Q-75 75 -80 1L-85 -81Q-44 -81 0 -108Z" stroke="currentColor" fill="none" stroke-width="4"/><path d="M-72 -70Q-32 -73 0 -94Q32 -73 72 -70L66 8Q62 65 0 104Q-62 65 -66 8Z" fill="currentColor" fill-opacity=".09" stroke="#fffce1" stroke-width="1.5"/>'
const stream = repeat(
  3,
  (i) => `<path transform="translate(0 ${i * 29})" d="M-116 -24Q-118 38 93 -27Q-49 30 -110 -3Z"/>`,
)
const feathers = repeat(
  5,
  (i) =>
    `<g transform="translate(${i * 45 - 90} ${(i % 2) * 37 - 12}) rotate(${i * 22 - 50})"><path d="M0 32Q4 14 -10 1L-6 2Q-16 -9 -4 -28L4 -39Q19 -18 8 -6L14 -9Q8 9 2 15Z"/><path fill="#fff9eb" d="M0 26L2 -27L4 -13Z"/></g>`,
)
const notes = repeat(
  5,
  (i) =>
    `<g transform="translate(${i * 48 - 94} ${[2, -46, -22, 24, -15][i]}) rotate(${i % 2 ? -13 : 12})"><path d="M0 4V-25Q5 -15 15 -14L13 -6L4 -13V3Z"/><ellipse cx="-5" cy="5" rx="9" ry="6" transform="rotate(-18)"/></g>`,
)
const chain = repeat(
  14,
  (i) =>
    `<rect x="${i * 18 - 127}" y="${i % 2 ? -4 : -7}" width="23" height="${i % 2 ? 8 : 14}" rx="6" fill="#251532" stroke="currentColor" stroke-width="3"/>`,
)
const cross = '<path fill="#fffcee" d="M0 -58L9 -11L46 0L9 10L0 61L-9 10L-46 0L-9 -11Z"/>'
const crystal =
  '<path d="M0 -33L19 0L0 33L-19 0Z" fill="#302150" stroke="currentColor" stroke-width="3"/><path d="M0 -26L12 0L0 22L-7 0Z"/>' +
  glint
const crescent =
  '<path d="M-111 16Q-41 -148 113 -53Q-20 -114 -111 16M-101 52Q-58 110 75 83Q-69 133 -101 52"/>'
const smoke =
  '<path fill-opacity=".29" d="M-131 57Q-45 82 -70 15C-121 -49 -2 -32 -37 -105C-6 -86 9 -67 -25 -34Q-58 -6 -11 9C-24 -35 91 -48 60 -86Q109 -57 61 -19C10 22 107 -3 111 52Q92 37 63 50Q28 85 -7 66Q-53 96 -131 57Z"/>' +
  '<path fill-opacity=".5" d="M-113 76C-42 28 51 84 80 20Q51 49 -6 33Q-87 14 -113 76M-90 17Q-145 -29 -55 -71C-105 -27 -59 -25 -90 17M6 17C15 -29 94 -31 103 -76Q120 -34 64 -21Q27 -10 6 17"/>' +
  repeat(
    11,
    (i) =>
      `<path opacity=".74" transform="translate(${((i * 67) % 235) - 116} ${((i * 31) % 142) - 80}) rotate(${i * 35})" d="M0 -9L3 1L0 6L-2 0Z"/>`,
  )
const fireWall = repeat(
  5,
  (i) =>
    `<g transform="translate(${(i - 2) * 42} ${91 - Math.abs(2 - i) * 20}) scale(${i === 2 ? 0.62 : 0.87})">${plume}</g>`,
)
const bolt = '<path stroke="#fffbe0" stroke-width="2" d="M51 -108L-67 13L-10 5L-55 103L69 -29L13 -17Z"/>'
const heal = repeat(
  5,
  (i) =>
    `<path transform="translate(${i * 39 - 77} ${i % 2 ? -39 : 24})" d="M-4 -14H4V-4H14V4H4V14H-4V4H-14V-4H-4Z"/>`,
)

export const art = {
  shards,
  ring,
  rays,
  seal,
  plume,
  shield,
  stream,
  feathers,
  notes,
  chain,
  cross,
  crystal,
  crescent,
  smoke,
  fireWall,
  bolt,
  heal,
}
