// Координаты общей сцены спрайтов 100 × 140. У земли оставляем место
// для тени, над лицом — для подписей броска и карточки противника.
function repeat(count: number, draw: (i: number) => string) {
  return Array.from({ length: count }, (_, i) => draw(i)).join('')
}

const spark = '<path d="M0 -5 1 -1 4 0 1 1 0 5 -1 1 -4 0 -1 -1Z" fill="#fffadc"/>'
function stars(color: string) {
  return repeat(
    6,
    (i) =>
      `<g transform="translate(${[8, 14, 92, 81, 27, 73][i]} ${[64, 32, 55, 26, 10, 7][i]}) scale(${i % 2 ? 0.62 : 1})"><g class="cond-glint" style="animation-delay:-${i * 0.37}s"><circle r="3.7" fill="${color}" opacity=".45"/>${spark}</g></g>`,
  )
}

const poison = `<path d="M-3 110C28 147 67 83 105 108C72 92 32 148 -3 110" fill="#9ad531" opacity=".46"/>
  <path d="M4 104Q17 120 62 103Q21 124 4 104" fill="#d2ff65"/>
  ${repeat(
    10,
    (
      i,
    ) => `<g transform="translate(${[5, 15, 28, 69, 82, 91, 97, 8, 83, 22][i]} ${[103, 118, 124, 113, 107, 121, 96, 81, 90, 93][i]})">
    <g class="cond-bubble" style="animation-delay:-${i * 0.29}s">
      <circle r="${2 + (i % 3)}" fill="#457116" fill-opacity=".72" stroke="#baf54b" stroke-width=".95"/>
      <circle cx="-.9" cy="-1" r=".84" fill="#f2ffd1"/>
    </g></g>`,
  )}`

function fetter(angle: number) {
  return `<g transform="rotate(${angle} 50 79)" fill="#21182c" stroke="#c6a9fc" stroke-width="1.15">
    ${repeat(13, (i) => `<rect x="${i * 8 - 3}" y="${i % 2 ? 77.8 : 76.3}" width="10" height="${i % 2 ? 2.4 : 5.4}" rx="2"/>`)}</g>`
}

const paralysis = `${fetter(26)}${fetter(-26)}
  <path d="M44 76V72a6 6 0 0 1 12 0V76" fill="none" stroke="#fbe8ff" stroke-width="2.4"/>
  <path d="M41 74H59V85L50 91 41 85Z" fill="#392358" stroke="#e1caff" stroke-width="1.5"/>
  <path class="cond-glint" d="M50 76 53 80 51 82 52 86H48L49 82 47 80Z" fill="#fff4ff"/>`

const charm = `<g fill="#fa65ba">
  <path d="M4 33Q12 46 37 41Q6 48 4 33M56 3Q84 7 87 24Q77 8 56 3"/>
  ${repeat(
    3,
    (i) => `<g transform="translate(${[4, 14, 91][i]} ${[24, 38, 33][i]}) scale(${[0.84, 0.49, 0.64][i]})">
    <path class="cond-heart" style="animation-delay:-${i * 0.56}s" d="M0 -4C-8 -15 -15 -3 0 9C15 -3 8 -15 0 -4Z" stroke="#ffe0ec"/></g>`,
  )}</g>`

const curse = `<g class="cond-pulse" fill="#e52a49" stroke="#ff7955" stroke-width=".68">
  <path d="M8 42Q-3 71 15 84L6 71 11 73 4 60ZM92 42Q103 71 85 84L94 71 89 73 96 60Z"/>
  <g transform="translate(7 42)">
    <circle r="10.5" fill="#320a18" stroke-width="1.4"/>
    <path d="M-9 -13 -3 -5H3L9 -13 6 -2 1 3V10L0 15 -1 10V3L-6 -2Z"/>
    <path d="M-4 -3 0 -1 4 -3 0 1Z" fill="#fff8d9"/>
  </g></g>`

const blood = `<g class="cond-pulse" fill="#ed3641">
  <ellipse cx="50" cy="130" rx="49" ry="7" stroke="#ef3e33" stroke-width="1.2" fill-opacity=".09"/>
  <path d="M0 126Q-4 109 10 101L6 117 15 111 9 127ZM100 126Q104 109 90 101L94 117 85 111 91 127Z"/>
  <path d="M38 131 47 133 50 126 53 133 62 131 50 141Z" stroke="#ff9867"/></g>`

function ward(tone: string) {
  return `<g class="cond-pulse" fill="${tone}">
    <path d="M21 12Q8 23 -4 23L-1 75Q2 110 35 128Q0 98 7 28ZM79 12Q92 23 104 23L101 75Q98 110 65 128Q100 98 93 28Z" opacity=".32"/>
    <path d="M23 13Q7 25 -3 24L0 74Q4 113 40 130M77 13Q93 25 103 24L100 74Q96 113 60 130" fill="none" stroke="${tone}" stroke-width="1.55"/>
    ${[0, 100].map((x) => `<g transform="translate(${x} 60)"><path d="M0 -17 5 0 0 17 -5 0Z" stroke="#faf9e3"/>${spark}</g>`).join('')}
    </g>`
}

const faith =
  ward('#ffcc50') + '<path d="M50 118 52 128 58 130 52 132 50 139 48 132 42 130 48 128Z" fill="#ffefb0"/>'
const shield = ward('#7beaff')
const blessing =
  stars('#ffbf32') + '<path class="cond-pulse" d="M25 14Q50 -6 75 14Q50 0 25 14" fill="#ffe395"/>'

function flame(i: number) {
  return `<g transform="translate(${[5, 93, 15, 84, 25, 76][i]} ${[94, 85, 112, 109, 122, 125][i]}) scale(${i % 2 ? -1 : 1} 1)">
    <g class="cond-flame" style="animation-delay:-${i * 0.13}s">
    <path d="M0 0Q-11 -7 -7 -21L-4 -16Q-6 -26 2 -35Q-2 -25 6 -16Q10 -8 0 0" fill="#fd4613"/>
    <path d="M0 -2Q-8 -9 -1 -23Q0 -17 4 -12L5 -15Q7 -8 0 -2" fill="#ffb628"/>
    <path d="M0 -3Q-3 -8 0 -13L2 -7Z" fill="#fff7bf"/></g></g>`
}
const fireShield =
  `<path d="M7 64 Q4 120 49 130 Q91 122 95 59" fill="none" stroke="#ff9c2a" stroke-width="1.2"/>` +
  repeat(6, flame)

export const embers = repeat(
  8,
  (i) =>
    `<g transform="translate(${13 + ((i * 29) % 80)} ${71 + ((i * 11) % 53)}) scale(${0.55 + (i % 4) * 0.26})"><path d="M-1 0Q-9 -8 -4 -18L-2 -12 1 -35Q2 -22 6 -15L8 -21Q11 -7 -1 0" fill="#fa501d"/><path d="M0 -3Q-4 -8 0 -22L4 -9Z" fill="#ffdc64"/><path d="M-6 -31 -4 -39 -3 -32Z" fill="#fff1a7"/></g>`,
)

export const marks = { poison, paralysis, charm, curse, blood, shield, faith, fireShield, blessing }
export type Condition = keyof typeof marks
