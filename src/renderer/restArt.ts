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

function trees(count: number, base: number, color: string) {
  return `<g fill="${color}">${repeat(count, (i) => {
    const h = 35 + ((i * 29 + base) % 71),
      x = i * 31 - 270
    return `<path transform="translate(${x} ${base}) scale(${h / 95})" d="M0 -100 13 -64 8 -67 21 -40 12 -43 30 -9 5 -14 5 12H-5V-15L-28 -8 -13 -44 -19 -40 -6 -68 -12 -65Z"/>`
  })}</g>`
}

const night = `
<defs>
<linearGradient id="bivouac-sky" x2="0" y2="1">
<stop stop-color="#0b102b"/><stop offset=".53" stop-color="#234573"/><stop offset=".85" stop-color="#69829d"/><stop offset="1" stop-color="#e99d73"/>
</linearGradient>
<radialGradient id="firelight">
<stop stop-color="#ffeb7b"/><stop offset=".25" stop-color="#ff9332" stop-opacity=".86"/><stop offset=".68" stop-color="#ef4422" stop-opacity=".31"/><stop offset="1" stop-color="#ff4316" stop-opacity="0"/>
</radialGradient>
<linearGradient id="canvas-fold" x2=".4" y2="1">
<stop stop-color="#f8b450"/><stop offset=".5" stop-color="#b44f26"/><stop offset="1" stop-color="#632539"/>
</linearGradient>
</defs>
<path fill="url(#bivouac-sky)" d="M-500 0H980V215H-500Z"/>
<g fill="#e1eeff">${repeat(154, (i) => `<circle cx="${((i * 109) % 840) - 180}" cy="${((i * i * 31 + 29 * i) % 283) - 142}" r="${i % 4 === 0 ? 1.15 : 0.65}"/>`)}</g>
<g class="moon"><circle cx="134" cy="69" r="81" fill="url(#spring-glow)" opacity=".25"/>
<path fill="#fff5c9" d="M145 39A32 32 0 1 0 165 82A27 27 0 0 1 145 39Z"/>
<path fill="white" d="M165 37 167 47 175 49 167 51 165 61 163 51 155 49 163 47Z"/></g>
<path fill="#38466b" d="M-540 201V92L-167 150 -40 66 66 142 101 121 148 157 245 75 279 119 310 95 360 133 428 67 536 146 647 90 970 156V210Z"/>
<path fill="#788faa" d="M192 120 245 75 269 106 242 90 231 111 228 100ZM382 111 428 67 469 98 424 82 411 106 410 93Z"/>
<path fill="#202c4a" d="M-450 198 0 108 98 154 126 150 223 181 340 142 428 162 538 91 980 192V222H-450Z"/>
${trees(34, 201, '#182342')}${trees(34, 224, '#101629')}
<path fill="#141224" d="M-500 194Q60 192 245 219T970 194V750H-500Z"/>
<path fill="#292032" d="M-15 263 102 221 261 213 436 225 509 273 327 309 84 288Z"/>
<path fill="#171526" d="M72 256 84 250 114 254 163 271 239 274 387 244 411 259 344 275 274 283 139 285Z"/>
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
    night +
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
