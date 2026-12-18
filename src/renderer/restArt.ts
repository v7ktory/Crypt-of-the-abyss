// Fixed layouts keep visual detail independent of the run's random stream.
function repeat(count: number, draw: (i: number) => string) {
  return Array.from({ length: count }, (_, i) => draw(i)).join('')
}

export const springDefs = `
<linearGradient id="spring-bronze" x2="1" y2=".2">
 <stop stop-color="#805234"/><stop offset=".35" stop-color="#ffe194"/><stop offset=".59" stop-color="#ae6734"/><stop offset=".9" stop-color="#ffd686"/><stop offset="1" stop-color="#804324"/>
</linearGradient>
<linearGradient id="spring-stone" x2=".22" y2="1">
 <stop stop-color="#76a5b0"/><stop offset=".23" stop-color="#426079"/><stop offset="1" stop-color="#18172d"/>
</linearGradient>
<radialGradient id="spring-glow">
 <stop stop-color="#ddffff"/><stop offset=".17" stop-color="#5bfffa" stop-opacity=".85"/><stop offset=".5" stop-color="#00b6f3" stop-opacity=".36"/><stop offset="1" stop-color="#1572ee" stop-opacity="0"/>
</radialGradient>`

// The same carving is used in the room, the close-up and the drained prop.
export const springArt = `<g class="spring" stroke="#101329" stroke-linejoin="round" stroke-width="1.6">
<path fill="url(#spring-stone)" d="M29 109H71L74 121 86 127V132Q50 139 14 132V127L26 121Z"/>
<path fill="none" stroke="#bf955f" d="M17 127Q50 133 83 127M26 121Q50 126 74 121"/>
<path fill="url(#spring-stone)" d="M6 91Q50 76 94 91L90 101 83 104 76 115Q50 126 24 115L17 104 10 101Z"/>
<ellipse cx="50" cy="92" rx="43" ry="10" fill="#12172c" stroke="url(#spring-bronze)" stroke-width="3"/>
<g class="water" stroke="none">
 <ellipse cx="50" cy="93" rx="39" ry="7" fill="#1e95c0"/>
 <ellipse cx="50" cy="92" rx="34" ry="6" fill="url(#spring-glow)"/>
 <path d="M17 93Q29 98 44 95M64 96L80 94" fill="none" stroke="#adfff7"/>
</g>
<path fill="url(#spring-stone)" d="M29 58 45 63H55L71 58 59 72 56 85 65 93Q50 96 35 93L44 85 41 72Z"/>
<path fill="url(#spring-bronze)" d="M31 59 27 43 43 57 50 49 57 57 73 43 69 59 51 70Z"/>
<path fill="#16314b" d="M33 53 50 63 67 53 50 67Z"/>
<path fill="#6f919c" stroke="none" d="M45 71 50 74 47 86 42 91 45 85Z"/>
<g class="water" fill="none" stroke-linecap="round">
${[-1, 1]
  .map(
    (side) => `<g transform="translate(50 0) scale(${side} 1)">
 <path d="M5 61Q26 50 27 92" stroke="#1185ba" stroke-width="5"/>
 <path d="M5 60Q26 49 27 92" stroke="#52e6f4" stroke-width="3"/>
 <path class="cascade" d="M5 60Q26 49 27 92" stroke="#edffff" stroke-dasharray="9 5 2 4"/>
 <path d="M20 92L24 89 27 92 32 87 30 92 34 93" fill="#94ffff" stroke="#cfffff"/>
 </g>`,
  )
  .join('')}
<g class="spring-gem" stroke="none">
<circle cx="50" cy="39" r="31" fill="url(#spring-glow)"/>
<path d="M50 17Q45 30 39 36Q32 51 50 56Q68 51 61 36Z" fill="#118ccd" stroke="#a2ffff"/>
<path d="M50 18 49 42 39 39Z" fill="#60fffb" stroke="none"/>
<path d="M50 53 40 41 50 44 60 39Z" fill="#184bb6" stroke="none"/>
<path d="M50 26 52 38 59 40 52 42 50 51 48 42 42 40 48 38Z" fill="white" stroke="none"/>
</g></g>
<path fill="url(#spring-bronze)" d="M9 99Q50 110 91 99L87 104 68 108 50 123 32 108 13 104Z"/>
<path d="M34 105 50 110 66 105 50 119Z" fill="#263951"/>
<path fill="#23334c" stroke="url(#spring-bronze)" d="M50 96 60 106 50 120 40 106Z"/>
<path class="water" fill="#64ffff" stroke="none" d="M50 100 55 106 50 115 45 106Z"/>
</g>`

export const springScene = `
<g transform="translate(240 123)">
 <g class="spring-aura">
 <circle r="175" fill="url(#spring-glow)" opacity=".74"/>
 <g class="runes" stroke="#81f9ff" fill="none">
 <circle r="79" stroke-dasharray="2 5"/><circle r="86"/>
 ${repeat(16, (i) => `<path transform="rotate(${i * 22.5})" d="M0 -${i % 4 ? 96 : 109} 4 -86 0 -75 -4 -86Z" fill="#15688c"/>`)}
 </g></g>
</g>
<g transform="translate(240 244)" fill="none" stroke="#6bffff">
 ${repeat(3, () => '<ellipse class="ripple" rx="192" ry="51" stroke-width="2"/>')}
</g>
<g transform="translate(240 167)"><g class="spring-focus">
<g transform="scale(2.12) translate(-50 -70)">${springArt}</g>
</g></g>
<g transform="translate(240 211)" fill="none" stroke-linecap="round">
${[-1, 1]
  .map(
    (side) => `<g transform="scale(${side} 1)">
${repeat(3, (i) => `<path class="spray" pathLength="100" stroke="${i === 1 ? '#defeff' : '#45eeff'}" stroke-width="${3 - i * 0.8}" d="M54 0Q${116 + i * 25} ${-218 + i * 40} ${128 + i * 30} 44"/>`)}
</g>`,
  )
  .join('')}
${repeat(33, (i) => `<path class="mote" fill="${i % 2 ? '#92faff' : 'white'}" d="M0 -6 1 -1 4 0 1 1 0 6 -1 1 -4 0 -1 -1Z"/>`)}
</g>
<g transform="translate(240 82)"><circle class="blessing" r="92" fill="url(#spring-glow)"/></g>`

const dungeon = `
<defs>
<pattern id="camp-blocks" width="128" height="62" patternUnits="userSpaceOnUse">
 <rect width="128" height="62" fill="#100f18"/>
 <path fill="#343343" d="M2 5 6 1H59L63 6V27L59 30H3ZM65 2H123L127 5V29H67ZM0 32H29L32 36V60H0ZM34 35 38 32H91L96 37V60H36ZM98 32H128V60H100Z"/>
 <path fill="#272635" d="M4 23 37 26 60 17V28H5ZM66 4 120 4 105 13 83 11 67 22ZM36 52 69 57 94 46V59H37Z"/>
 <path fill="none" stroke="#525060" d="M4 12V6L7 3H56M68 4H120M37 45V36L40 34H89M101 35H128"/>
 <path stroke="#181726" fill="none" d="M76 30 82 22 79 16 87 12M39 32 48 41 45 45"/>
</pattern>
<radialGradient id="camp-shade">
 <stop stop-color="#131220" stop-opacity="0"/><stop offset="1" stop-color="#070711" stop-opacity=".96"/>
</radialGradient>
<linearGradient id="camp-depth" x2="0" y2="1">
 <stop stop-color="#050610"/><stop offset=".76" stop-color="#152438"/><stop offset="1" stop-color="#34445a"/>
</linearGradient>
<radialGradient id="firelight">
<stop stop-color="#ffeb7b"/><stop offset=".25" stop-color="#ff9332" stop-opacity=".86"/><stop offset=".68" stop-color="#ef4422" stop-opacity=".31"/><stop offset="1" stop-color="#ff4316" stop-opacity="0"/>
</radialGradient>
<linearGradient id="canvas-fold" x2=".4" y2="1">
<stop stop-color="#f8b450"/><stop offset=".5" stop-color="#b44f26"/><stop offset="1" stop-color="#632539"/>
</linearGradient>
</defs>
<path fill="url(#camp-blocks)" d="M-900 -500H1380V209H-900Z"/>
<g transform="translate(219 123)">
 <path d="M-89 84V0A89 89 0 0 1 89 0V84" fill="#090912" stroke="#10101a" stroke-width="9"/>
 <path d="M-64 84V0A64 64 0 0 1 64 0V84" fill="url(#camp-depth)"/>
 <path d="M-60 84V0A60 60 0 0 1 60 0V84M-43 84V19A43 43 0 0 1 43 19V84" fill="none" stroke="#222131" stroke-width="6"/>
 <path d="M-35 84V27A35 35 0 0 1 35 27V84" fill="#090d19"/>
 ${repeat(
   9,
   (i) => `<g transform="rotate(${(i - 4) * 20})">
 <path fill="${i % 2 ? '#494758' : '#403d50'}" stroke="#181723" stroke-width="2" d="M-16 -96H16L11 -66H-11Z"/>
 <path fill="#646073" d="M-14 -94H14L10 -91H-10L-10 -69Z"/></g>`,
 )}
 <path stroke="#14121e" stroke-width="3" fill="#635867" d="M-18 -103H18L10 -59H-10Z"/>
 <path fill="#282232" d="M0 -98 8 -84 0 -66 -8 -84Z"/>
 <path stroke="#090911" stroke-width="4" d="M-54 -27V84M-36 -52V84M-18 -60V84M0 -62V84M18 -60V84M36 -52V84M54 -27V84M-60 -7H60M-60 54H60"/>
 ${[-1, 1]
   .map(
     (side) => `<g transform="scale(${side} 1)" stroke="#14111d" stroke-width="2">
 <path fill="#383747" d="M67 0H98V84H67Z"/>
 <path fill="#252436" d="M68 0H80V84H68Z"/>
 <path fill="#595365" d="M61 -5H101V6L95 11H65ZM63 73H100V85H61Z"/>
 <path d="M67 30H98M67 52H98"/></g>`,
   )
   .join('')}
</g>
<path fill="#282432" d="M-900 207H1380V800H-900Z"/>
<path stroke="#13111d" stroke-width="2" fill="none" d="M-500 210H980M-500 228H980M-500 256H980M-500 301H980M30 210 -130 301M125 210 45 301M196 210 173 301M260 210 316 301M336 210 482 301M410 210 604 301"/>
<path fill="#494051" d="M23 258H148L99 260 30 259ZM183 302H310L296 305ZM352 258H429L461 284 429 261Z"/>
${[30, 447]
  .map(
    (x) => `<g transform="translate(${x} 0)">
<path fill="#242332" stroke="#100f19" stroke-width="5" d="M-20 -240H20V213H-20Z"/>
<path fill="#403b4b" d="M-16 -240H-6V212H-16Z"/>
<path fill="#494555" stroke="#14131f" stroke-width="3" d="M-28 15H28V29L19 39H-19L-28 29ZM-22 190H22L29 213H-29Z"/>
</g>`,
  )
  .join('')}
<ellipse cx="225" cy="155" rx="612" ry="306" fill="url(#camp-shade)"/>
<path fill="#080810" fill-rule="evenodd" d="M-900 -500H1380V815H-900Z M-387 155a612 306 0 1 0 1224 0a612 306 0 1 0 -1224 0"/>
${[31, 447]
  .map(
    (x) => `<g transform="translate(${x} 81)">
<circle r="87" fill="url(#firelight)" opacity=".49"/>
<path stroke="#110e18" stroke-width="3" fill="#533533" d="M-4 4H4V45H-4ZM-12 -2H12L7 12H-7Z"/>
<g class="wall-flame"><path fill="#f87922" d="M-7 0Q-16 -8 -6 -21L-5 -14Q1 -20 1 -34Q14 -17 9 -3Z"/>
<path fill="#ffef88" d="M-4 0Q-8 -9 1 -21L5 -12 6 -1Z"/></g>
</g>`,
  )
  .join('')}
<ellipse class="firelight" cx="210" cy="238" rx="225" ry="152" fill="url(#firelight)"/>
`

const tent = `<g class="tent" stroke="#21152a" stroke-width="3" stroke-linejoin="round">
<path d="M285 91 184 249M389 113 464 239" stroke="#c99b73" stroke-width="1.8"/>
<path d="M182 254 185 238M458 231 467 247M285 107V74M385 121V95" stroke="#75412e" stroke-width="6"/>
<path d="M282 81 313 85 304 91 316 98 282 93Z" fill="#cb373d" stroke-width="1"/>
<path d="M212 239Q271 152 285 94L387 114Q405 164 454 231L362 249Z" fill="url(#canvas-fold)"/>
<path d="M285 94Q353 117 387 114Q401 170 454 231L362 249Q305 153 285 94Z" fill="#803337"/>
<path d="M302 113 361 226 352 190 389 238 348 137 414 231 384 156 439 227 386 120Z" fill="#4a2336" stroke="none"/>
<path d="M285 94Q342 111 387 114M347 108 412 238M360 241 450 226" fill="none" stroke="#ffc15b" stroke-width="2"/>
<path d="M232 239 285 127 342 246Z" fill="#271425"/>
<path d="M286 104 266 204 218 237 255 185Z" fill="#ffa842"/>
<path d="M286 104 311 204 358 247 326 185Z" fill="#d2692b"/>
<path d="M273 231 280 205 286 157 295 208 310 239Z" fill="#5a2926" stroke="none"/>
<path d="M198 248 218 241 267 205M313 205 360 246 385 256" fill="none" stroke="#ffe29d" stroke-width="2"/>
<path d="M379 258 387 246M201 254 198 239" stroke="#a36944" stroke-width="5"/>
<g class="lantern" transform="translate(284 151)">
<path d="M0 -48V0" stroke-width="2"/>
<circle r="54" cy="9" stroke="none" fill="url(#firelight)"/>
<path d="M-9 5 0 -4 9 5 7 22H-7Z" fill="#ffb02c"/>
<path d="M0 5V18" stroke="#fffad5" stroke-width="6"/>
</g></g>`

export function campScene(hero: string) {
  return (
    dungeon +
    tent +
    `
<ellipse cx="106" cy="256" rx="81" ry="17" fill="url(#ddShadow)"/>
<g class="camp-hero"><svg x="45" y="89" width="122" height="171" overflow="visible">${hero}</svg></g>
<g transform="translate(202 262)">
<ellipse class="firelight" rx="211" ry="55" fill="url(#firelight)"/>
<g class="logs" stroke="#160f1d" stroke-width="3">
<ellipse cy="5" rx="58" ry="14" fill="#27141d"/>
${repeat(12, (i) => `<path transform="translate(${58 * Math.cos(i * 0.524)} ${7 + 15 * Math.sin(i * 0.524)})" fill="${i % 2 ? '#68414a' : '#544052'}" d="M-10 5 -8 -5 1 -8 12 -4 14 5Z"/>`)}
${[-1, 1].map((side) => `<g transform="rotate(${side * 16})"><path d="M-40 -9H40V6H-40Z" fill="#803421"/><ellipse cx="${side * 40}" cy="-1" rx="7" ry="8" fill="#eda354"/><path stroke="#ff7825" stroke-width="2" d="M-31 -5H32"/></g>`).join('')}
</g>
<g class="ignition">
<circle class="firelight" cy="-38" r="123" fill="url(#firelight)" opacity=".78"/>
<path class="flame" fill="#ff4e19" d="M-8 1Q-44 -9 -31 -52Q-27 -34 -19 -35C-40 -69 12 -73 -4 -117Q25 -92 11 -58Q34 -63 29 -75C46 -37 18 -38 35 -40Q41 4 -8 1Z"/>
<path class="flame" fill="#ffac14" d="M-10 2Q-34 -8 -24 -34L-13 -21Q-17 -52 5 -80Q-3 -53 13 -39L26 -55Q27 -25 19 -14Q22 -1 -10 2Z"/>
<path class="flame" fill="#fff58b" d="M-11 0Q-22 -13 -13 -26L-8 -19 0 -51Q2 -32 10 -24L17 -30Q22 4 -11 0Z"/>
${repeat(31, (i) => `<path class="ember" fill="${i % 2 ? '#ffe872' : '#ff7935'}" d="M0 -4 1.5 0 0 4 -1.5 0Z"/>`)}
</g>
</g>`
  )
}
