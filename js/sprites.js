'use strict';
// ═══ Склеп Бездны — sprites.js ═══
// SVG-силуэты в духе Darkest Dungeon: тёмные фигуры, контровой свет факела,
// светящиеся глаза. Все sprites рисуются в viewBox 0 0 100 140, земля y≈136.
// Общие градиенты/фильтры объявляет UI один раз (Sprites.defs()).

const Sprites = (function () {
  // ──small helper-конструкторы частей ──
  const sh = (rx = 32, cx = 50) =>
    `<ellipse cx="${cx}" cy="136" rx="${rx}" ry="5" fill="url(#ddShadow)"/>`;
  const limb = (d, w = 7, c = '#17110b') =>
    `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  const body = d => `<path d="${d}" fill="url(#ddBody)"/>`;
  const body2 = (d, f = '#1d150d') => `<path d="${d}" fill="${f}"/>`;
  const eye = (x, y, r = 2, c = '#ff4a2a') =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" filter="url(#ddGlow)"/>`;
  const blade = d =>
    `<path d="${d}" fill="#2c2317" stroke="#b08d4a" stroke-width="0.9" stroke-linejoin="round"/>`;
  // v=20261213c: нормальный клинок — сужающееся остриё, гарда, рукоять и навершие.
  // Заменяет тупые parallelogram-клинки (выглядели «нажовкой» в руках у барда и монстров).
  // (hx, hy) — кисть руки, ang — поворот от вертикали (градусы, по часовой), len — длина клинка.
  const swordAt = (hx, hy, ang, len, w = 1.5) =>
    `<g transform="translate(${hx},${hy}) rotate(${ang})">` +
    `<path d="M${-w},0 L${-(w * 0.72)},${-(len - 5)} L0,${-len} L${w * 0.72},${-(len - 5)} L${w},0 Z" fill="#2c2317" stroke="#b08d4a" stroke-width=".9" stroke-linejoin="round"/>` +
    `<path d="M${-(w * 1.6 + 2)},0 L${w * 1.6 + 2},0" stroke="#8a6a30" stroke-width="2.2" stroke-linecap="round"/>` +
    `<rect x="${-(w * 0.8)}" y="0.8" width="${w * 1.6}" height="5.6" rx="1.1" fill="#3a2a14"/>` +
    `<circle cx="0" cy="7.4" r="1.5" fill="#8a6a30"/>` +
    `</g>`;
  const rim = (d, o = 0.5) =>
    `<path d="${d}" fill="none" stroke="#9a6a28" stroke-width="1.1" opacity="${o}" stroke-linecap="round"/>`;
  const claws = (x, y, c = '#c9b48a') =>
    `<path d="M${x},${y} l-3,5 M${x + 3},${y} l0,6 M${x + 6},${y} l3,5" stroke="${c}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
  // ── детали: складки, строчка, заклёпки, пряжки, волосы ──
  const fold = (d, o = 0.5, w = 1) =>
    `<path d="${d}" fill="none" stroke="#000" stroke-width="${w}" opacity="${o}" stroke-linecap="round"/>`;
  const stitch = (d, c = 'rgba(154,106,40,.45)') =>
    `<path d="${d}" fill="none" stroke="${c}" stroke-width=".8" stroke-dasharray="2.4 2.2"/>`;
  const rivet = (x, y, c = '#8a6a30') => `<circle cx="${x}" cy="${y}" r=".9" fill="${c}" opacity=".9"/>`;
  const buckle = (x, y, w = 5.4, h = 4.2, c = '#8a6a30') =>
    `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="1" fill="rgba(10,7,4,.6)" stroke="${c}" stroke-width="1"/>`;
  const hair = (d, w = 2.6, c = '#241a10') =>
    `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  const strand = (d, c = '#0f0a06', w = 1.3) =>
    `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;

  // ═══ ГЕРОИ ═══
  const heroes = {
    fighter: () => sh(34) +
      // ноги и сапоги
      limb('M43,90 L41,114 L39,132', 9) + limb('M57,90 L59,114 L61,132', 9) +
      body2('M34,128 L46,128 L46,136 L33,136 Z') + body2('M54,128 L66,128 L67,136 L54,136 Z') +
      // торс в доспехе + наплечники
      body('M35,54 Q50,46 65,54 L68,76 Q66,94 50,96 Q34,94 32,76 Z') +
      `<circle cx="35" cy="56" r="7.5" fill="#241a10"/><circle cx="65" cy="56" r="7.5" fill="#241a10"/>` +
      // пояс
      `<rect x="36" y="84" width="28" height="5" rx="2" fill="#3a2a14"/>` +
      // шлем с плюмажем
      `<circle cx="50" cy="32" r="10.5" fill="#1d150d"/>` +
      body2('M44,22 Q50,4 58,10 Q54,16 52,24 Z', '#5a2a18') +
      `<rect x="42" y="30" width="16" height="3.4" rx="1.6" fill="#0a0704"/>` +
      eye(46, 31.5, 1.1, '#ffb066') + eye(54, 31.5, 1.1, '#ffb066') +
      // правая рука — меч вверх
      '<g class="dd-arm-r" style="transform-origin:63px 60px;animation-duration:15.6s;animation-delay:-3.6s">' +
      limb('M63,60 L74,50 L77,40', 6) +
      blade('M74,40 L80,40 L82,14 L77,4 L72,14 Z') +
      '</g>' +
      // левая рука — щит
      '<g class="dd-arm-l" style="transform-origin:37px 60px;animation-duration:17.0s;animation-delay:-1.2s">' +
      limb('M37,60 L28,68', 6) +
      body2('M18,56 Q29,50 35,60 Q36,80 26,92 Q16,82 16,64 Z', '#241a10') +
      `<path d="M20,60 Q28,56 32,62" stroke="#8a6a30" stroke-width="1.4" fill="none"/>` +
      `<circle cx="26" cy="72" r="4" fill="none" stroke="#8a6a30" stroke-width="1.2"/>` +
      '</g>' +
      rim('M65,54 L68,76', 0.55) + rim('M50,46 Q58,48 62,54', 0.4) +
      // ─ детали: балтирик, швы, заклёпки, ремни сапог, кромка клинка ─
      `<path d="M60,53 L42,84" stroke="#33240f" stroke-width="3.2" fill="none"/>` +
      stitch('M58.5,55 L43.5,82') +
      rim('M50,50 L50,80', 0.3) +
      buckle(44, 84.5, 5, 4) +
      fold('M28,54 Q35,47 42,53', 0.6) + fold('M58,53 Q65,47 72,54', 0.6) +
      `<path d="M35,120 L45,117 M55,117 L65,120" stroke="#0d0906" stroke-width="1.6" fill="none"/>` +
      `<path d="M44,47 Q50,51 56,47" stroke="#0d0906" stroke-width="1.4" fill="none"/>` +
      rivet(20, 60) + rivet(32, 60) + rivet(26, 88) +
      `<path d="M77.5,10 L78.5,36" stroke="#d8b45a" stroke-width=".7" opacity=".65"/>` +
      strand('M48,8 Q50,14 49,20 M53,9 Q54,15 52,21', '#3a1a10', 1),

    paladin: () => sh(34) +
      limb('M43,90 L41,114 L39,132', 9) + limb('M57,90 L59,114 L61,132', 9) +
      // торс + табарда с солнечным знаком
      body('M35,54 Q50,46 65,54 L68,76 Q66,94 50,96 Q34,94 32,76 Z') +
      body2('M44,56 L56,56 L58,92 Q50,98 42,92 Z', '#3a2c14') +
      `<circle cx="50" cy="70" r="5" fill="none" stroke="#d8b45a" stroke-width="1.6"/>` +
      `<circle cx="50" cy="70" r="1.8" fill="#d8b45a"/>` +
      `<circle cx="35" cy="56" r="7.5" fill="#241a10"/><circle cx="65" cy="56" r="7.5" fill="#241a10"/>` +
      // голова, шлем, нимб
      `<circle cx="50" cy="32" r="10" fill="#1d150d"/>` +
      `<path d="M40,28 Q50,16 60,28 L60,32 L40,32 Z" fill="#241a10"/>` +
      `<ellipse cx="50" cy="16" rx="13" ry="3.6" fill="none" stroke="#e8c46a" stroke-width="1.6" filter="url(#ddGlow)" opacity="0.9"/>` +
      eye(46, 33, 1.1, '#ffd88a') + eye(54, 33, 1.1, '#ffd88a') +
      '<g class="dd-arm-r" style="transform-origin:63px 60px;animation-duration:16.3s;animation-delay:-2.1s">' +
      limb('M63,60 L74,52 L78,44', 6) +
      '<g transform="rotate(10 78 45)">' +
      `<path d="M78,46 L78,20" stroke="#3a2a14" stroke-width="4.2" stroke-linecap="round"/>` +
      `<path d="M79.4,43 L79.4,23" stroke="#5a4322" stroke-width="1.1" opacity=".65"/>` +
      `<path d="M76,31 L80,30.6 M76,36 L80,35.6 M76,41 L80,40.6" stroke="#0d0906" stroke-width="1.2" fill="none"/>` +
      blade('M64,8 L86,8 L92,13 L92,17 L86,22 L64,22 Z') +
      `<path d="M65,9 L85,9" stroke="#d8b45a" stroke-width=".8" opacity=".55"/>` +
      `<path d="M86,9 L91,13 L91,17" stroke="#d8b45a" stroke-width=".9" fill="none" opacity=".75"/>` +
      `<path d="M78,22 L78,29" stroke="#8a6a30" stroke-width="2.2" stroke-linecap="round"/>` +
      '</g>' +
      '</g>' +
      // левая рука
      '<g class="dd-arm-l" style="transform-origin:37px 60px;animation-duration:14.3s;animation-delay:-6.3s">' +
      limb('M37,60 L30,72', 6) +
      '</g>' +
      rim('M65,54 L68,76', 0.55) + rim('M40,28 Q50,20 60,28', 0.4) +
      // ─ детали: лучи солнца, отделка табарды, наплечники (оправие молота переехало
      // внутрь dd-arm-r в 26p — иначе кромка не следовала за замахом) ─
      `<g stroke="#d8b45a" stroke-width=".8" opacity=".7"><path d="M50,62.5 L50,60 M50,77.5 L50,80 M42.5,70 L40,70 M57.5,70 L60,70 M44.6,64.6 L42.8,62.8 M55.4,64.6 L57.2,62.8 M44.6,75.4 L42.8,77.2 M55.4,75.4 L57.2,77.2"/></g>` +
      stitch('M45,58 L43.5,88 M55,58 L56.5,88') +
      buckle(50, 93, 5, 4) +
      fold('M28,54 Q35,47 42,53', 0.6) + fold('M58,53 Q65,47 72,54', 0.6) +
      `<path d="M35,120 L45,117 M55,117 L65,120" stroke="#0d0906" stroke-width="1.6" fill="none"/>` +
      `<path d="M44,46 Q50,50 56,46" stroke="#0d0906" stroke-width="1.4" fill="none"/>`,

    rogue: () => sh(30) +
      // тонкие ноги
      limb('M44,92 L42,114 L40,132', 7) + limb('M56,92 L58,114 L60,132', 7) +
      // плащ
      body2('M36,54 Q30,80 32,108 L40,100 Q36,78 40,58 Z', '#191208') +
      // худой торс
      body('M38,56 Q50,50 62,56 L64,76 Q62,92 50,94 Q38,92 36,76 Z') +
      `<rect x="40" y="82" width="20" height="4" rx="2" fill="#33240f"/>` +
      // капюшон (острый) + шарф
      body2('M38,36 Q38,16 50,14 Q62,16 62,36 Q56,30 50,30 Q44,30 38,36 Z', '#191208') +
      body2('M42,32 Q50,26 58,32 L58,40 Q50,36 42,40 Z', '#0f0a06') +
      eye(46, 34, 1.2, '#e8d8a0') + eye(54, 34, 1.2, '#e8d8a0') +
      `<path d="M42,44 Q50,50 58,44 L60,52 Q50,58 40,52 Z" fill="#3a1c14"/>` +
      // два кинжала — явное оружие: рукоять, навершие, крестовина, клинок с остриём
      '<g class="dd-arm-r" style="transform-origin:61px 60px;animation-duration:13.6s;animation-delay:-5.4s">' +
      limb('M61,60 L70,54', 5) +
      `<path d="M66.5,57.5 L71.5,52.5" stroke="#3a2a14" stroke-width="3.2" stroke-linecap="round"/>` +
      `<circle cx="65.8" cy="58.2" r="1.7" fill="#8a6a30"/>` +
      `<path d="M69.7,48.7 L75.3,54.3" stroke="#8a6a30" stroke-width="2" stroke-linecap="round"/>` +
      blade('M71,49 L80.1,41.1 L85.7,38.3 L82.9,43.9 L75,53 Z') +
      `<path d="M73,48.6 L83.5,40" stroke="#d8b45a" stroke-width=".7" opacity=".6" fill="none"/>` +
      '</g>' +
      '<g class="dd-arm-l" style="transform-origin:39px 60px;animation-duration:15.6s;animation-delay:-1.5s">' +
      limb('M39,60 L30,54', 5) +
      `<path d="M33.5,57.5 L28.5,52.5" stroke="#3a2a14" stroke-width="3.2" stroke-linecap="round"/>` +
      `<circle cx="34.2" cy="58.2" r="1.7" fill="#8a6a30"/>` +
      `<path d="M30.3,48.7 L24.7,54.3" stroke="#8a6a30" stroke-width="2" stroke-linecap="round"/>` +
      blade('M29,49 L19.9,41.1 L14.3,38.3 L17.1,43.9 L25,53 Z') +
      `<path d="M27,48.6 L16.5,40" stroke="#d8b45a" stroke-width=".7" opacity=".6" fill="none"/>` +
      '</g>' +
      rim('M62,56 L64,76', 0.5) +
      // ─ детали: складки капюшона и плаща, сумка, хвост шарфа, обмотки сапог ─
      fold('M41,19 Q39,28 41,36 M50,15 Q49,23 50,29 M59,19 Q61,28 59,36', 0.45) +
      fold('M33,64 Q31,84 33,102 M37,60 Q35,78 37,96', 0.5) +
      `<rect x="57" y="82" width="8" height="7" rx="2" fill="#241a10" stroke="#3a2a14" stroke-width="1"/>` +
      `<path d="M57,85.5 L65,85.5" stroke="#3a2a14" stroke-width="1"/>` +
      buckle(50, 84, 4.6, 3.6) +
      `<path d="M58,46 Q64,52 63,60" stroke="#3a1c14" stroke-width="2.2" fill="none"/>` +
      `<path d="M38,110 L44,114 M44,110 L38,114 M56,110 L62,114 M62,110 L56,114" stroke="#0d0906" stroke-width="1.1" fill="none"/>` +
      rim('M40,56 Q46,51 52,53', 0.3),

    bard: () => sh(31) +
      limb('M43,92 L41,114 L39,132', 7.5) + limb('M57,92 L59,114 L61,132', 7.5) +
      // плащ
      body2('M37,54 Q28,84 34,112 L42,102 Q37,80 42,58 Z', '#3a1418') +
      // торс
      body('M37,56 Q50,50 63,56 L65,76 Q63,92 50,94 Q37,92 35,76 Z') +
      `<path d="M44,60 Q50,66 56,60" stroke="#8a6a30" stroke-width="1.2" fill="none"/>` +
      `<circle cx="50" cy="72" r="3" fill="none" stroke="#8a6a30" stroke-width="1.1"/>` +
      // шляпа с пером
      `<ellipse cx="50" cy="24" rx="15" ry="3.6" fill="#1d150d"/>` +
      body2('M42,24 Q44,10 50,8 Q56,10 58,24 Z', '#1d150d') +
      `<path d="M56,14 Q66,4 72,8 Q66,12 60,18 Z" fill="#7a2a20"/>` +
      // лицо
      `<circle cx="50" cy="34" r="8" fill="#1d150d"/>` +
      eye(47, 33, 1.1, '#ffd88a') + eye(53, 33, 1.1, '#ffd88a') +
      // рапира
      '<g class="dd-arm-r" style="transform-origin:62px 60px;animation-duration:14.3s;animation-delay:-7.2s">' +
      limb('M62,60 L72,52', 5) +
      swordAt(72, 52, 42, 24) +
      '</g>' +
      rim('M63,56 L65,76', 0.5) +
      // ─ детали: складки плаща, шнуровка дублета, пояс, поле шляпы, волосы ─
      fold('M31,64 Q29,86 33,106 M36,60 Q34,80 36,98', 0.5) +
      `<path d="M46,62 L54,68 M54,62 L46,68 M46,70 L54,76 M54,70 L46,76" stroke="#8a6a30" stroke-width=".8" fill="none" opacity=".75"/>` +
      `<rect x="39" y="82" width="22" height="4" rx="2" fill="#33240f"/>` +
      buckle(50, 84, 4.6, 3.6) +
      `<rect x="43" y="21" width="14" height="2.8" rx="1" fill="#3a1418"/>` +
      `<path d="M58,12 Q64,7 70,9" stroke="#a84a38" stroke-width=".8" fill="none" opacity=".8"/>` +
      hair('M42,30 Q40,38 42,45 M58,30 Q60,38 58,45', 2, '#241a10') +
      `<path d="M74,50 L87,36" stroke="#d8b45a" stroke-width=".6" opacity=".5"/>` +
      `<path d="M35,120 L45,117 M55,117 L65,120" stroke="#0d0906" stroke-width="1.5" fill="none"/>`,

    sorcerer: () => sh(30) +
      // robes — wide robe instead of legs
      body('M40,50 Q50,44 60,50 L70,120 Q50,130 30,120 Z') +
      body2('M30,120 Q50,130 70,120 L72,132 Q50,138 28,132 Z', '#120c07') +
      // пояс с рунами
      `<rect x="40" y="78" width="20" height="4" rx="2" fill="#33240f"/>` +
      `<circle cx="50" cy="66" r="4" fill="none" stroke="#6a4a8a" stroke-width="1.2" filter="url(#ddGlow)"/>` +
      // капюшон
      body2('M39,34 Q38,14 50,12 Q62,14 61,34 Q55,27 50,27 Q45,27 39,34 Z', '#160f1a') +
      body2('M43,30 Q50,24 57,30 L57,38 Q50,34 43,38 Z', '#0d0810') +
      eye(46.5, 32, 1.2, '#c89aff') + eye(53.5, 32, 1.2, '#c89aff') +
      // правая рука + парящая сфера
      '<g class="dd-arm-r" style="transform-origin:60px 58px;animation-duration:17.0s;animation-delay:-2.7s">' +
      limb('M60,58 L70,52', 5.5) +
      `<circle cx="76" cy="46" r="7" fill="#2a1a3a" stroke="#a878e8" stroke-width="1.3" filter="url(#ddGlow)"/>` +
      `<circle cx="76" cy="46" r="2.6" fill="#d8b8ff"/>` +
      `<path d="M84,38 l3,-3 M86,48 l4,1 M70,36 l-1,-4" stroke="#a878e8" stroke-width="1.2" stroke-linecap="round"/>` +
      '</g>' +
      // левая рука
      '<g class="dd-arm-l" style="transform-origin:40px 58px;animation-duration:13.6s;animation-delay:-4.8s">' +
      limb('M40,58 L32,66', 5.5) +
      '</g>' +
      rim('M60,50 L66,80', 0.45) +
      // ─ детали: складки халата, рунный подгиб, мантыя, манжеты ─
      fold('M42,86 Q39,104 37,118 M58,86 Q61,104 63,118', 0.45) +
      stitch('M33,122 Q50,131 67,122', 'rgba(106,74,138,.5)') +
      buckle(50, 80, 5, 3.8) +
      `<path d="M40,52 Q50,58 60,52" stroke="#0d0906" stroke-width="1.3" fill="none"/>` +
      `<path d="M66,52 L69,56 M34,62 L37,66" stroke="#33240f" stroke-width="2.4" fill="none"/>` +
      rim('M40,16 Q50,12 58,20', 0.3),

    // ═══ ГЕРОИНИ (женские силуэты тех же классов) ═══
    'fighter-f': () => sh(32) +
      // ноги и сапоги
      limb('M44,92 L42,114 L40,132', 8) + limb('M56,92 L58,114 L60,132', 8) +
      body2('M35,128 L46,128 L46,136 L34,136 Z') + body2('M54,128 L65,128 L66,136 L54,136 Z') +
      // латная юбка (фальд) поверх бёдер
      body2('M38,82 L62,82 L66,104 Q50,111 34,104 Z', '#241a10') +
      fold('M44,84 L42,104 M50,84 L50,106 M56,84 L58,104', 0.5) +
      rivet(40, 86) + rivet(50, 86) + rivet(60, 86) +
      // торс: узкие плечи, талия
      body('M37,54 Q50,47 63,54 L65,70 Q61,80 59,84 L41,84 Q39,80 35,70 Z') +
      rim('M44,60 Q50,64 56,60', 0.3) +
      rim('M63,54 L65,70', 0.55) +
      `<circle cx="37" cy="56" r="6.5" fill="#241a10"/><circle cx="63" cy="56" r="6.5" fill="#241a10"/>` +
      fold('M31,54 Q37,48 43,54', 0.6) + fold('M57,54 Q63,48 69,54', 0.6) +
      // пояс
      `<rect x="39" y="80" width="22" height="4.6" rx="2" fill="#3a2a14"/>` +
      buckle(50, 82.3, 5.4, 4.2) +
      // шлем, гребень, хвост
      `<circle cx="50" cy="32" r="9.8" fill="#1d150d"/>` +
      body2('M45,23 Q50,6 57,11 Q53,17 52,25 Z', '#5a2a18') +
      `<rect x="43" y="30" width="14" height="3.2" rx="1.5" fill="#0a0704"/>` +
      eye(46.5, 31.5, 1.1, '#ffb066') + eye(53.5, 31.5, 1.1, '#ffb066') +
      hair('M42,34 Q35,46 38,58 Q34,70 38,80', 3, '#2a1a10') +
      strand('M41,40 Q37,50 39,60 M40,62 Q37,70 39,76', '#3a2a18', 1) +
      // правая рука — меч вверх
      '<g class="dd-arm-r" style="transform-origin:61px 60px;animation-duration:15.0s;animation-delay:-6.0s">' +
      limb('M61,60 L72,50 L75,40', 5.5) +
      blade('M72,40 L78,40 L80,14 L75,4 L70,14 Z') +
      `<path d="M75,10 L76,36" stroke="#d8b45a" stroke-width=".7" opacity=".65"/>` +
      '</g>' +
      // левая рука — щит
      '<g class="dd-arm-l" style="transform-origin:39px 60px;animation-duration:17.7s;animation-delay:-3.3s">' +
      limb('M39,60 L30,68', 5.5) +
      body2('M20,56 Q30,50 35,60 Q36,80 27,92 Q17,82 17,64 Z', '#241a10') +
      `<path d="M22,60 Q29,56 33,62" stroke="#8a6a30" stroke-width="1.3" fill="none"/>` +
      `<circle cx="26" cy="72" r="4" fill="none" stroke="#8a6a30" stroke-width="1.2"/>` +
      rivet(22, 60) + rivet(32, 60) + rivet(26, 87) +
      '</g>' +
      // ремни сапог, горжет
      `<path d="M36,120 L45,117 M55,117 L64,120" stroke="#0d0906" stroke-width="1.5" fill="none"/>` +
      `<path d="M44,48 Q50,52 56,48" stroke="#0d0906" stroke-width="1.3" fill="none"/>`,

    'paladin-f': () => sh(32) +
      limb('M44,94 L42,114 L40,132', 8) + limb('M56,94 L58,114 L60,132', 8) +
      body2('M35,128 L46,128 L46,136 L34,136 Z') + body2('M54,128 L65,128 L66,136 L54,136 Z') +
      // длинная юбка под табардой
      body2('M38,84 L62,84 L67,116 Q50,124 33,116 Z', '#1d150d') +
      fold('M43,88 L40,114 M50,88 L50,118 M57,88 L60,114', 0.45) +
      // плащ
      body2('M38,52 Q29,84 35,110 L43,100 Q38,76 43,56 Z', '#2c1418') +
      fold('M34,66 Q32,86 36,104', 0.5) +
      // торс
      body('M37,54 Q50,47 63,54 L65,70 Q61,80 59,84 L41,84 Q39,80 35,70 Z') +
      // табарда с солнечным знаком
      body2('M44,56 L56,56 L58,90 Q50,95 42,90 Z', '#3a2c14') +
      `<circle cx="50" cy="70" r="5" fill="none" stroke="#d8b45a" stroke-width="1.6"/>` +
      `<circle cx="50" cy="70" r="1.8" fill="#d8b45a"/>` +
      `<g stroke="#d8b45a" stroke-width=".8" opacity=".75"><path d="M50,62.5 L50,60 M50,77.5 L50,80 M42.5,70 L40,70 M57.5,70 L60,70 M44.6,64.6 L42.8,62.8 M55.4,64.6 L57.2,62.8 M44.6,75.4 L42.8,77.2 M55.4,75.4 L57.2,77.2"/></g>` +
      stitch('M45,58 L43.5,88 M55,58 L56.5,88') +
      `<circle cx="37" cy="56" r="6.5" fill="#241a10"/><circle cx="63" cy="56" r="6.5" fill="#241a10"/>` +
      // голова, шлем, нимб, косы
      `<circle cx="50" cy="32" r="9.5" fill="#1d150d"/>` +
      `<path d="M41,28 Q50,17 59,28 L59,32 L41,32 Z" fill="#241a10"/>` +
      `<ellipse cx="50" cy="16" rx="12.5" ry="3.4" fill="none" stroke="#e8c46a" stroke-width="1.6" filter="url(#ddGlow)" opacity="0.9"/>` +
      `<ellipse cx="50" cy="16" rx="10" ry="2.6" fill="none" stroke="#e8c46a" stroke-width=".7" opacity=".4"/>` +
      eye(46.5, 33, 1.1, '#ffd88a') + eye(53.5, 33, 1.1, '#ffd88a') +
      hair('M42,34 Q39,44 41,54', 2.4) + hair('M58,34 Q61,44 59,54', 2.4) +
      `<path d="M40,42 L43,43 M40,48 L43,49 M57,43 L60,42 M57,49 L60,48" stroke="#0d0906" stroke-width="1" fill="none"/>` +
      // правая рука — боевой молот (v=20261216q: тот же фикс перпендикулярности, что и у
      // мужского — сборка по осям + единый rotate(10°) вокруг хвата; все детали внутри
      // группы руки, чтобы не съезжали при замахе dd-arm-r)
      '<g class="dd-arm-r" style="transform-origin:61px 60px;animation-duration:16.3s;animation-delay:-0.9s">' +
      limb('M61,60 L72,52 L76,44', 5.5) +
      '<g transform="rotate(10 77 45)">' +
      `<path d="M77,46 L77,20" stroke="#3a2a14" stroke-width="4" stroke-linecap="round"/>` +
      `<path d="M78.4,43 L78.4,23" stroke="#5a4322" stroke-width="1" opacity=".65"/>` +
      `<path d="M75,31 L79,30.6 M75,36 L79,35.6 M75,41 L79,40.6" stroke="#0d0906" stroke-width="1.1" fill="none"/>` +
      blade('M63,8 L85,8 L91,13 L91,17 L85,22 L63,22 Z') +
      `<path d="M64,9 L84,9" stroke="#d8b45a" stroke-width=".8" opacity=".55"/>` +
      `<path d="M85,9 L90,13 L90,17" stroke="#d8b45a" stroke-width=".9" fill="none" opacity=".75"/>` +
      `<path d="M77,22 L77,29" stroke="#8a6a30" stroke-width="2" stroke-linecap="round"/>` +
      '</g>' +
      '</g>' +
      // левая рука
      '<g class="dd-arm-l" style="transform-origin:39px 60px;animation-duration:14.3s;animation-delay:-7.5s">' +
      limb('M39,60 L32,72', 5.5) +
      '</g>' +
      `<path d="M36,120 L45,117 M55,117 L64,120" stroke="#0d0906" stroke-width="1.5" fill="none"/>` +
      rim('M63,54 L65,70', 0.55),

    'rogue-f': () => sh(28) +
      // худые ноги
      limb('M45,94 L43,114 L41,132', 6.5) + limb('M55,94 L57,114 L59,132', 6.5) +
      // короткий плащ
      body2('M38,54 Q32,72 34,90 L41,84 Q37,70 42,57 Z', '#191208') +
      fold('M35,64 Q33,76 35,86', 0.5) +
      // стройный торс с талией
      body('M39,56 Q50,50 61,56 L63,72 Q59,80 58,84 L42,84 Q41,80 37,72 Z') +
      rim('M45,61 Q50,65 55,61', 0.3) +
      `<rect x="41" y="80" width="18" height="4" rx="2" fill="#33240f"/>` +
      buckle(50, 82, 4.4, 3.4) +
      `<rect x="56" y="80" width="7" height="6" rx="1.5" fill="#241a10" stroke="#3a2a14" stroke-width="1"/>` +
      // капюшон + коса на плече
      body2('M39,36 Q38,17 50,15 Q61,17 61,36 Q56,30 50,30 Q45,30 39,36 Z', '#191208') +
      body2('M43,32 Q50,27 57,32 L57,40 Q50,36 43,40 Z', '#0f0a06') +
      eye(46.5, 34, 1.2, '#e8d8a0') + eye(53.5, 34, 1.2, '#e8d8a0') +
      fold('M42,22 Q40,30 42,37 M58,22 Q60,30 58,37', 0.45) +
      `<path d="M42,44 Q50,50 58,44 L60,52 Q50,58 40,52 Z" fill="#3a1c14"/>` +
      `<path d="M58,46 Q63,52 62,60" stroke="#3a1c14" stroke-width="2" fill="none"/>` +
      hair('M42,38 Q37,50 40,62 Q37,70 40,76', 2.6) +
      `<path d="M38,48 L42,49 M38,56 L42,57 M38,64 L42,65 M39,71 L42,72" stroke="#0d0906" stroke-width="1" fill="none"/>` +
      // два кинжала — явное оружие: рукоять, навершие, крестовина, клинок с остриём
      '<g class="dd-arm-r" style="transform-origin:60px 60px;animation-duration:12.9s;animation-delay:-4.2s">' +
      limb('M60,60 L69,54', 5) +
      `<path d="M65.5,57.5 L70.5,52.5" stroke="#3a2a14" stroke-width="3.2" stroke-linecap="round"/>` +
      `<circle cx="64.8" cy="58.2" r="1.7" fill="#8a6a30"/>` +
      `<path d="M68.7,48.7 L74.3,54.3" stroke="#8a6a30" stroke-width="2" stroke-linecap="round"/>` +
      blade('M70,49 L79.1,41.1 L84.7,38.3 L81.9,43.9 L74,53 Z') +
      `<path d="M72,48.6 L82.5,40" stroke="#d8b45a" stroke-width=".7" opacity=".6" fill="none"/>` +
      '</g>' +
      '<g class="dd-arm-l" style="transform-origin:40px 60px;animation-duration:15.6s;animation-delay:-2.4s">' +
      limb('M40,60 L31,54', 5) +
      `<path d="M34.5,57.5 L29.5,52.5" stroke="#3a2a14" stroke-width="3.2" stroke-linecap="round"/>` +
      `<circle cx="35.2" cy="58.2" r="1.7" fill="#8a6a30"/>` +
      `<path d="M31.3,48.7 L25.7,54.3" stroke="#8a6a30" stroke-width="2" stroke-linecap="round"/>` +
      blade('M30,49 L20.9,41.1 L15.3,38.3 L18.1,43.9 L26,53 Z') +
      `<path d="M28,48.6 L17.5,40" stroke="#d8b45a" stroke-width=".7" opacity=".6" fill="none"/>` +
      '</g>' +
      // обмотки сапог
      `<path d="M39,110 L45,114 M45,110 L39,114 M55,110 L61,114 M61,110 L55,114" stroke="#0d0906" stroke-width="1.1" fill="none"/>` +
      rim('M61,56 L63,72', 0.5),

    'bard-f': () => sh(29) +
      limb('M44,94 L42,114 L40,132', 7) + limb('M56,94 L58,114 L60,132', 7) +
      body2('M36,128 L46,128 L46,136 L35,136 Z') + body2('M54,128 L64,128 L65,136 L54,136 Z') +
      // плащ
      body2('M38,54 Q29,84 35,112 L43,102 Q38,80 43,58 Z', '#3a1418') +
      fold('M32,66 Q30,86 34,106', 0.5) +
      // торс + юбка-пеплум
      body('M38,56 Q50,50 62,56 L64,72 Q60,80 59,84 L41,84 Q40,80 36,72 Z') +
      body2('M40,82 L60,82 L64,100 Q50,107 36,100 Z', '#2c1014') +
      fold('M45,86 L43,100 M50,86 L50,102 M55,86 L57,100', 0.45) +
      `<path d="M44,60 Q50,66 56,60" stroke="#8a6a30" stroke-width="1.2" fill="none"/>` +
      `<circle cx="50" cy="72" r="3" fill="none" stroke="#8a6a30" stroke-width="1.1"/>` +
      `<path d="M46,64 L54,70 M54,64 L46,70" stroke="#8a6a30" stroke-width=".8" fill="none" opacity=".8"/>` +
      `<rect x="40" y="80" width="20" height="4" rx="2" fill="#33240f"/>` +
      buckle(50, 82, 4.6, 3.4) +
      // шляпа с пером + длинные волосы
      `<ellipse cx="50" cy="24" rx="14.5" ry="3.4" fill="#1d150d"/>` +
      body2('M43,24 Q45,10 50,8 Q55,10 57,24 Z', '#1d150d') +
      `<rect x="44" y="21" width="12" height="2.8" rx="1" fill="#3a1418"/>` +
      `<path d="M55,14 Q65,4 71,8 Q65,12 59,18 Z" fill="#7a2a20"/>` +
      `<path d="M57,12 Q63,7 69,9" stroke="#a84a38" stroke-width=".8" fill="none" opacity=".8"/>` +
      `<circle cx="50" cy="34" r="7.6" fill="#1d150d"/>` +
      eye(47, 33, 1.1, '#ffd88a') + eye(53, 33, 1.1, '#ffd88a') +
      hair('M43,30 Q39,42 42,54 Q39,60 42,66', 2.8) +
      hair('M57,30 Q61,42 58,54', 2.4) +
      strand('M42,38 Q40,46 42,54 M58,38 Q60,46 58,52', '#3a2a18', 1) +
      // рапира
      '<g class="dd-arm-r" style="transform-origin:61px 60px;animation-duration:14.3s;animation-delay:-6.6s">' +
      limb('M61,60 L71,52', 5) +
      swordAt(71, 52, 42, 24) +
      '</g>' +
      `<path d="M36,120 L45,117 M55,117 L64,120" stroke="#0d0906" stroke-width="1.5" fill="none"/>` +
      rim('M62,56 L64,72', 0.5),

    'sorcerer-f': () => sh(28) +
      // раструбное одеяние с разрезом
      body('M41,50 Q50,44 59,50 L67,116 Q58,124 50,123 Q42,124 33,116 Z') +
      body2('M33,116 Q50,126 67,116 L69,130 Q50,137 31,130 Z', '#120c07') +
      fold('M43,84 Q40,102 38,116 M57,84 Q60,102 62,116', 0.45) +
      fold('M50,103 L50,122', 0.55) +
      stitch('M36,118 Q50,127 64,118', 'rgba(106,74,138,.5)') +
      // рунический кушак с хвостами
      `<rect x="41" y="76" width="18" height="4" rx="2" fill="#33240f"/>` +
      buckle(50, 78, 4.6, 3.4, '#8a6ac8') +
      `<path d="M47,80 Q44,90 46,96 M53,80 Q56,90 54,96" stroke="#33240f" stroke-width="1.6" fill="none"/>` +
      `<circle cx="50" cy="64" r="4" fill="none" stroke="#6a4a8a" stroke-width="1.2" filter="url(#ddGlow)"/>` +
      // капюшон + пряди у лица
      body2('M40,34 Q39,15 50,13 Q61,15 60,34 Q55,27 50,27 Q45,27 40,34 Z', '#160f1a') +
      body2('M43.5,30 Q50,25 56.5,30 L56.5,38 Q50,34 43.5,38 Z', '#0d0810') +
      eye(46.5, 32, 1.2, '#c89aff') + eye(53.5, 32, 1.2, '#c89aff') +
      hair('M44,32 Q42,42 44,50 M56,32 Q58,42 56,50', 2.2, '#1d1424') +
      fold('M43,20 Q41,28 43,34 M57,20 Q59,28 57,34', 0.45) +
      // правая рука + парящая сфера
      '<g class="dd-arm-r" style="transform-origin:59px 58px;animation-duration:17.0s;animation-delay:-3.0s">' +
      limb('M59,58 L69,52', 5) +
      `<circle cx="75" cy="46" r="7" fill="#2a1a3a" stroke="#a878e8" stroke-width="1.3" filter="url(#ddGlow)"/>` +
      `<circle cx="75" cy="46" r="2.6" fill="#d8b8ff"/>` +
      `<path d="M83,38 l3,-3 M85,48 l4,1 M69,36 l-1,-4" stroke="#a878e8" stroke-width="1.2" stroke-linecap="round"/>` +
      '</g>' +
      // левая рука, манжеты, мантыя
      '<g class="dd-arm-l" style="transform-origin:41px 58px;animation-duration:13.6s;animation-delay:-0.6s">' +
      limb('M41,58 L33,66', 5) +
      '</g>' +
      `<path d="M65,51 L68,55 M35,62 L38,66" stroke="#33240f" stroke-width="2.2" fill="none"/>` +
      `<path d="M41,52 Q50,58 59,52" stroke="#0d0906" stroke-width="1.2" fill="none"/>` +
      rim('M59,50 L65,80', 0.45),
  };

  // ═══ ВРАГИ ═══
  const enemies = {
    rat: () => sh(26, 48) +
      // хвост — у основания толстый, с кольцами, закручивается вверх
      '<g class="dd-tail" style="transform-origin:24px 116px;animation-duration:10.2s;animation-delay:-2.7s">' +
      limb('M26,116 Q10,112 7,98 Q8,86 16,84 Q20,84 21,88', 3.4, '#241a10') +
      `<path d="M12,110 l3,-3 M9,101 l4,-1.4 M10,92 l4,0 M13,85.5 l3,1.6" stroke="#0e0a06" stroke-width="1.1" fill="none" opacity=".8"/>` +
      '</g>' +
      // горбатое тело с дугой спины
      body2('M20,122 Q15,104 30,96 Q46,88 62,92 Q76,96 80,104 L80,112 Q64,124 40,126 Q26,126 20,122 Z', '#1a120a') +
      // шёрстка на горбе и складка бедра
      `<path d="M34,95 l2,-4 M42,92 l2,-4 M50,91 l2,-4 M58,92 l2,-4" stroke="#241a10" stroke-width="1.2" fill="none" stroke-linecap="round"/>` +
      fold('M30,110 Q36,116 44,116', 0.5) +
      // голова: конусное рыло, челюсть, круглые уши
      body2('M70,98 Q82,92 92,98 Q96,102 94,107 Q88,112 78,113 Q70,112 68,106 Z', '#1a120a') +
      `<path d="M78,113 Q86,113 92,109" stroke="#0e0a06" stroke-width="1.2" fill="none"/>` +
      body2('M70,96 Q63,84 71,80 Q79,82 76,94 Z', '#1a120a') +
      body2('M76,93 Q76,83 84,83 Q87,89 82,95 Z', '#150f08') +
      `<path d="M71,93 Q67,86 72,83" stroke="#3a2a18" stroke-width="1" fill="none" opacity=".8"/>` +
      eye(87, 101, 1.5, '#ff4a2a') +
      // нос, вибриссы, резцы
      `<circle cx="94.5" cy="102" r="1.1" fill="#3a2a18"/>` +
      `<path d="M92,105 Q97,104 99,102 M92,107 Q97,108 99,110 M91,109 Q95,112 96,114" stroke="#6a5a40" stroke-width=".7" fill="none" opacity=".7"/>` +
      `<path d="M88,112 l0.8,3 M90.6,111.6 l0.8,3" stroke="#d8cba8" stroke-width="1.1" fill="none"/>` +
      // лапы: передняя с когтями, задняя согнутая, средняя в тени
      limb('M68,114 L71,124 L70,133', 4) +
      limb('M33,121 L29,128 L32,134', 4.6) +
      limb('M52,122 L53,132', 3.6, '#150f08') +
      claws(67, 132) +
      `<path d="M28,134 l4,0 M32,134 l4,0" stroke="#0e0a06" stroke-width="1.4" fill="none"/>` +
      rim('M30,96 Q46,88 62,92', 0.45),

    kobold: () => sh(22) +
      // змеевидный хвост с кольцами
      '<g class="dd-tail" style="transform-origin:42px 100px;animation-duration:11.4s;animation-delay:-3.3s">' +
      limb('M42,100 Q30,108 22,104 Q14,100 14,92', 3.4, '#1a140c') +
      `<path d="M34,104 l1,-3 M26,105 l0,-3 M19,102 l-1,-3" stroke="#0e0a06" stroke-width="1" fill="none" opacity=".8"/>` +
      '</g>' +
      // digitigrade-ноги с широкими ступнями
      limb('M44,100 L41,114 L44,124 L40,132', 6) + limb('M56,100 L59,114 L56,124 L60,132', 6) +
      `<path d="M35,132 L44,132 M56,132 L65,132" stroke="#17110b" stroke-width="3.4" stroke-linecap="round"/>` +
      // худое тело, набедренная повязка с лохмотьями, пояс
      body('M40,62 Q50,56 60,62 L62,84 Q60,100 50,102 Q40,100 38,84 Z') +
      body2('M38,70 L33,90 L42,84 Z M62,70 L67,90 L58,84 Z', '#191208') +
      `<rect x="40" y="86" width="20" height="4" rx="2" fill="#33240f"/>` +
      buckle(50, 88, 4.4, 3.4) +
      // ящероголовая голова: череп, челюсть с зубами, ушные плавники
      body2('M42,40 Q42,26 52,26 Q64,26 64,38 Q64,44 58,46 L44,48 Q40,46 42,40 Z', '#1a140c') +
      body2('M58,40 L74,37 L73,45 L58,47 Z', '#1a140c') +
      `<path d="M58,44 Q66,45 72,43" stroke="#0a0704" stroke-width="1.1" fill="none"/>` +
      `<path d="M62,44 l1,2.6 M66,44 l1,2.6 M70,43 l1,2.4" stroke="#d8cba8" stroke-width="1" fill="none"/>` +
      `<path d="M44,34 L36,30 L42,40 Z M60,32 L66,26 L62,36 Z" fill="#1a140c"/>` +
      eye(56, 36, 1.5, '#ffd05a') +
      // рожки-лохмотья на голове
      `<path d="M44,28 Q40,18 46,14 M56,26 Q58,16 64,16" stroke="#241a10" stroke-width="2.4" fill="none"/>` +
      // кинжал в правой руке, когти в левой
      '<g class="dd-arm-r" style="transform-origin:60px 66px;animation-duration:12.9s;animation-delay:-1.8s">' +
      limb('M60,66 L70,60', 5) + swordAt(70, 60, 51, 14, 1.2) +
      '</g>' +
      '<g class="dd-arm-l" style="transform-origin:40px 66px;animation-duration:15.0s;animation-delay:-5.7s">' +
      limb('M40,66 L32,72', 5) + claws(29, 73) +
      '</g>' +
      rim('M60,62 L62,84', 0.45),

    bandit: () => sh(28) +
      limb('M44,94 L42,116 L40,132', 7.5) + limb('M56,94 L58,116 L60,132', 7.5) +
      body('M37,58 Q50,52 63,58 L65,80 Q63,96 50,98 Q37,96 35,80 Z') +
      // капюшон
      body2('M38,40 Q38,22 50,20 Q62,22 62,40 Q56,34 50,34 Q44,34 38,40 Z', '#191208') +
      `<circle cx="50" cy="38" r="8" fill="#1d150d"/>` +
      eye(47, 37, 1.1, '#ffb066') + eye(53, 37, 1.1, '#ffb066') +
      `<rect x="38" y="84" width="24" height="4" rx="2" fill="#33240f"/>` +
      // скимитар
      '<g class="dd-arm-r" style="transform-origin:62px 62px;animation-duration:13.6s;animation-delay:-3.9s">' +
      limb('M62,62 L72,54', 5.5) +
      blade('M72,54 Q84,44 88,32 Q82,34 76,42 Q72,48 70,56 Z') +
      '</g>' +
      // круглый щит
      '<g class="dd-arm-l" style="transform-origin:38px 62px;animation-duration:16.3s;animation-delay:-7.8s">' +
      limb('M38,62 L30,68', 5.5) +
      `<circle cx="26" cy="74" r="10" fill="#241a10" stroke="#5a4322" stroke-width="1.4"/>` +
      `<circle cx="26" cy="74" r="3" fill="#3a2a14"/>` +
      '</g>' +
      rim('M63,58 L65,80', 0.5),

    skeleton: () => sh(26) +
      // кости-ноги
      limb('M44,96 L42,116 L40,132', 4.5, '#2a2114') + limb('M56,96 L58,116 L60,132', 4.5, '#2a2114') +
      // таз и позвоночник
      `<ellipse cx="50" cy="94" rx="10" ry="6" fill="#2a2114"/>` +
      limb('M50,58 L50,92', 4, '#2a2114') +
      // рёбра
      `<path d="M42,62 Q50,66 58,62 M41,68 Q50,73 59,68 M42,74 Q50,79 58,74 M43,80 Q50,85 57,80" stroke="#2a2114" stroke-width="3" fill="none" stroke-linecap="round"/>` +
      // ключицы и плечи
      limb('M40,58 L60,58', 3.5, '#2a2114') +
      // череп
      `<circle cx="50" cy="40" r="10" fill="#2a2114"/>` +
      body2('M44,46 L56,46 L54,54 L46,54 Z', '#2a2114') +
      `<circle cx="46" cy="39" r="2.6" fill="#0a0704"/><circle cx="54" cy="39" r="2.6" fill="#0a0704"/>` +
      eye(46, 39, 1.3, '#9fd0ff') + eye(54, 39, 1.3, '#9fd0ff') +
      `<path d="M46,50 h8 M47,53 h6" stroke="#0a0704" stroke-width="1"/>` +
      // руки + меч
      '<g class="dd-arm-l" style="transform-origin:41px 60px;animation-duration:14.3s;animation-delay:-6.9s">' +
      limb('M41,60 L32,72 L30,84', 3.5, '#2a2114') +
      '</g>' +
      '<g class="dd-arm-r" style="transform-origin:59px 60px;animation-duration:12.2s;animation-delay:-2.7s">' +
      limb('M59,60 L68,70 L72,60', 3.5, '#2a2114') +
      swordAt(72, 62, 38, 22, 1.3) +
      '</g>' +
      rim('M58,58 L60,90', 0.4),

    zombie: () => sh(28) +
      limb('M44,96 L42,116 L40,132', 8) + limb('M56,96 L58,116 L60,132', 8) +
      // сгорбленный торс с рваным подолом
      body('M36,58 Q50,50 64,58 L66,82 Q64,92 58,96 L54,90 L50,98 L46,90 L42,96 Q36,92 34,82 Z') +
      // вытянутые вперёд руки
      '<g class="dd-arm-l" style="transform-origin:40px 64px;animation-duration:17.7s;animation-delay:-4.5s">' +
      limb('M40,64 L26,70 L16,66', 6.5) + claws(14, 64) +
      '</g>' +
      '<g class="dd-arm-r" style="transform-origin:60px 64px;animation-duration:16.3s;animation-delay:-9.3s">' +
      limb('M60,64 L48,74 L36,72', 6.5) + claws(34, 70) +
      '</g>' +
      // голова, свисающая набок
      `<circle cx="54" cy="42" r="9" fill="#1d150d" transform="rotate(12 54 42)"/>` +
      `<path d="M48,48 Q54,52 60,47" stroke="#0a0704" stroke-width="1.4" fill="none"/>` +
      eye(51, 40, 1.4, '#8fd06a') + eye(58, 41, 1.2, '#8fd06a') +
      //перегиб тела
      `<path d="M44,70 Q50,74 56,70" stroke="#0a0704" stroke-width="1.6" fill="none"/>` +
      rim('M64,58 L66,82', 0.45),

    goblin: () => sh(22) +
      limb('M44,100 L42,118 L40,132', 6) + limb('M56,100 L58,118 L60,132', 6) +
      body('M40,64 Q50,58 60,64 L62,84 Q60,98 50,100 Q40,98 38,84 Z') +
      // большая голова с ушами
      `<circle cx="50" cy="44" r="11" fill="#1a140c"/>` +
      `<path d="M40,40 L24,30 L30,44 Z" fill="#1a140c"/>` +
      `<path d="M60,40 L76,30 L70,44 Z" fill="#1a140c"/>` +
      `<path d="M44,50 Q50,54 56,50" stroke="#0a0704" stroke-width="1.4" fill="none"/>` +
      eye(45, 42, 1.6, '#ffd05a') + eye(55, 42, 1.6, '#ffd05a') +
      // скимитар и щиток
      '<g class="dd-arm-r" style="transform-origin:60px 68px;animation-duration:12.9s;animation-delay:-6.0s">' +
      limb('M60,68 L70,60', 5) + blade('M70,60 Q80,52 84,42 Q78,44 72,52 Q69,57 68,62 Z') +
      '</g>' +
      '<g class="dd-arm-l" style="transform-origin:40px 68px;animation-duration:15.6s;animation-delay:-2.1s">' +
      limb('M40,68 L32,74', 5) +
      `<circle cx="28" cy="80" r="8" fill="#241a10" stroke="#5a4322" stroke-width="1.2"/>` +
      '</g>' +
      rim('M60,64 L62,84', 0.5),

    orc: () => sh(32) +
      // могучие ноги и ступни
      limb('M42,98 L40,118 L38,134', 9) + limb('M58,98 L60,118 L62,134', 9) +
      `<path d="M32,134 L42,134 M58,134 L68,134" stroke="#17110b" stroke-width="4.2" stroke-linecap="round"/>` +
      // могучий торс, наплечники, нагрудная перемычка, пояс
      body('M32,56 Q50,46 68,56 L72,80 Q70,98 50,102 Q30,98 28,80 Z') +
      `<circle cx="34" cy="58" r="8" fill="#241a10"/><circle cx="66" cy="58" r="8" fill="#241a10"/>` +
      `<path d="M38,58 L62,84" stroke="#33240f" stroke-width="3" fill="none"/>` +
      stitch('M40,60 L60,82') +
      `<rect x="36" y="92" width="28" height="5" rx="2.4" fill="#3a2a14"/>` +
      buckle(50, 94.5, 5.4, 4.2) +
      // голова с клыками и ушами
      `<circle cx="50" cy="34" r="11" fill="#1a140c"/>` +
      `<path d="M39,32 L33,30 L38,37 Z M61,32 L67,30 L62,37 Z" fill="#1a140c"/>` +
      `<path d="M44,42 L42,36 M56,42 L58,36" stroke="#d8cba8" stroke-width="2.4" stroke-linecap="round"/>` +
      `<path d="M44,44 Q50,47 56,44" stroke="#0a0704" stroke-width="1.6" fill="none"/>` +
      eye(45, 32, 1.5, '#ff6a3a') + eye(55, 32, 1.5, '#ff6a3a') +
      // СЕКИРА: древко с обмоткой рукояти и навершием, широкое лезвие с
      // вырезами и кромкой, задний шип, заклёпки крепления
      '<g class="dd-arm-r" style="transform-origin:66px 62px;animation-duration:15.6s;animation-delay:-3.3s">' +
      limb('M66,62 L76,52 L80,44', 7) +
      `<path d="M79,47 L85,16" stroke="#332614" stroke-width="4.4" stroke-linecap="round"/>` +
      `<path d="M77.6,42 l4.6,1 M78.8,36 l4.6,1 M80,30 l4.6,1" stroke="#241a10" stroke-width="1.5" fill="none"/>` +
      `<circle cx="78.6" cy="49.5" r="2.2" fill="#3a2c18"/>` +
      blade('M84,10 L76,5 L83,15 Z') +
      blade('M84,10 L94,7 L97,13 L95,16 L98,20 L95,23 L97,27 L93,30 L84,28 Z') +
      `<path d="M94,7 L97,13 M95,16 L98,20 M95,23 L97,27" stroke="#d8b45a" stroke-width=".8" fill="none" opacity=".7"/>` +
      rivet(86, 14) + rivet(86, 24) +
      '</g>' +
      // левая рука — кулак с обмоткой
      '<g class="dd-arm-l" style="transform-origin:34px 62px;animation-duration:17.7s;animation-delay:-8.4s">' +
      limb('M34,62 L26,74', 7) +
      `<path d="M22,76 Q19,82 23,86 Q29,88 31,82 Q31,76 27,74 Z" fill="#17110b"/>` +
      `<path d="M22,79 l8,4 M21,83 l8,4" stroke="#33240f" stroke-width="1.4" fill="none"/>` +
      '</g>' +
      rim('M68,56 L72,80', 0.5),

    hobgoblin: () => sh(26) +
      limb('M44,100 L42,118 L40,132', 7) + limb('M56,100 L58,118 L60,132', 7) +
      body('M38,60 Q50,54 62,60 L64,84 Q62,98 50,100 Q38,98 36,84 Z') +
      `<rect x="40" y="86" width="20" height="4" rx="2" fill="#33240f"/>` +
      // шлем с гребнем
      `<circle cx="50" cy="42" r="10" fill="#1d150d"/>` +
      body2('M42,36 Q50,24 58,36 L58,42 Q50,38 42,42 Z', '#241a10') +
      `<path d="M50,24 Q54,12 50,6 Q46,12 48,22 Z" fill="#5a2018"/>` +
      `<rect x="43" y="40" width="14" height="3" rx="1.4" fill="#0a0704"/>` +
      eye(46, 41.5, 1, '#ffb066') + eye(54, 41.5, 1, '#ffb066') +
      // меч и большой щит
      '<g class="dd-arm-r" style="transform-origin:62px 64px;animation-duration:14.3s;animation-delay:-1.2s">' +
      limb('M62,64 L72,56', 5.5) + swordAt(72, 56, 41, 21, 1.4) +
      '</g>' +
      '<g class="dd-arm-l" style="transform-origin:38px 64px;animation-duration:16.3s;animation-delay:-5.1s">' +
      limb('M38,64 L28,70', 5.5) +
      body2('M16,58 Q28,52 34,62 Q35,82 25,94 Q15,84 15,66 Z', '#241a10') +
      `<path d="M19,62 Q27,58 31,64" stroke="#6a5228" stroke-width="1.3" fill="none"/>` +
      '</g>' +
      rim('M62,60 L64,84', 0.5),

    ghoul: () => sh(26) +
      limb('M44,98 L40,116 L38,132', 6.5) + limb('M56,98 L60,116 L62,132', 6.5) +
      // изогнутое жилистое тело
      body('M38,60 Q50,52 62,60 L64,82 Q60,98 50,100 Q40,98 36,82 Z') +
      // длинные когтистые руки
      '<g class="dd-arm-l" style="transform-origin:40px 66px;animation-duration:13.6s;animation-delay:-6.6s">' +
      limb('M40,66 L28,78 L22,92', 5.5) + claws(20, 92, '#b8a888') +
      '</g>' +
      '<g class="dd-arm-r" style="transform-origin:60px 66px;animation-duration:15.0s;animation-delay:-2.7s">' +
      limb('M60,66 L72,78 L78,92', 5.5) + claws(76, 92, '#b8a888') +
      '</g>' +
      // облыселая вытянутая голова с ухмылкой
      `<ellipse cx="50" cy="42" rx="9.5" ry="11" fill="#221a12"/>` +
      `<path d="M42,48 Q50,54 58,48" stroke="#0a0704" stroke-width="1.6" fill="none"/>` +
      `<path d="M44,50 l2,-3 M50,52 l0,-3.4 M56,50 l-2,-3" stroke="#c8b898" stroke-width="1.1"/>` +
      eye(46, 40, 1.5, '#d8e8a0') + eye(54, 40, 1.5, '#d8e8a0') +
      rim('M62,60 L64,82', 0.45),

    harpy: () => sh(28) +
      // хвостовые перья (позади лап)
      `<path d="M46,96 L41,112 M50,98 L50,114 M54,96 L59,112" stroke="#1d150c" stroke-width="3.6" stroke-linecap="round"/>` +
      // птичьи лапы: голени и цепкие пальцы с когтями
      limb('M46,102 L44,118 L43,128', 5) + limb('M54,102 L56,118 L57,128', 5) +
      `<path d="M43,128 L36,133 M43,128 L43,134 M43,128 L49,133 M57,128 L51,133 M57,128 L57,134 M57,128 L64,133" stroke="#241a10" stroke-width="3" stroke-linecap="round"/>` +
      `<path d="M36,133 l-2,2 M43,134 l0,2 M49,133 l2,2 M51,133 l-2,2 M57,134 l0,2 M64,133 l2,2" stroke="#c9b48a" stroke-width="1.2" fill="none" stroke-linecap="round"/>` +
      // оперённое тело с рядами пера
      body2('M40,68 Q50,60 60,68 L58,96 Q50,106 42,96 Z', '#241a12') +
      `<path d="M42,76 Q50,82 58,76 M43,84 Q50,90 57,84 M45,92 Q50,97 55,92" stroke="#3a2a18" stroke-width="1.4" fill="none"/>` +
      // большие крылья в два слоя пера
      '<g class="dd-wing-l" style="transform-origin:40px 64px;animation-duration:17.0s;animation-delay:-3.6s">' +
      body2('M40,64 Q20,46 6,54 Q14,58 10,66 Q20,64 16,74 Q26,70 24,80 Q32,74 40,82 Z', '#1d150c') +
      `<path d="M38,66 Q24,54 10,56 M38,72 Q26,64 16,66 M38,78 Q30,74 24,76" stroke="#2e2014" stroke-width="1.1" fill="none"/>` +
      '</g>' +
      '<g class="dd-wing-r" style="transform-origin:60px 64px;animation-duration:17.0s;animation-delay:-3.6s">' +
      body2('M60,64 Q80,46 94,54 Q86,58 90,66 Q80,64 84,74 Q74,70 76,80 Q68,74 60,82 Z', '#1d150c') +
      `<path d="M62,66 Q76,54 90,56 M62,72 Q74,64 84,66 M62,78 Q70,74 76,76" stroke="#2e2014" stroke-width="1.1" fill="none"/>` +
      '</g>' +
      // воротник-оперение и голова: женское лицо, волосы, перо в причёске
      body2('M42,64 Q50,58 58,64 L56,70 Q50,66 44,70 Z', '#2e2014') +
      `<circle cx="50" cy="50" r="8" fill="#221a12"/>` +
      `<path d="M42,48 Q40,36 50,36 Q60,36 58,48 Q62,42 60,54 Q58,58 56,54 Q50,56 44,54 Q42,58 40,52 Q38,42 42,48 Z" fill="#160f08"/>` +
      `<path d="M57,40 Q64,34 68,36 Q64,40 60,44 Z" fill="#3a2a18"/>` +
      eye(47, 50, 1.3, '#ffd05a') + eye(53, 50, 1.3, '#ffd05a') +
      `<path d="M47,55 Q50,57 53,55" stroke="#0a0704" stroke-width="1.1" fill="none"/>` +
      // когтистые руки
      '<g class="dd-arm-l" style="transform-origin:42px 70px;animation-duration:13.6s;animation-delay:-4.8s">' +
      limb('M42,70 L33,80', 4.5) + claws(30, 81) +
      '</g>' +
      '<g class="dd-arm-r" style="transform-origin:58px 70px;animation-duration:15.6s;animation-delay:-0.9s">' +
      limb('M58,70 L67,80', 4.5) + claws(64, 81) +
      '</g>',

    anaconda: () => '<g transform="translate(101,0) scale(-1,1)">' + sh(28, 42) +
      // виток на земле: замкнутое кольцо из толстого штриха
      `<path d="M58,126 Q66,116 52,111 Q34,106 24,114 Q16,122 28,129 Q44,136 58,131 Q66,127 58,126 Z" fill="none" stroke="#20160b" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M52,111 Q34,106 24,114 Q16,122 28,129" fill="none" stroke="#3f3018" stroke-width="2.2" stroke-linecap="round" opacity=".3"/>` +
      // полосы анаконды на витке (короткие, не выступают за контур)
      `<path d="M35,110 L38,114 M22,120 L26,123 M41,132 L43,128" stroke="#0d0906" stroke-width="2.4" stroke-linecap="round" opacity=".75"/>` +
      // поднимающееся тело: сужающаяся S-кривая (сегменты с убывающей шириной)
      `<path d="M48,116 Q34,110 36,98" fill="none" stroke="#20160b" stroke-width="13" stroke-linecap="round"/>` +
      `<path d="M36,98 Q38,86 50,82" fill="none" stroke="#20160b" stroke-width="11" stroke-linecap="round"/>` +
      `<path d="M50,82 Q62,78 58,66" fill="none" stroke="#20160b" stroke-width="8.5" stroke-linecap="round"/>` +
      `<path d="M58,66 Q54,57 62,50" fill="none" stroke="#20160b" stroke-width="6.5" stroke-linecap="round"/>` +
      // подсветка факела вдоль хребта
      `<path d="M48,116 Q34,110 36,98 Q38,86 50,82 Q62,78 58,66 Q54,57 62,50" fill="none" stroke="#3f3018" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>` +
      // узор анаконды: светлые оливковые пятна вдоль тела (читаются под факелом;
      // поперечные полосы-«решетка» выглядели как шнуровка — убраны) + тёмные вкрапления
      `<ellipse cx="37" cy="101" rx="3" ry="1.9" fill="#4a3a1c" opacity=".5" transform="rotate(-78 37 101)"/>` +
      `<ellipse cx="39" cy="90" rx="3.2" ry="2" fill="#4a3a1c" opacity=".5" transform="rotate(-70 39 90)"/>` +
      `<ellipse cx="45" cy="84" rx="3.2" ry="2" fill="#4a3a1c" opacity=".5" transform="rotate(-15 45 84)"/>` +
      `<ellipse cx="55" cy="80" rx="3" ry="1.9" fill="#4a3a1c" opacity=".5" transform="rotate(15 55 80)"/>` +
      `<ellipse cx="59" cy="70" rx="2.6" ry="1.7" fill="#4a3a1c" opacity=".5" transform="rotate(70 59 70)"/>` +
      `<ellipse cx="57" cy="60" rx="2.2" ry="1.5" fill="#4a3a1c" opacity=".45" transform="rotate(75 57 60)"/>` +
      `<ellipse cx="36" cy="108" rx="1.6" ry="1" fill="#0a0704" opacity=".7" transform="rotate(-78 36 108)"/>` +
      `<ellipse cx="42" cy="87" rx="1.7" ry="1.1" fill="#0a0704" opacity=".7" transform="rotate(-40 42 87)"/>` +
      `<ellipse cx="51" cy="82" rx="1.6" ry="1" fill="#0a0704" opacity=".7" transform="rotate(5 51 82)"/>` +
      `<ellipse cx="58" cy="74" rx="1.5" ry="1" fill="#0a0704" opacity=".7" transform="rotate(60 58 74)"/>` +
      // голова: клин, надбровье, линия рта, глаз с вертикальным зрачком, ноздря, язык
      '<g class="dd-head" style="transform-origin:62px 50px;animation-duration:15.6s;animation-delay:-5.4s">' +
      body2('M60,52 Q57,40 68,35 Q80,30 89,38 Q92,45 85,51 Q74,58 65,57 Z', '#20160b') +
      `<path d="M67,39 Q76,35 85,39" stroke="#0c0805" stroke-width="1.1" fill="none" opacity=".8"/>` +
      `<path d="M62,52 Q74,52 85,47" stroke="#0c0805" stroke-width="1.3" fill="none"/>` +
      `<path d="M70,48 Q74,50 78,49" stroke="#0c0805" stroke-width=".9" fill="none" opacity=".6"/>` +
      `<circle cx="88" cy="41" r=".9" fill="#0c0805"/>` +
      `<ellipse cx="77" cy="42.5" rx="2.6" ry="2" fill="#ffd05a" filter="url(#ddGlow)"/>` +
      `<path d="M77,40.8 L77,44.2" stroke="#1a0d05" stroke-width="1"/>` +
      `<path d="M89,45 L96,47 M96,47 l4,-2.6 M96,47 l4,2.6" stroke="#a03028" stroke-width="1.3" fill="none" stroke-linecap="round"/>` +
      rim('M68,35 Q80,30 89,38', .35) +
      '</g></g>',

    specter: () => sh(20, 50) +
      // призрачное саван — полупрозрачное
      `<g opacity="0.88">` +
      body2('M36,44 Q50,30 64,44 L70,96 Q66,104 62,98 L58,110 L54,100 L50,114 L46,100 L42,110 L38,98 Q34,104 30,96 Z', '#1a1620') +
      // капюшон и пустое лицо
      body2('M40,44 Q40,26 50,24 Q60,26 60,44 Q55,38 50,38 Q45,38 40,44 Z', '#141018') +
      `<ellipse cx="50" cy="44" rx="8" ry="9" fill="#0a080c"/>` +
      eye(46.5, 43, 1.6, '#9fd0ff') + eye(53.5, 43, 1.6, '#9fd0ff') +
      // вытянутая рука
      '<g class="dd-arm-r" style="transform-origin:62px 58px;animation-duration:18.4s;animation-delay:-7.2s">' +
      limb('M62,58 L76,66 L84,62', 5, '#1a1620') +
      `<path d="M84,62 l6,-2 M84,62 l6,2 M84,62 l5,4" stroke="#1a1620" stroke-width="2" stroke-linecap="round"/>` +
      '</g>' +
      `</g>` +
      rim('M64,44 L70,96', 0.3),

    erinni: () => sh(26) +
      // змеевидный хвост: кольцо на земле, подъём вдоль спины, жало на конце
      '<g class="dd-tail" style="transform-origin:44px 112px;animation-duration:12.8s;animation-delay:-4.2s">' +
      `<path d="M22,128 Q18,118 30,114 Q44,110 52,116 Q58,122 50,128 Q38,132 28,131 Q23,130 22,128 Z" fill="#1a140c"/>` +
      `<path d="M44,116 Q56,110 54,98 Q52,86 60,78" fill="none" stroke="#1a140c" stroke-width="10" stroke-linecap="round"/>` +
      `<path d="M44,116 Q56,110 54,98 Q52,86 60,78" fill="none" stroke="#241c10" stroke-width="5" stroke-linecap="round" opacity="0.5"/>` +
      `<path d="M50,112 l5,-3 M53,102 l5,-2 M55,90 l5,-3" stroke="#0e0a06" stroke-width="1.4" fill="none" opacity=".8"/>` +
      `<path d="M60,78 L66,66 L63,69 Z" fill="#241a10"/>` +
      `<path d="M60,78 L66,66" stroke="#8aff6a" stroke-width="1" opacity=".7" filter="url(#ddGlow)"/>` +
      '</g>' +
      // женский торс с талией
      body('M41,60 Q50,54 59,60 L60,74 Q57,86 55,94 Q50,98 45,94 Q43,86 40,74 Z') +
      `<path d="M44,68 Q50,72 56,68 M45,78 Q50,81 55,78" stroke="#0d0906" stroke-width="1.2" fill="none" opacity=".7"/>` +
      // insect wings — прозрачные, с жилкой
      '<g class="dd-wing-l" style="transform-origin:42px 58px;animation-duration:12.2s;animation-delay:-1.5s">' +
      `<path d="M42,58 Q28,40 34,28 Q42,36 46,52 Z" fill="#2a2014" opacity="0.8"/>` +
      `<path d="M42,58 Q30,42 35,30" stroke="#4a3a20" stroke-width=".9" fill="none"/>` +
      '</g>' +
      '<g class="dd-wing-r" style="transform-origin:58px 58px;animation-duration:12.2s;animation-delay:-1.5s">' +
      `<path d="M58,58 Q72,40 66,28 Q58,36 54,52 Z" fill="#2a2014" opacity="0.8"/>` +
      `<path d="M58,58 Q70,42 65,30" stroke="#4a3a20" stroke-width=".9" fill="none"/>` +
      '</g>' +
      // голова: женское лицо, длинные волосы, усики
      `<circle cx="50" cy="44" r="8" fill="#1a140c"/>` +
      hair('M43,42 Q38,52 40,62 M57,42 Q62,52 60,62', 2.4, '#160f08') +
      `<path d="M46,37 Q42,28 46,24 M54,37 Q58,28 54,24" stroke="#241a10" stroke-width="1.8" fill="none"/>` +
      eye(47, 43, 1.5, '#8aff6a') + eye(53, 43, 1.5, '#8aff6a') +
      `<path d="M47,48 Q50,50 53,48" stroke="#0a0704" stroke-width="1.1" fill="none"/>` +
      // руки с когтями
      '<g class="dd-arm-l" style="transform-origin:41px 64px;animation-duration:14.3s;animation-delay:-4.2s">' +
      limb('M41,64 L33,72', 4.5) + claws(30, 73) +
      '</g>' +
      '<g class="dd-arm-r" style="transform-origin:59px 64px;animation-duration:15.6s;animation-delay:-8.1s">' +
      limb('M59,64 L67,72', 4.5) + claws(64, 73) +
      '</g>',

    ghast: () => sh(26) +
      limb('M44,100 L40,118 L38,134', 6) + limb('M56,100 L60,118 L62,134', 6) +
      body('M38,58 Q50,50 62,58 L64,82 Q60,100 50,102 Q40,100 36,82 Z') +
      // бледная кожа
      `<path d="M38,58 Q50,50 62,58 L64,82 Q60,100 50,102 Q40,100 36,82 Z" fill="#241d16" opacity="0.9"/>` +
      '<g class="dd-arm-l" style="transform-origin:40px 64px;animation-duration:14.3s;animation-delay:-2.4s">' +
      limb('M40,64 L26,74 L20,88', 5) + claws(18, 88, '#c8b898') +
      '</g>' +
      '<g class="dd-arm-r" style="transform-origin:60px 64px;animation-duration:16.3s;animation-delay:-6.3s">' +
      limb('M60,64 L74,74 L80,88', 5) + claws(78, 88, '#c8b898') +
      '</g>' +
      `<ellipse cx="50" cy="40" rx="9" ry="11.5" fill="#2a2218"/>` +
      `<path d="M42,46 Q50,52 58,46" stroke="#0a0704" stroke-width="1.6" fill="none"/>` +
      `<path d="M44,48 l2,-3 M50,50 l0,-3.4 M56,48 l-2,-3" stroke="#d8c8a8" stroke-width="1.1"/>` +
      eye(46, 38, 1.5, '#e8f0a0') + eye(54, 38, 1.5, '#e8f0a0') +
      rim('M62,58 L64,82', 0.4),

    mummy: () => sh(28) +
      limb('M44,98 L42,118 L40,134', 8) + limb('M56,98 L58,118 L60,134', 8) +
      body('M36,56 Q50,48 64,56 L66,82 Q64,98 50,100 Q36,98 34,82 Z') +
      // бинты
      `<path d="M36,62 L64,66 M35,72 L65,70 M36,82 L64,84 M38,92 L62,90 M40,54 L44,100 M56,52 L52,100" stroke="#3a3020" stroke-width="2" opacity="0.8"/>` +
      // повязанная голова
      `<circle cx="50" cy="36" r="10" fill="#2a2418"/>` +
      `<path d="M41,32 L59,36 M41,40 L59,38" stroke="#3a3020" stroke-width="2"/>` +
      `<rect x="44" y="33" width="12" height="3" rx="1.4" fill="#0a0704"/>` +
      eye(47, 34.5, 1.1, '#a8d08a') + eye(53, 34.5, 1.1, '#a8d08a') +
      // поднятая проклятая рука + ленты
      '<g class="dd-arm-r" style="transform-origin:62px 60px;animation-duration:17.0s;animation-delay:-5.7s">' +
      limb('M62,60 L74,50 L80,40', 6.5) +
      `<path d="M78,44 Q86,52 82,62 M74,48 Q80,58 74,66" stroke="#3a3020" stroke-width="2" fill="none"/>` +
      '</g>' +
      '<g class="dd-arm-l" style="transform-origin:38px 60px;animation-duration:15.0s;animation-delay:-1.8s">' +
      limb('M38,60 L30,72', 6.5) +
      `<path d="M32,70 Q24,80 28,92" stroke="#3a3020" stroke-width="2" fill="none"/>` +
      '</g>' +
      rim('M64,56 L66,82', 0.4),

    basilisk: () => sh(32) +
      // хвост-спираль и длинное змеевидное тело
      `<path d="M14,124 Q8,116 16,110 Q26,104 34,110 Q40,116 34,122" fill="none" stroke="#1a1610" stroke-width="8" stroke-linecap="round"/>` +
      `<path d="M20,116 Q34,104 50,102 Q66,100 72,90 Q76,82 74,74" fill="none" stroke="#1a1610" stroke-width="12" stroke-linecap="round"/>` +
      `<path d="M20,116 Q34,104 50,102 Q66,100 72,90 Q76,82 74,74" fill="none" stroke="#242018" stroke-width="6" stroke-linecap="round" opacity="0.5"/>` +
      // брюшные щитки
      `<path d="M28,110 l5,-2 M38,105 l5,-1 M48,102 l5,-1 M58,98 l5,-2 M66,92 l4,-3 M71,84 l3,-3" stroke="#3a3428" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>` +
      // каменные пластины на спине — отсылка к каменному взгляду
      `<path d="M40,98 L46,92 L52,98 L46,102 Z M58,92 L63,87 L68,93 L63,97 Z" fill="#3a3f44" opacity=".85"/>` +
      `<path d="M40,98 L46,92 L52,98" stroke="#5a6168" stroke-width=".9" fill="none" opacity=".8"/>` +
      // четыре короткие ящерьи лапы с когтями
      limb('M34,106 L28,116 L26,126', 5) + limb('M46,108 L44,120 L42,130', 5) +
      limb('M58,108 L60,120 L62,130', 5) + limb('M68,102 L74,112 L76,124', 5) +
      claws(23, 126) + claws(39, 130) + claws(59, 130) + claws(73, 124) +
      // голова: маленький череп, каменный венец-шипы, глаз, раздвоенный язык
      '<g class="dd-head" style="transform-origin:74px 74px;animation-duration:13.6s;animation-delay:-3.6s">' +
      body2('M70,76 Q68,64 78,60 Q88,56 92,62 Q93,68 86,72 Q78,76 72,78 Z', '#1a1610') +
      `<path d="M74,62 L77,52 L80,60 L83,50 L86,59 L89,53 L90,62 Z" fill="#3a3f44"/>` +
      `<path d="M77,52 L80,60 M83,50 L86,59" stroke="#5a6168" stroke-width=".8" fill="none" opacity=".8"/>` +
      `<path d="M72,72 Q80,72 88,68" stroke="#0a0704" stroke-width="1.2" fill="none"/>` +
      `<path d="M84,68 l1,2.4 M87,66 l1,2.2" stroke="#d8cba8" stroke-width=".9" fill="none"/>` +
      `<path d="M91,64 l6,1.4 l-5,2 M96,65 l3,-1.6 M96,65 l3,1.6" stroke="#8a2a20" stroke-width="1.2" fill="none"/>` +
      eye(84, 63, 1.7, '#ff4a2a') +
      '</g>',

    troll: () => sh(40) +
      limb('M40,104 L36,120 L34,136', 10) + limb('M60,104 L64,120 L66,136', 10) +
      // горбатое туловище
      body('M28,64 Q50,44 72,64 L76,92 Q72,110 50,112 Q28,110 24,92 Z') +
      // бородавки
      `<circle cx="38" cy="80" r="2.4" fill="#241c12"/><circle cx="58" cy="72" r="2" fill="#241c12"/><circle cx="64" cy="92" r="2.6" fill="#241c12"/><circle cx="44" cy="98" r="1.8" fill="#241c12"/>` +
      // длинные руки почти до земли
      '<g class="dd-arm-l" style="transform-origin:30px 68px;animation-duration:16.3s;animation-delay:-7.5s">' +
      limb('M30,68 L20,88 L22,110', 8) + claws(20, 110, '#b8a888') +
      '</g>' +
      '<g class="dd-arm-r" style="transform-origin:70px 68px;animation-duration:17.7s;animation-delay:-3.0s">' +
      limb('M70,68 L80,88 L78,110', 8) + claws(78, 110, '#b8a888') +
      '</g>' +
      // большая голова с нижней челюстью
      `<ellipse cx="50" cy="46" rx="13" ry="12" fill="#1d1810"/>` +
      `<path d="M40,52 Q50,64 60,52 Q56,58 50,58 Q44,58 40,52 Z" fill="#161208"/>` +
      `<path d="M44,54 l1.6,-4 M50,56 l0,-4 M56,54 l-1.6,-4" stroke="#c8b898" stroke-width="1.6"/>` +
      eye(44, 42, 1.8, '#8fd06a') + eye(56, 42, 1.8, '#8fd06a') +
      rim('M72,64 L76,92', 0.45),

    fireelemental: () => sh(20, 50) +
      `<g class="dd-flame">` +
      // внешнее пламя
      `<path d="M50,10 Q58,30 68,42 Q80,58 76,80 Q84,96 74,112 Q66,128 50,132 Q34,128 26,112 Q16,96 24,80 Q20,58 32,42 Q42,30 50,10 Z" fill="#3a1408" opacity="0.9"/>` +
      `<path d="M50,30 Q56,44 64,54 Q72,68 68,84 Q74,98 64,110 Q56,122 50,124 Q44,122 36,110 Q26,98 32,84 Q28,68 36,54 Q44,44 50,30 Z" fill="#7a2c08"/>` +
      `<path d="M50,52 Q54,62 60,70 Q64,82 58,94 Q54,104 50,108 Q46,104 42,94 Q36,82 40,70 Q46,62 50,52 Z" fill="#c85a10"/>` +
      `<path d="M50,70 Q53,78 55,86 Q54,96 50,100 Q46,96 45,86 Q47,78 50,70 Z" fill="#f0a030"/>` +
      `</g>` +
      // угольки
      `<circle cx="30" cy="60" r="1.6" fill="#ff8a30" class="dd-ember"/><circle cx="72" cy="52" r="1.4" fill="#ff8a30" class="dd-ember2"/><circle cx="64" cy="100" r="1.6" fill="#ffb050" class="dd-ember"/><circle cx="36" cy="104" r="1.3" fill="#ffb050" class="dd-ember2"/>` +
      // глаза
      eye(45, 66, 2.2, '#fff0c0') + eye(55, 66, 2.2, '#fff0c0'),

    ogre: () => sh(38) +
      // жирные ноги с плоскими ступнями
      limb('M42,106 L40,122 L38,134', 10) + limb('M58,106 L60,122 L62,134', 10) +
      `<path d="M30,134 L42,134 M58,134 L70,134" stroke="#17110b" stroke-width="4.6" stroke-linecap="round"/>` +
      `<path d="M33,132 l0,-2 M37,132 l0,-2 M61,132 l0,-2 M66,132 l0,-2" stroke="#0e0a06" stroke-width="1.2" fill="none"/>` +
      // жирный торс: складки и пупок
      body('M30,62 Q50,50 70,62 Q78,84 70,104 Q50,114 30,104 Q22,84 30,62 Z') +
      `<path d="M36,80 Q50,88 64,80 M38,94 Q50,101 62,94" stroke="#0e0a06" stroke-width="1.6" fill="none"/>` +
      `<circle cx="50" cy="88" r="1.6" fill="#0e0a06"/>` +
      // набедренная повязка, пояс с пряжкой и сумкой
      body2('M40,100 L60,100 L62,116 Q50,120 38,116 Z', '#241a0e') +
      `<rect x="32" y="96" width="36" height="6" rx="3" fill="#3a2a14"/>` +
      buckle(50, 99, 6, 5) +
      `<rect x="62" y="100" width="9" height="9" rx="2" fill="#2c2012" stroke="#3a2c14" stroke-width="1"/>` +
      // шкура-наплечник с ремнём, строчкой и заклёпками
      body2('M28,58 Q34,48 46,52 L44,64 Q34,66 28,62 Z', '#2c2012') +
      `<path d="M30,60 L44,56" stroke="#3a2c14" stroke-width="2.2"/>` +
      stitch('M31,62 L43,58') +
      rivet(32, 58) + rivet(42, 54) +
      // маленькая голова: уши, морщина лба, клыки из нижней челюсти
      `<circle cx="50" cy="42" r="11" fill="#1d150d"/>` +
      `<path d="M39,40 L34,38 L39,44 Z M61,40 L66,38 L61,44 Z" fill="#1d150d"/>` +
      `<path d="M43,34 Q50,32 57,34" stroke="#0a0704" stroke-width="1.1" fill="none"/>` +
      eye(45, 40, 1.5, '#ffb066') + eye(55, 40, 1.5, '#ffb066') +
      `<path d="M43,48 Q50,52 57,48" stroke="#0a0704" stroke-width="1.5" fill="none"/>` +
      `<path d="M45,49 l-1,-4 M55,49 l1,-4" stroke="#d8cba8" stroke-width="2.2" stroke-linecap="round"/>` +
      // дубища: толстая, с шипами и обмоткой у рукояти
      '<g class="dd-arm-r" style="transform-origin:68px 66px;animation-duration:15.6s;animation-delay:-4.8s">' +
      limb('M68,66 L80,56 L86,46', 8) +
      `<path d="M82,50 Q76,32 88,24 Q99,22 99,36 Q97,48 88,52 Z" fill="#241a10"/>` +
      `<path d="M82,50 Q76,32 88,24" stroke="#3a2c18" stroke-width="1.4" fill="none"/>` +
      `<circle cx="88" cy="32" r="2.2" fill="#3a2c18"/><circle cx="94" cy="38" r="2" fill="#3a2c18"/><circle cx="89" cy="45" r="1.8" fill="#3a2c18"/>` +
      `<path d="M81,48 l5,3 M83,44 l5,3" stroke="#33240f" stroke-width="2" fill="none"/>` +
      '</g>' +
      // левая рука — кулак с обмоткой
      '<g class="dd-arm-l" style="transform-origin:32px 66px;animation-duration:17.0s;animation-delay:-0.9s">' +
      limb('M32,66 L24,80', 8) +
      `<path d="M20,82 Q18,88 22,92 Q28,94 30,88 Q30,82 26,80 Z" fill="#17110b"/>` +
      `<path d="M21,84 l8,4 M20,88 l8,4" stroke="#33240f" stroke-width="1.4" fill="none"/>` +
      '</g>' +
      rim('M70,62 Q78,84 70,104', 0.45),

    werewolf: () => sh(32) +
      // digitigrade legs
      limb('M42,98 L36,112 L42,124 L38,134', 8) + limb('M58,98 L64,112 L58,124 L62,134', 8) +
      // пригнутое волчье тело с щетиной
      body('M32,60 Q50,48 68,60 L72,84 Q68,102 50,104 Q32,102 28,84 Z') +
      `<path d="M36,58 L40,50 L44,58 L48,48 L52,58 L56,48 L60,58 L64,52" stroke="#17110b" stroke-width="2.4" fill="none"/>` +
      // волчья голова
      body2('M38,44 Q38,30 50,28 Q62,30 62,44 Q62,52 54,54 L46,54 Q38,52 38,44 Z', '#1a140c') +
      `<path d="M42,30 L38,18 L48,26 Z M58,30 L62,18 L52,26 Z" fill="#1a140c"/>` +
      `<path d="M46,50 L54,50 L50,56 Z" fill="#0a0704"/>` +
      `<path d="M46,52 l1.6,3 M50,53 l0,3.4 M54,52 l-1.6,3" stroke="#d8cba8" stroke-width="1.3"/>` +
      eye(44, 40, 1.7, '#ffd05a') + eye(56, 40, 1.7, '#ffd05a') +
      // руки с когтями
      '<g class="dd-arm-l" style="transform-origin:34px 64px;animation-duration:12.9s;animation-delay:-2.1s">' +
      limb('M34,64 L24,78 L22,92', 7) + claws(20, 92) +
      '</g>' +
      '<g class="dd-arm-r" style="transform-origin:66px 64px;animation-duration:14.3s;animation-delay:-6.0s">' +
      limb('M66,64 L76,78 L78,92', 7) + claws(76, 92) +
      '</g>' +
      rim('M68,60 L72,84', 0.45),

    dragon: () => sh(44, 50) +
      // задние лапы и хвост
      limb('M30,104 L26,118 L22,130', 7) + limb('M64,104 L70,118 L74,130', 7) +
      `<path d="M70,100 Q88,104 92,92 Q94,82 88,78" fill="none" stroke="#1a2026" stroke-width="8" stroke-linecap="round"/>` +
      // туловище
      body2('M26,84 Q28,66 50,64 Q72,62 74,84 Q74,100 50,104 Q26,102 26,84 Z', '#1a2026') +
      // крылья
      '<g class="dd-wing-l" style="transform-origin:40px 66px;animation-duration:19.7s;animation-delay:-3.9s">' +
      body2('M40,66 Q28,40 8,34 Q18,44 12,54 Q24,52 20,64 Q32,60 40,72 Z', '#141a20') +
      `<path d="M40,66 Q26,44 10,36" stroke="#2a3a48" stroke-width="1.2" fill="none"/>` +
      '</g>' +
      '<g class="dd-wing-r" style="transform-origin:60px 66px;animation-duration:19.7s;animation-delay:-3.9s">' +
      body2('M60,66 Q72,40 92,34 Q82,44 88,54 Q76,52 80,64 Q68,60 60,72 Z', '#141a20') +
      `<path d="M60,66 Q74,44 90,36" stroke="#2a3a48" stroke-width="1.2" fill="none"/>` +
      '</g>' +
      // шея и голова
      `<path d="M40,68 Q34,50 40,38 Q44,28 52,26" fill="none" stroke="#1a2026" stroke-width="10" stroke-linecap="round"/>` +
      body2('M46,30 Q44,20 54,18 Q66,16 68,24 Q68,32 58,34 Q50,36 46,30 Z', '#1a2026') +
      `<path d="M50,18 L46,8 L54,14 Z M60,16 L60,6 L64,14 Z" fill="#141a20"/>` +
      `<path d="M64,26 L74,28 L64,32 Z" fill="#141a20"/>` +
      eye(58, 24, 1.8, '#bfe8ff') +
      // передние лапы
      limb('M36,92 L32,108 L30,124', 6) + limb('M58,92 L62,108 L64,124', 6) +
      rim('M74,84 Q74,100 50,104', 0.4, '#5a8aaa') + rim('M46,30 Q50,22 58,20', 0.5, '#5a8aaa'),

    firegiant: () => sh(44, 50) +
      limb('M42,104 L40,122 L38,138', 11) + limb('M58,104 L60,122 L62,138', 11) +
      // могучий торс
      body('M28,58 Q50,44 72,58 L78,86 Q74,106 50,110 Q26,106 22,86 Z') +
      `<circle cx="30" cy="60" r="9" fill="#241a10"/><circle cx="70" cy="60" r="9" fill="#241a10"/>` +
      `<rect x="34" y="92" width="32" height="6" rx="3" fill="#3a2a14"/>` +
      // голова в рогатом шлеме
      `<circle cx="50" cy="34" r="11" fill="#1d150d"/>` +
      `<path d="M40,28 Q36,16 42,12 M60,28 Q64,16 58,12" stroke="#241a10" stroke-width="3" fill="none"/>` +
      `<rect x="42" y="32" width="16" height="3.6" rx="1.6" fill="#0a0704"/>` +
      eye(46, 33.5, 1.2, '#ff8a30') + eye(54, 33.5, 1.2, '#ff8a30') +
      // пылающий меч
      '<g class="dd-arm-r" style="transform-origin:70px 64px;animation-duration:16.3s;animation-delay:-6.9s">' +
      limb('M70,64 L82,54 L86,44', 8) +
      swordAt(82, 44, 17, 36, 2) +
      `<g class="dd-flame"><path d="M88,12 Q94,4 92,-2 Q98,6 96,14 Z" fill="#c85a10" opacity="0.9"/><path d="M80,36 Q86,28 84,22 Q90,30 86,38 Z" fill="#c85a10" opacity="0.8"/></g>` +
      '</g>' +
      '<g class="dd-arm-l" style="transform-origin:30px 64px;animation-duration:18.4s;animation-delay:-3.3s">' +
      limb('M30,64 L20,78 L18,92', 8) +
      '</g>' +
      rim('M72,58 L78,86', 0.5) + rim('M50,44 Q62,48 68,56', 0.4),

    // ═══ ЗАБЕСТИАРИЙ 11+ (v=20261213a): демоны, дьяволы, нежить ═══

    vrock: () => sh(36) +
      // тонкие ноги
      limb('M44,100 L42,118 L40,134', 6) + limb('M56,100 L58,118 L60,134', 6) +
      `<path d="M35,134 L44,134 M56,134 L65,134" stroke="#241a10" stroke-width="3" stroke-linecap="round"/>` +
      // худой торс
      body('M38,56 Q50,50 62,56 L64,80 Q60,100 50,102 Q40,100 36,80 Z') +
      // воротник-юбка
      body2('M38,54 L42,46 L46,54 L50,45 L54,54 L58,46 L62,54 Z', '#3a2438') +
      // крылья летучей мыши
      '<g class="dd-wing-l" style="transform-origin:40px 58px;animation-duration:16.3s;animation-delay:-4.2s">' +
      body2('M40,58 Q22,44 12,50 Q20,54 16,62 Q26,58 22,68 Q32,62 30,72 Q36,66 40,70 Z', '#241a26') +
      '</g>' +
      '<g class="dd-wing-r" style="transform-origin:60px 58px;animation-duration:16.3s;animation-delay:-4.2s">' +
      body2('M60,58 Q78,44 88,50 Q80,54 84,62 Q74,58 78,68 Q68,62 70,72 Q64,66 60,70 Z', '#241a26') +
      '</g>' +
      // голова: острые уши, рожки, ухмылка с иглами
      `<circle cx="50" cy="38" r="9" fill="#1a141e"/>` +
      `<path d="M42,34 L34,26 L43,30 Z M58,34 L66,26 L57,30 Z" fill="#1a141e"/>` +
      `<path d="M45,30 Q43,22 46,18 M55,30 Q57,22 54,18" stroke="#241a10" stroke-width="2" fill="none"/>` +
      `<path d="M44,43 Q50,47 56,43" stroke="#0a0704" stroke-width="1.5" fill="none"/>` +
      `<path d="M45,44 l1.6,-2.6 M50,45.4 l0,-2.8 M55,44 l-1.6,-2.6" stroke="#d8cba8" stroke-width="1"/>` +
      eye(46.5, 37, 1.5, '#d06aff') + eye(53.5, 37, 1.5, '#d06aff') +
      // когтистые руки
      '<g class="dd-arm-l" style="transform-origin:40px 60px;animation-duration:14.3s;animation-delay:-5.4s">' +
      limb('M40,60 L30,72 L26,84', 5) + claws(23, 84, '#b8a0c8') +
      '</g>' +
      '<g class="dd-arm-r" style="transform-origin:60px 60px;animation-duration:15.6s;animation-delay:-1.8s">' +
      limb('M60,60 L70,72 L74,84', 5) + claws(72, 84, '#b8a0c8') +
      '</g>' +
      rim('M62,56 L64,80', 0.5),

    hezrou: () => sh(40) +
      // короткие лапы с перепончатыми пальцами
      limb('M40,108 L36,124 L34,134', 9, '#20281a') + limb('M60,108 L64,124 L66,134', 9, '#20281a') +
      `<path d="M28,134 L42,134 M58,134 L72,134" stroke="#20281a" stroke-width="4.4" stroke-linecap="round"/>` +
      // раздутое тело
      body2('M30,64 Q50,50 70,64 Q76,88 68,108 Q50,118 32,108 Q24,88 30,64 Z', '#232a1a') +
      // бородавки
      `<circle cx="36" cy="76" r="2.2" fill="#2c3422"/><circle cx="62" cy="70" r="2" fill="#2c3422"/><circle cx="44" cy="96" r="2.4" fill="#2c3422"/><circle cx="60" cy="94" r="1.8" fill="#2c3422"/><circle cx="50" cy="80" r="1.6" fill="#2c3422"/>` +
      // широкая жабья пасть
      `<path d="M34,86 Q50,96 66,86" stroke="#0a0704" stroke-width="2.2" fill="none"/>` +
      `<path d="M36,88 l2,3 M44,91 l0,3.4 M56,91 l0,3.4 M64,88 l-2,3" stroke="#c8b898" stroke-width="1.1"/>` +
      // крошечные глаза на макушке + рожки
      `<circle cx="42" cy="58" r="4.4" fill="#1c2416"/><circle cx="58" cy="58" r="4.4" fill="#1c2416"/>` +
      eye(42, 57, 1.6, '#ffb03a') + eye(58, 57, 1.6, '#ffb03a') +
      `<path d="M36,52 Q34,44 38,42 M64,52 Q66,44 62,42" stroke="#20281a" stroke-width="2.4" fill="none"/>` +
      // толстые руки
      '<g class="dd-arm-l" style="transform-origin:32px 70px;animation-duration:15.0s;animation-delay:-6.6s">' +
      limb('M32,70 L22,82 L20,94', 7, '#20281a') + claws(17, 94, '#a8b088') +
      '</g>' +
      '<g class="dd-arm-r" style="transform-origin:68px 70px;animation-duration:16.3s;animation-delay:-2.7s">' +
      limb('M68,70 L78,82 L80,94', 7, '#20281a') + claws(78, 94, '#a8b088') +
      '</g>' +
      rim('M70,64 Q76,88 68,108', 0.45),

    cornugon: () => sh(38) +
      // ноги с копытами
      limb('M43,100 L40,118 L38,132', 8) + limb('M57,100 L60,118 L62,132', 8) +
      `<path d="M33,132 L43,132 L42,136 L33,136 Z M57,132 L67,132 L67,136 L58,136 Z" fill="#17110b"/>` +
      // мускулистый торс
      body('M34,54 Q50,46 66,54 L70,78 Q66,98 50,102 Q34,98 30,78 Z') +
      `<path d="M40,64 Q50,70 60,64 M41,74 Q50,80 59,74" stroke="#0d0906" stroke-width="1.4" fill="none"/>` +
      // голова с отведёнными назад рогами
      `<circle cx="50" cy="36" r="9.5" fill="#1d130c"/>` +
      `<path d="M43,30 Q36,20 38,12 Q42,20 46,27 Z M57,30 Q64,20 62,12 Q58,20 54,27 Z" fill="#241a10"/>` +
      `<path d="M44,42 Q50,45 56,42" stroke="#0a0704" stroke-width="1.6" fill="none"/>` +
      `<path d="M45,43 l1.4,-2.4 M55,43 l-1.4,-2.4" stroke="#d8cba8" stroke-width="1"/>` +
      eye(46.5, 35, 1.4, '#ff5a3a') + eye(53.5, 35, 1.4, '#ff5a3a') +
      // левая рука — кулак
      '<g class="dd-arm-l" style="transform-origin:34px 60px;animation-duration:14.3s;animation-delay:-3.9s">' +
      limb('M34,60 L24,72 L22,84', 6.5) + `<circle cx="21" cy="88" r="4.4" fill="#17110b"/>` +
      '</g>' +
      // правая рука — клешня
      '<g class="dd-arm-r" style="transform-origin:66px 60px;animation-duration:17.0s;animation-delay:-7.5s">' +
      limb('M66,60 L78,68 L84,64', 6.5) +
      body2('M82,58 Q94,52 96,60 Q90,62 88,66 Q94,68 92,74 Q84,74 80,66 Z', '#2c1c12') +
      `<path d="M84,60 Q90,57 93,60" stroke="#0d0906" stroke-width="1.2" fill="none"/>` +
      '</g>' +
      rim('M66,54 L70,78', 0.5),

    glabrezu: () => sh(44) +
      // толстые ноги
      limb('M42,104 L38,122 L36,134', 10) + limb('M58,104 L62,122 L64,134', 10) +
      // массивный сгорбленный торс
      body('M30,52 Q50,40 70,52 L74,82 Q70,104 50,108 Q30,104 26,82 Z') +
      // брюшные пластины
      `<path d="M38,72 Q50,78 62,72 M37,84 Q50,90 63,84 M39,96 Q50,101 61,96" stroke="#0d0906" stroke-width="1.5" fill="none"/>` +
      // маленькая голова со щупальцами
      `<circle cx="50" cy="36" r="8" fill="#1c1626"/>` +
      `<path d="M44,42 Q42,50 44,54 M50,44 Q50,52 50,56 M56,42 Q58,50 56,54" stroke="#241c30" stroke-width="2.2" fill="none" stroke-linecap="round"/>` +
      `<path d="M44,30 Q40,22 43,16 M56,30 Q60,22 57,16" stroke="#241a10" stroke-width="2" fill="none"/>` +
      eye(46.5, 35, 1.4, '#c89aff') + eye(53.5, 35, 1.4, '#c89aff') +
      // крылья
      '<g class="dd-wing-l" style="transform-origin:32px 54px;animation-duration:17.7s;animation-delay:-5.1s">' +
      body2('M32,54 Q16,42 8,48 Q16,52 12,60 Q22,56 18,66 Q28,60 32,66 Z', '#241c30') +
      '</g>' +
      '<g class="dd-wing-r" style="transform-origin:68px 54px;animation-duration:17.7s;animation-delay:-5.1s">' +
      body2('M68,54 Q84,42 92,48 Q84,52 88,60 Q78,56 82,66 Q72,60 68,66 Z', '#241c30') +
      '</g>' +
      // верхние руки — когти
      '<g class="dd-arm-l" style="transform-origin:32px 58px;animation-duration:15.0s;animation-delay:-2.4s">' +
      limb('M32,58 L20,68 L16,80', 6.5) + claws(13, 80, '#a898c8') +
      '</g>' +
      '<g class="dd-arm-r" style="transform-origin:68px 58px;animation-duration:16.3s;animation-delay:-8.1s">' +
      limb('M68,58 L80,68 L84,80', 6.5) + claws(82, 80, '#a898c8') +
      '</g>' +
      // нижние руки — клешни
      '<g class="dd-arm-l" style="transform-origin:30px 76px;animation-duration:18.4s;animation-delay:-6.0s">' +
      limb('M30,76 L18,86 L15,95', 6) +
      body2('M15,95 Q5,91 4,99 Q10,99 13,103 Q8,107 12,111 Q19,106 19,99 Z', '#241c30') +
      '</g>' +
      '<g class="dd-arm-r" style="transform-origin:70px 76px;animation-duration:18.4s;animation-delay:-6.0s">' +
      limb('M70,76 L82,86 L85,95', 6) +
      body2('M85,95 Q95,91 96,99 Q90,99 87,103 Q92,107 88,111 Q81,106 81,99 Z', '#241c30') +
      '</g>' +
      rim('M70,52 L74,82', 0.5),

    nalfeshnee: () => sh(46) +
      // толстые ноги с копытами
      limb('M40,106 L36,122 L34,134', 11) + limb('M60,106 L64,122 L66,134', 11) +
      `<path d="M29,134 L40,134 M60,134 L71,134" stroke="#17110b" stroke-width="5" stroke-linecap="round"/>` +
      // огромный живот
      body2('M26,60 Q50,44 74,60 Q82,86 72,108 Q50,120 28,108 Q18,86 26,60 Z', '#2c1810') +
      `<path d="M36,84 Q50,92 64,84 M38,96 Q50,103 62,96" stroke="#1a0e08" stroke-width="1.6" fill="none"/>` +
      // крылья летучей мыши
      '<g class="dd-wing-l" style="transform-origin:30px 58px;animation-duration:18.4s;animation-delay:-3.3s">' +
      body2('M30,58 Q12,44 4,52 Q12,56 8,64 Q18,60 14,70 Q24,64 30,70 Z', '#241208') +
      '</g>' +
      '<g class="dd-wing-r" style="transform-origin:70px 58px;animation-duration:18.4s;animation-delay:-3.3s">' +
      body2('M70,58 Q88,44 96,52 Q88,56 92,64 Q82,60 86,70 Q76,64 70,70 Z', '#241208') +
      '</g>' +
      // тяжёлая голова с клыками-бивнями
      `<circle cx="50" cy="42" r="10" fill="#241208"/>` +
      `<path d="M42,48 Q40,56 44,58 M58,48 Q60,56 56,58" stroke="#d8cba8" stroke-width="2.6" fill="none" stroke-linecap="round"/>` +
      `<path d="M43,50 Q50,54 57,50" stroke="#0a0704" stroke-width="1.8" fill="none"/>` +
      `<path d="M44,34 Q40,28 42,24 M56,34 Q60,28 58,24" stroke="#241208" stroke-width="2.2" fill="none"/>` +
      eye(46, 40, 1.3, '#ff7a3a') + eye(54, 40, 1.3, '#ff7a3a') +
      // короткие руки
      '<g class="dd-arm-l" style="transform-origin:30px 66px;animation-duration:15.6s;animation-delay:-4.5s">' +
      limb('M30,66 L20,78 L18,90', 7.5) + claws(15, 90, '#b8a088') +
      '</g>' +
      '<g class="dd-arm-r" style="transform-origin:70px 66px;animation-duration:17.0s;animation-delay:-9.0s">' +
      limb('M70,66 L80,78 L82,90', 7.5) + claws(80, 90, '#b8a088') +
      '</g>' +
      rim('M74,60 Q82,86 72,108', 0.45),

    icedevil: () => sh(38) +
      // худые ноги
      limb('M44,100 L42,118 L40,134', 6.5, '#22323c') + limb('M56,100 L58,118 L60,134', 6.5, '#22323c') +
      // морозный хвост с ледяным жалом
      '<g class="dd-tail" style="transform-origin:56px 100px;animation-duration:12.6s;animation-delay:-4.8s">' +
      `<path d="M56,100 Q70,110 78,104 Q86,98 84,90" fill="none" stroke="#22323c" stroke-width="4" stroke-linecap="round"/>` +
      `<path d="M84,90 l4,-6 M84,90 l-1,-7" stroke="#7ab8d0" stroke-width="1.6" stroke-linecap="round"/>` +
      '</g>' +
      // стройный торс
      body2('M38,56 Q50,48 62,56 L64,80 Q60,100 50,102 Q40,100 36,80 Z', '#243440') +
      // ледяные шпоры на плечах и спине
      `<path d="M38,58 L32,48 L40,54 Z M62,58 L68,48 L60,54 Z M44,52 L42,42 L48,50 Z M56,52 L58,42 L52,50 Z" fill="#3a5a6a"/>` +
      `<path d="M40,60 L34,50 M60,60 L66,50" stroke="#7ab8d0" stroke-width="1" opacity=".7"/>` +
      // голова с поднятыми рогами
      `<circle cx="50" cy="38" r="9" fill="#1e2c36"/>` +
      `<path d="M44,32 Q40,22 44,14 Q46,24 47,30 Z M56,32 Q60,22 56,14 Q54,24 53,30 Z" fill="#3a5a6a"/>` +
      `<path d="M45,43 Q50,46 55,43" stroke="#0a0704" stroke-width="1.5" fill="none"/>` +
      eye(46.5, 37, 1.4, '#9fd0ff') + eye(53.5, 37, 1.4, '#9fd0ff') +
      // руки с ледяными когтями
      '<g class="dd-arm-l" style="transform-origin:38px 60px;animation-duration:14.3s;animation-delay:-6.9s">' +
      limb('M38,60 L28,72 L26,84', 5.5, '#22323c') + claws(23, 84, '#a8d8ea') +
      '</g>' +
      '<g class="dd-arm-r" style="transform-origin:62px 60px;animation-duration:15.6s;animation-delay:-2.1s">' +
      limb('M62,60 L72,72 L74,84', 5.5, '#22323c') + claws(72, 84, '#a8d8ea') +
      '</g>' +
      // морозное дыхание
      `<circle cx="50" cy="48" r="1.6" fill="#aae0f0" class="dd-ember"/><circle cx="56" cy="46" r="1.2" fill="#8ad0e0" class="dd-ember2"/>` +
      rim('M62,56 L64,80', 0.4),

    marilith: () => sh(40) +
      // змеевидный свернутый хвост
      `<path d="M18,132 Q40,126 34,114 Q28,102 48,98 Q66,94 58,84" fill="none" stroke="#1a2426" stroke-width="13" stroke-linecap="round"/>` +
      `<path d="M18,132 Q40,126 34,114 Q28,102 48,98 Q66,94 58,84" fill="none" stroke="#243230" stroke-width="7" stroke-linecap="round" opacity="0.5"/>` +
      `<path d="M30,122 l6,-4 M34,108 l6,-3 M46,100 l6,-2" stroke="#0e1412" stroke-width="2" stroke-linecap="round"/>` +
      // торс
      body2('M40,54 Q50,48 60,54 L62,78 Q58,94 50,96 Q42,94 38,78 Z', '#1e2a28') +
      `<path d="M42,64 Q50,68 58,64 M43,74 Q50,78 57,74" stroke="#0e1412" stroke-width="1.3" fill="none"/>` +
      // голова с маленькими рогами
      `<circle cx="50" cy="38" r="8.5" fill="#1a2426"/>` +
      `<path d="M44,32 Q42,24 45,20 M56,32 Q58,24 55,20" stroke="#241a10" stroke-width="1.8" fill="none"/>` +
      `<path d="M44,43 Q50,46 56,43" stroke="#0a0704" stroke-width="1.5" fill="none"/>` +
      eye(46.5, 37, 1.4, '#6affc8') + eye(53.5, 37, 1.4, '#6affc8') +
      // шесть рук с клинками
      '<g class="dd-arm-l" style="transform-origin:40px 58px;animation-duration:13.6s;animation-delay:-3.0s">' +
      limb('M40,58 L28,64 L22,58', 4.5) + swordAt(22, 58, -60, 15, 1.1) +
      '</g>' +
      '<g class="dd-arm-l" style="transform-origin:39px 68px;animation-duration:14.3s;animation-delay:-7.2s">' +
      limb('M39,68 L26,76 L20,74', 4.5) + swordAt(20, 74, -82, 14, 1.1) +
      '</g>' +
      '<g class="dd-arm-l" style="transform-origin:40px 78px;animation-duration:15.0s;animation-delay:-1.8s">' +
      limb('M40,78 L30,90 L24,92', 4.5) + swordAt(24, 92, -105, 15, 1.1) +
      '</g>' +
      '<g class="dd-arm-r" style="transform-origin:60px 58px;animation-duration:13.6s;animation-delay:-5.4s">' +
      limb('M60,58 L72,64 L78,58', 4.5) + swordAt(78, 58, 60, 15, 1.1) +
      '</g>' +
      '<g class="dd-arm-r" style="transform-origin:61px 68px;animation-duration:14.3s;animation-delay:-9.6s">' +
      limb('M61,68 L74,76 L80,74', 4.5) + swordAt(80, 74, 82, 14, 1.1) +
      '</g>' +
      '<g class="dd-arm-r" style="transform-origin:60px 78px;animation-duration:15.0s;animation-delay:-4.2s">' +
      limb('M60,78 L70,90 L76,92', 4.5) + swordAt(76, 92, 105, 15, 1.1) +
      '</g>' +
      rim('M60,54 L62,78', 0.4),

    deathknight: () => sh(38) +
      // рваный плащ
      body2('M34,50 Q28,80 30,110 L36,102 L40,112 L44,100 L46,54 Z', '#1a1214') +
      body2('M66,50 Q72,80 70,110 L64,102 L60,112 L56,100 L54,54 Z', '#1a1214') +
      // ноги в латах
      limb('M44,98 L42,118 L40,134', 8.5, '#14100e') + limb('M56,98 L58,118 L60,134', 8.5, '#14100e') +
      `<path d="M35,130 L46,130 L46,136 L34,136 Z M54,130 L66,130 L67,136 L54,136 Z" fill="#14100e"/>` +
      // доспех с пряжкой-черепом
      body('M35,52 Q50,44 65,52 L68,76 Q66,96 50,98 Q34,96 32,76 Z') +
      `<circle cx="50" cy="70" r="4.6" fill="#1d1712"/>` +
      `<circle cx="48.2" cy="69" r="1" fill="#0a0704"/><circle cx="51.8" cy="69" r="1" fill="#0a0704"/>` +
      `<path d="M47,73 l6,0" stroke="#0a0704" stroke-width="1.2"/>` +
      `<circle cx="35" cy="54" r="7.5" fill="#1a1512"/><circle cx="65" cy="54" r="7.5" fill="#1a1512"/>` +
      // шлем с рогами
      `<circle cx="50" cy="32" r="10" fill="#171310"/>` +
      `<path d="M42,26 Q36,16 40,8 Q43,17 45,24 Z M58,26 Q64,16 60,8 Q57,17 55,24 Z" fill="#1d1712"/>` +
      `<rect x="42" y="30" width="16" height="3.6" rx="1.6" fill="#0a0704"/>` +
      eye(46, 31.5, 1.2, '#8aff9a') + eye(54, 31.5, 1.2, '#8aff9a') +
      // двуручный меч
      '<g class="dd-arm-r" style="transform-origin:64px 58px;animation-duration:17.0s;animation-delay:-4.8s">' +
      limb('M64,58 L74,50 L78,42', 6.5, '#14100e') +
      blade('M74,42 L82,42 L86,10 L80,0 L74,10 Z') +
      `<path d="M80.5,6 L81.5,38" stroke="#9fffb0" stroke-width=".7" opacity=".5"/>` +
      '</g>' +
      // щит с руной
      '<g class="dd-arm-l" style="transform-origin:36px 58px;animation-duration:15.6s;animation-delay:-8.4s">' +
      limb('M36,58 L27,66', 6.5, '#14100e') +
      body2('M17,58 Q28,52 34,62 Q35,82 25,94 Q15,84 15,66 Z', '#1a1512') +
      `<path d="M21,62 Q28,58 31,64" stroke="#3a3428" stroke-width="1.3" fill="none"/>` +
      `<circle cx="25" cy="72" r="3.6" fill="none" stroke="#5a8a5a" stroke-width="1.1" filter="url(#ddGlow)"/>` +
      '</g>' +
      // огоньки душ
      `<circle cx="30" cy="96" r="1.4" fill="#8aff9a" class="dd-ember"/><circle cx="72" cy="88" r="1.2" fill="#8aff9a" class="dd-ember2"/>` +
      rim('M65,52 L68,76', 0.4),

    pitfiend: () => sh(46) +
      // длинный хвост с жалом
      '<g class="dd-tail" style="transform-origin:58px 104px;animation-duration:12.6s;animation-delay:-6.3s">' +
      `<path d="M58,104 Q76,116 86,108 Q94,100 90,88" fill="none" stroke="#241010" stroke-width="5" stroke-linecap="round"/>` +
      `<path d="M90,88 l6,-4 M90,88 l0,-7 M90,88 l-5,-5" stroke="#3a1810" stroke-width="1.8" stroke-linecap="round"/>` +
      '</g>' +
      // могучие ноги с копытами
      limb('M42,102 L38,120 L36,134', 10) + limb('M58,102 L62,120 L64,134', 10) +
      `<path d="M31,134 L42,134 M58,134 L69,134" stroke="#17110b" stroke-width="4.6" stroke-linecap="round"/>` +
      // огромный торс
      body2('M30,52 Q50,40 70,52 L76,82 Q72,104 50,108 Q28,104 24,82 Z', '#2a1210') +
      `<path d="M38,66 Q50,72 62,66 M39,78 Q50,84 61,78" stroke="#1a0a08" stroke-width="1.5" fill="none"/>` +
      // огненная грива
      `<g class="dd-flame">` +
      `<path d="M36,44 Q32,32 38,26 Q38,34 42,38 Q42,26 48,20 Q46,30 50,36 Q52,24 58,18 Q56,30 58,38 Q62,30 64,26 Q64,36 60,44 Z" fill="#7a2c08" opacity="0.9"/>` +
      `</g>` +
      // крылья летучей мыши
      '<g class="dd-wing-l" style="transform-origin:32px 54px;animation-duration:18.4s;animation-delay:-2.7s">' +
      body2('M32,54 Q12,36 2,44 Q12,50 6,60 Q18,54 14,66 Q26,58 32,66 Z', '#241012') +
      '</g>' +
      '<g class="dd-wing-r" style="transform-origin:68px 54px;animation-duration:18.4s;animation-delay:-2.7s">' +
      body2('M68,54 Q88,36 98,44 Q88,50 94,60 Q82,54 86,66 Q74,58 68,66 Z', '#241012') +
      '</g>' +
      // голова с венцом рогов
      `<circle cx="50" cy="40" r="9.5" fill="#20100e"/>` +
      `<path d="M43,33 Q38,22 42,14 Q45,23 46,30 Z M57,33 Q62,22 58,14 Q55,23 54,30 Z" fill="#2a1210"/>` +
      `<path d="M44,46 Q50,50 56,46" stroke="#0a0704" stroke-width="1.7" fill="none"/>` +
      `<path d="M45,47 l1.5,-2.6 M50,48.4 l0,-2.8 M55,47 l-1.5,-2.6" stroke="#d8cba8" stroke-width="1"/>` +
      eye(46.5, 39, 1.5, '#ff4a2a') + eye(53.5, 39, 1.5, '#ff4a2a') +
      // когтистые руки
      '<g class="dd-arm-l" style="transform-origin:30px 58px;animation-duration:15.6s;animation-delay:-5.1s">' +
      limb('M30,58 L18,70 L14,84', 7) + claws(11, 84, '#c8a088') +
      '</g>' +
      '<g class="dd-arm-r" style="transform-origin:70px 58px;animation-duration:17.0s;animation-delay:-9.3s">' +
      limb('M70,58 L82,70 L86,84', 7) + claws(84, 84, '#c8a088') +
      '</g>' +
      // угли Бездны
      `<circle cx="38" cy="30" r="1.4" fill="#ff8a30" class="dd-ember"/><circle cx="62" cy="26" r="1.2" fill="#ff8a30" class="dd-ember2"/>` +
      rim('M70,52 L76,82', 0.45),

    // ─── Классовые враги (v=20261214l — см. CLASS_ENEMIES в data.js) ───
    // Падальщик (добыча плута): горбастый падальщик — тёмный силуэт, янтарные глаза
    padalshchik: () => sh(26) +
      // тонкие лапы
      limb('M42,98 L38,118 L36,133', 5) + limb('M58,98 L62,118 L64,133', 5) +
      // горбастая спина
      body2('M32,66 Q50,50 68,66 L72,90 Q50,104 28,90 Z', '#1c1410') +
      fold('M38,74 Q50,80 62,74 M40,84 Q50,90 60,84', 0.6) +
      // опущенная голова с рылом
      `<circle cx="50" cy="58" r="8" fill="#171009"/>` +
      `<path d="M43,60 L34,67 L44,64 Z" fill="#171009"/>` +
      eye(46, 56, 1.4, '#ffb03a') + eye(53.5, 56, 1.4, '#ffb03a') +
      // когтистые передние лапы
      '<g class="dd-arm-l" style="transform-origin:36px 72px;animation-duration:14.2s;animation-delay:-4.4s">' +
      limb('M36,72 L26,86 L24,100', 4.5) + claws(21, 100, '#8a7a5a') +
      '</g>' +
      '<g class="dd-arm-r" style="transform-origin:64px 72px;animation-duration:15.8s;animation-delay:-9.1s">' +
      limb('M64,72 L74,86 L76,100', 4.5) + claws(73, 100, '#8a7a5a') +
      '</g>' +
      rim('M68,66 L72,90', 0.4),

    // Хрустальная сирена (добыча барда): огранённая кристаллическая фигура, голубое свечение
    sirena: () => sh(26) +
      // кристаллические ноги
      limb('M46,104 L44,122 L43,134', 4.5, '#22303f') + limb('M54,104 L56,122 L57,134', 4.5, '#22303f') +
      // кристаллический торс — призма
      body2('M50,34 L63,60 L58,100 L50,112 L42,100 L37,60 Z', '#1a2430') +
      // грани
      `<path d="M50,34 L50,112 M37,60 L63,60 M42,100 L58,100" stroke="#3d5a78" stroke-width="0.9" fill="none" opacity="0.7"/>` +
      // светящееся ядро
      `<circle cx="50" cy="68" r="4.2" fill="#7fd4ff" filter="url(#ddGlow)"/>` +
      // голова — кристаллический шип
      body2('M50,16 L57,32 L50,42 L43,32 Z', '#22303f') +
      eye(47, 30, 1.2, '#bfeaff') + eye(53, 30, 1.2, '#bfeaff') +
      // руки-осколки
      '<g class="dd-arm-l" style="transform-origin:40px 56px;animation-duration:13.6s;animation-delay:-3.2s">' +
      body2('M40,54 L24,66 L20,78 L26,72 L30,76 L34,64 L42,60 Z', '#22303f') +
      '</g>' +
      '<g class="dd-arm-r" style="transform-origin:60px 56px;animation-duration:15.2s;animation-delay:-8.8s">' +
      body2('M60,54 L76,66 L80,78 L74,72 L70,76 L66,64 L58,60 Z', '#22303f') +
      '</g>' +
      // парящие осколки
      `<path d="M30,40 l4,7 -6,3 Z" fill="#2c4258" opacity="0.85"/>` +
      `<path d="M71,36 l-4,7 6,3 Z" fill="#2c4258" opacity="0.85"/>` +
      `<circle cx="30" cy="52" r="1.1" fill="#7fd4ff" class="dd-ember"/>` +
      rim('M63,60 L58,100', 0.45),

    // Пепельный червь (добыча чародея): изогнутое сегментное тело, тлеющие угли
    ashworm: () => sh(34) +
      // дугообразное сегментированное тело
      body2('M22,132 Q14,102 32,84 Q52,64 74,74 Q90,84 86,106 Q82,126 66,132 Z', '#241a14') +
      // хитиновые сегменты
      fold('M28,116 Q40,102 52,106 M38,98 Q52,84 66,92 M54,80 Q68,74 78,84', 0.55, 1.2) +
      // тлеющие угли между сегментами
      `<circle cx="36" cy="108" r="1.7" fill="#ff8a30" class="dd-ember"/>` +
      `<circle cx="54" cy="94" r="1.5" fill="#ff8a30" class="dd-ember2"/>` +
      `<circle cx="70" cy="88" r="1.3" fill="#ffb03a" class="dd-ember"/>` +
      // голова с мандибулами
      `<circle cx="26" cy="124" r="9" fill="#1c120c"/>` +
      `<path d="M18,128 l-7,5 M20,132 l-3,7 M32,130 l5,5" stroke="#3a2a1a" stroke-width="2" fill="none" stroke-linecap="round"/>` +
      eye(23, 120, 1.5, '#ff5a1a') + eye(29.5, 120, 1.5, '#ff5a1a') +
      rim('M74,74 Q90,84 86,106', 0.45),

    // Ржавый барон (контр воина):ожившие латы — пустые доспехи, светящаяся щель визора
    rustedbaron: () => sh(30) +
      // поножи
      limb('M44,100 L42,120 L41,134', 7, '#2a2620') + limb('M56,100 L58,120 L59,134', 7, '#2a2620') +
      `<path d="M35,134 L47,134 M53,134 L65,134" stroke="#211d17" stroke-width="4.5" stroke-linecap="round"/>` +
      // нагрудник
      body2('M34,58 Q50,50 66,58 L70,86 Q50,98 30,86 Z', '#2e2a22') +
      // ржавчина и заклёпки
      `<circle cx="40" cy="70" r="3" fill="#5a3a1a" opacity="0.5"/>` +
      `<circle cx="61" cy="79" r="2.4" fill="#5a3a1a" opacity="0.45"/>` +
      rivet(36, 62) + rivet(64, 62) + rivet(50, 90) + rivet(42, 82) +
      // наплечники
      body2('M30,56 Q26,47 35,45 L43,52 Z', '#332e25') + body2('M70,56 Q74,47 65,45 L57,52 Z', '#332e25') +
      // шлем со светящейся щелью
      `<path d="M42,30 Q50,22 58,30 L58,46 Q50,52 42,46 Z" fill="#26221b"/>` +
      `<path d="M44,37 L56,37" stroke="#ff7a2a" stroke-width="2" filter="url(#ddGlow)"/>` +
      // правая рука — полуторный меч
      '<g class="dd-arm-r" style="transform-origin:66px 60px;animation-duration:16.4s;animation-delay:-7.7s">' +
      limb('M66,60 L76,72 L78,84', 5.5, '#2a2620') + swordAt(78, 86, 14, 34) +
      '</g>' +
      // левая рука — коготь
      '<g class="dd-arm-l" style="transform-origin:34px 60px;animation-duration:14.8s;animation-delay:-2.6s">' +
      limb('M34,60 L24,72 L22,84', 5.5, '#2a2620') + claws(19, 84, '#4a4238') +
      '</g>' +
      rim('M66,58 L70,86', 0.5),

    // Падший ерарх (контр паладина): hooded клирик — костяное лицо, палица, кадило
    erarkh: () => sh(30) +
      // риза с расширяющимся подолом
      body2('M50,26 Q66,40 68,80 L74,133 L26,133 L32,80 Q34,40 50,26 Z', '#1a1420') +
      fold('M42,60 L38,122 M50,56 L50,126 M58,60 L62,122', 0.5) +
      // капюшон
      body2('M50,16 Q65,25 65,44 Q50,55 35,44 Q35,25 50,16 Z', '#221a2c') +
      `<path d="M42,34 Q50,28 58,34 Q58,46 50,49 Q42,46 42,34 Z" fill="#0c0810"/>` +
      // костяное лицо
      `<path d="M44,35 Q50,31 56,35 L56,43 Q50,47 44,43 Z" fill="#c9c0a8" opacity="0.85"/>` +
      eye(46.8, 37.5, 1.2, '#c05aff') + eye(53.2, 37.5, 1.2, '#c05aff') +
      `<path d="M46.5,43.5 l1.3,-2 M50,44.5 l0,-2.3 M53.5,43.5 l-1.3,-2" stroke="#0c0810" stroke-width="0.9"/>` +
      // правая рука — палица
      '<g class="dd-arm-r" style="transform-origin:62px 56px;animation-duration:15.6s;animation-delay:-6.2s">' +
      limb('M62,56 L72,68 L74,80', 5, '#1a1420') +
      `<g transform="translate(74,80) rotate(12)">` +
      `<path d="M0,-2 L0,-26" stroke="#3a2a14" stroke-width="2.6"/>` +
      `<circle cx="0" cy="-30" r="5" fill="#2c2620"/>` +
      `<path d="M-5,-30 l-3,-2 M5,-30 l3,-2 M0,-35 l0,-3.4 M-3.4,-34 l-2.2,-2.4 M3.4,-34 l2.2,-2.4" stroke="#4a4038" stroke-width="1.5" stroke-linecap="round"/>` +
      `</g>` +
      '</g>' +
      // левая рука — кадило на цепочке
      '<g class="dd-arm-l" style="transform-origin:38px 56px;animation-duration:17.2s;animation-delay:-10.4s">' +
      limb('M38,56 L28,68 L26,78', 5, '#1a1420') +
      `<path d="M26,78 L26,86" stroke="#5a4a2a" stroke-width="1"/>` +
      `<circle cx="26" cy="90" r="4" fill="#3a2f1a" stroke="#6a5a30" stroke-width="1"/>` +
      `<circle cx="26" cy="90" r="1.4" fill="#c05aff" class="dd-ember2"/>` +
      '</g>' +
      rim('M65,44 Q68,80 74,133', 0.4),
  };

  // ═══ РЕКВИЗИТ ═══
  const props = {
    chest: () => sh(30) +
      // сундук
      body2('M22,84 L78,84 L78,124 Q78,130 72,130 L28,130 Q22,130 22,124 Z', '#241a0e') +
      body2('M22,84 Q24,64 50,62 Q76,64 78,84 Z', '#2c2012') +
      `<rect x="22" y="82" width="56" height="5" fill="#171009"/>` +
      // железные полосы и замок
      `<rect x="34" y="64" width="5" height="64" fill="#3a3226"/><rect x="61" y="64" width="5" height="64" fill="#3a3226"/>` +
      `<rect x="45" y="84" width="10" height="12" rx="2" fill="#5a4a28"/>` +
      `<circle cx="50" cy="90" r="2.4" fill="#0a0704"/>` +
      // свечение из щели
      `<path d="M24,84 L76,84" stroke="#e8b04a" stroke-width="1.6" filter="url(#ddGlow)" opacity="0.9"/>` +
      rim('M78,84 L78,124', 0.4),

    fountain: () => sh(34) +
      // каменная чаша
      body2('M26,96 L74,96 L70,124 Q68,130 50,130 Q32,130 30,124 Z', '#2a2418') +
      `<ellipse cx="50" cy="96" rx="24" ry="7" fill="#1a1610"/>` +
      `<ellipse cx="50" cy="95" rx="20" ry="5.4" fill="#1a3a44" filter="url(#ddGlow)"/>` +
      `<ellipse cx="50" cy="94" rx="13" ry="3.2" fill="#3a7a88" opacity="0.8"/>` +
      // центральная колонна и струя
      body2('M46,96 L46,72 L54,72 L54,96 Z', '#2a2418') +
      `<path d="M50,72 Q44,60 50,50 Q56,60 50,72 Z" fill="#5aaabb" opacity="0.85" filter="url(#ddGlow)"/>` +
      `<circle cx="42" cy="60" r="1.6" fill="#8ad0e0" class="dd-ember"/><circle cx="58" cy="56" r="1.4" fill="#8ad0e0" class="dd-ember2"/><circle cx="50" cy="44" r="1.6" fill="#aae0f0" class="dd-ember"/>` +
      rim('M74,96 L70,124', 0.4),

    merchant: () => sh(32) +
      // hooded figure with a heavy pack
      limb('M44,102 L42,120 L40,134', 7.5) + limb('M56,102 L58,120 L60,134', 7.5) +
      body('M36,58 Q50,50 64,58 L66,84 Q64,102 50,104 Q36,102 34,84 Z') +
      // рюкзак
      body2('M62,60 Q76,58 78,74 Q78,90 66,92 Z', '#241a0e') +
      `<path d="M64,66 L76,70 M64,76 L76,80" stroke="#3a2c14" stroke-width="1.6"/>` +
      // капюшон
      body2('M37,42 Q37,22 50,20 Q63,22 63,42 Q56,35 50,35 Q44,35 37,42 Z', '#191208') +
      `<ellipse cx="50" cy="42" rx="8" ry="9" fill="#0d0906"/>` +
      eye(47, 42, 1.2, '#e8c46a') + eye(53, 42, 1.2, '#e8c46a') +
      // фонарь на палке
      limb('M36,64 L26,72', 5.5) +
      `<path d="M26,72 L24,80" stroke="#3a2c14" stroke-width="2"/>` +
      `<rect x="18" y="80" width="12" height="14" rx="2" fill="#241a0e" stroke="#5a4a28" stroke-width="1.2"/>` +
      `<rect x="21" y="83" width="6" height="8" rx="1" fill="#e8b04a" filter="url(#ddGlow)"/>` +
      // кот
      body2('M14,128 Q12,120 18,118 Q24,116 26,122 Q28,128 24,130 L14,130 Z', '#14100a') +
      `<path d="M16,118 L15,113 L19,116 Z M23,117 L25,112 L26,118 Z" fill="#14100a"/>` +
      eye(18, 122, 0.9, '#a8e05a') + eye(23, 122, 0.9, '#a8e05a'),

    torch: () =>
      `<rect x="46" y="70" width="8" height="46" rx="3" fill="#241a0e"/>` +
      `<path d="M42,70 L58,70 L54,84 L46,84 Z" fill="#2c2012"/>` +
      `<g class="dd-flame">` +
      `<path d="M50,28 Q58,44 62,54 Q66,66 50,72 Q34,66 38,54 Q42,44 50,28 Z" fill="#7a2c08"/>` +
      `<path d="M50,40 Q55,50 57,58 Q58,66 50,69 Q42,66 43,58 Q45,50 50,40 Z" fill="#c85a10"/>` +
      `<path d="M50,50 Q53,56 53,62 Q52,66 50,67 Q48,66 47,62 Q47,56 50,50 Z" fill="#f0b040"/>` +
      `</g>` +
      `<circle cx="40" cy="34" r="1.4" fill="#ff8a30" class="dd-ember"/><circle cx="60" cy="30" r="1.2" fill="#ff8a30" class="dd-ember2"/>`,

    bones: () =>
      `<ellipse cx="50" cy="132" rx="30" ry="4" fill="url(#ddShadow)"/>` +
      `<circle cx="34" cy="124" r="7" fill="#2a2114"/>` +
      `<circle cx="31.6" cy="122.6" r="1.8" fill="#0a0704"/><circle cx="36.6" cy="122.6" r="1.8" fill="#0a0704"/>` +
      `<path d="M30,128 h8" stroke="#0a0704" stroke-width="1.2"/>` +
      limb('M48,128 L66,120', 3.4, '#2a2114') + limb('M52,132 L72,128', 3, '#241c12') +
      `<path d="M60,112 Q66,116 62,120 M64,110 Q70,114 66,118" stroke="#2a2114" stroke-width="2.4" fill="none"/>`,

    banner: () =>
      `<path d="M30,4 L70,4 L70,8 L30,8 Z" fill="#241a0e"/>` +
      body2('M34,8 L66,8 L66,86 L58,78 L50,88 L42,78 L34,86 Z', '#3a1418') +
      `<circle cx="50" cy="34" r="9" fill="none" stroke="#8a6a30" stroke-width="1.6"/>` +
      `<path d="M50,27 L50,41 M43,34 L57,34" stroke="#8a6a30" stroke-width="1.4"/>` +
      rim('M66,8 L66,86', 0.35),

    web: () =>
      `<g stroke="#3a3428" stroke-width="1" fill="none" opacity="0.7">` +
      `<path d="M0,0 L44,10 M0,0 L38,26 M0,0 L24,38 M0,0 L8,44"/>` +
      `<path d="M44,10 Q30,14 38,26 Q24,28 24,38 Q14,36 8,44"/>` +
      `<path d="M30,7 Q22,12 26,18 Q16,20 14,28 Q8,26 4,32"/>` +
      `</g>`,

    door: () =>
      body2('M20,136 L20,40 Q50,8 80,40 L80,136 Z', '#241a0e') +
      body2('M26,136 L26,44 Q50,16 74,44 L74,136 Z', '#0a0704') +
      `<path d="M26,44 Q50,16 74,44" fill="none" stroke="#3a2c14" stroke-width="2"/>` +
      `<circle cx="66" cy="92" r="3" fill="#5a4a28"/>` +
      rim('M80,40 L80,136', 0.4),

    // ═══ ЗАЛ ТРЁХ ДВЕРЕЙ (v=20261213a): состояния проёма ═══

    door_closed: () =>
      body2('M20,136 L20,40 Q50,8 80,40 L80,136 Z', '#241a0e') +
      body2('M26,136 L26,44 Q50,16 74,44 L74,136 Z', '#0a0704') +
      // доски
      `<path d="M34,42 L34,136 M42,36 L42,136 M50,33 L50,136 M58,36 L58,136 M66,42 L66,136" stroke="#1d150d" stroke-width="1.6"/>` +
      // железные полосы
      `<rect x="26" y="60" width="48" height="4" fill="#3a3226"/><rect x="26" y="104" width="48" height="4" fill="#3a3226"/>` +
      `<circle cx="66" cy="92" r="3" fill="#5a4a28"/>` +
      rim('M80,40 L80,136', 0.4),

    door_open: () =>
      // косяк
      body2('M20,136 L20,40 Q50,8 80,40 L80,136 Z', '#241a0e') +
      // тёмный проём
      body2('M26,136 L26,44 Q50,16 74,44 L74,136 Z', '#050403') +
      `<path d="M26,44 Q50,16 74,44" fill="none" stroke="#3a2c14" stroke-width="2"/>` +
      // слабое свечение из глубины коридора
      `<ellipse cx="50" cy="122" rx="15" ry="9" fill="#1a140c" opacity="0.5"/>` +
      `<circle cx="44" cy="112" r="1.2" fill="#5a4a28" class="dd-ember"/><circle cx="56" cy="106" r="1" fill="#5a4a28" class="dd-ember2"/>` +
      // створка, распахнутая наружу (петли справа)
      body2('M74,44 L88,36 L88,128 L74,136 Z', '#1d150d') +
      `<path d="M78,42 L78,132 M84,39 L84,130" stroke="#171009" stroke-width="1.4"/>` +
      `<circle cx="80" cy="88" r="2.4" fill="#5a4a28"/>` +
      rim('M80,40 L80,136', 0.4) + rim('M88,36 L88,128', 0.3),

    door_locked: () =>
      body2('M20,136 L20,40 Q50,8 80,40 L80,136 Z', '#241a0e') +
      body2('M26,136 L26,44 Q50,16 74,44 L74,136 Z', '#0a0704') +
      `<path d="M34,42 L34,136 M50,33 L50,136 M66,42 L66,136" stroke="#1d150d" stroke-width="1.6"/>` +
      // накладные железные планки
      `<rect x="24" y="66" width="52" height="5" rx="2" fill="#3a3226" transform="rotate(-8 50 68)"/>` +
      `<rect x="24" y="102" width="52" height="5" rx="2" fill="#3a3226" transform="rotate(6 50 104)"/>` +
      // тяжёлый навесной замок
      `<rect x="42" y="80" width="16" height="14" rx="3" fill="#4a3c22"/>` +
      `<path d="M45,80 Q45,72 50,72 Q55,72 55,80" fill="none" stroke="#4a3c22" stroke-width="3"/>` +
      `<circle cx="50" cy="86" r="2" fill="#0a0704"/>` +
      `<path d="M50,87 l0,4" stroke="#0a0704" stroke-width="2"/>` +
      rivet(30, 68) + rivet(70, 64) + rivet(30, 106) + rivet(70, 102) +
      rim('M80,40 L80,136', 0.4),

    // ═══ ТАВЕРНА (v=20261213a): трактирщик Бран и горожане для поздравлений ═══

    tavernkeeper: () => sh(32) +
      // ноги
      limb('M44,102 L42,120 L40,134', 7.5) + limb('M56,102 L58,120 L60,134', 7.5) +
      // торс с фартуком
      body('M36,56 Q50,48 64,56 L66,82 Q64,100 50,102 Q36,100 34,82 Z') +
      body2('M40,60 L60,60 L62,96 Q50,102 38,96 Z', '#3a2c14') +
      `<path d="M44,60 L44,54 M56,60 L56,54" stroke="#3a2c14" stroke-width="2.4"/>` +
      // голова: проседь на висках, усы
      `<circle cx="50" cy="38" r="10" fill="#241a10"/>` +
      `<path d="M40,36 Q38,28 42,26 M60,36 Q62,28 58,26" stroke="#241a10" stroke-width="3" fill="none"/>` +
      `<path d="M43,44 Q50,47 57,44 Q54,48 50,48 Q46,48 43,44 Z" fill="#3a2c18"/>` +
      `<path d="M44,42 Q50,44 56,42" stroke="#0a0704" stroke-width="1.4" fill="none"/>` +
      eye(46, 37, 1.2, '#e8c46a') + eye(54, 37, 1.2, '#e8c46a') +
      // правая рука — кружка
      '<g class="dd-arm-r" style="transform-origin:64px 60px;animation-duration:16.3s;animation-delay:-2.4s">' +
      limb('M64,60 L74,68 L76,76', 6) +
      `<path d="M70,76 L82,76 L80,90 L72,90 Z" fill="#3a2c14"/>` +
      `<path d="M82,78 Q88,80 86,86 Q84,90 80,88" fill="none" stroke="#3a2c14" stroke-width="2.4"/>` +
      `<ellipse cx="76" cy="76" rx="6" ry="2" fill="#5a4420"/>` +
      '</g>' +
      // левая рука на поясе
      '<g class="dd-arm-l" style="transform-origin:36px 60px;animation-duration:15.0s;animation-delay:-7.8s">' +
      limb('M36,60 L28,72 L34,82', 6) +
      '</g>' +
      rim('M64,56 L66,82', 0.45),

    smith: () => sh(36) +
      limb('M43,100 L41,120 L39,134', 9) + limb('M57,100 L59,120 L61,134', 9) +
      // могучий торс с кожаным фартуком
      body('M33,54 Q50,46 67,54 L70,80 Q67,100 50,102 Q33,100 30,80 Z') +
      body2('M38,58 L62,58 L64,98 Q50,104 36,98 Z', '#2c2012') +
      `<path d="M42,58 L42,52 M58,58 L58,52" stroke="#2c2012" stroke-width="2.6"/>` +
      `<circle cx="50" cy="76" r="4" fill="none" stroke="#5a4a28" stroke-width="1.2"/>` +
      // голова: рыжая борода
      `<circle cx="50" cy="36" r="10" fill="#241a10"/>` +
      `<path d="M41,40 Q40,52 50,54 Q60,52 59,40 Q54,46 50,46 Q46,46 41,40 Z" fill="#5a2a18"/>` +
      `<path d="M42,30 Q40,24 44,22 M58,30 Q60,24 56,22" stroke="#241a10" stroke-width="2.6" fill="none"/>` +
      `<path d="M45,41 Q50,43 55,41" stroke="#0a0704" stroke-width="1.4" fill="none"/>` +
      eye(46, 35, 1.2, '#ffb066') + eye(54, 35, 1.2, '#ffb066') +
      // молот на плече
      '<g class="dd-arm-r" style="transform-origin:66px 58px;animation-duration:17.7s;animation-delay:-5.1s">' +
      limb('M66,58 L76,48 L78,38', 7) +
      `<rect x="74" y="14" width="4" height="26" rx="2" fill="#332614" transform="rotate(10 76 27)"/>` +
      blade('M68,6 L90,10 L88,20 L66,16 Z') +
      '</g>' +
      '<g class="dd-arm-l" style="transform-origin:34px 58px;animation-duration:15.6s;animation-delay:-1.5s">' +
      limb('M34,58 L26,70', 7) +
      '</g>' +
      rim('M67,54 L70,80', 0.5),

    guard: () => sh(30) +
      limb('M44,100 L42,120 L40,134', 7.5) + limb('M56,100 L58,120 L60,134', 7.5) +
      // табарда с городским знаком
      body('M37,56 Q50,50 63,56 L65,80 Q63,98 50,100 Q37,98 35,80 Z') +
      body2('M42,58 L58,58 L60,94 Q50,100 40,94 Z', '#2a3444') +
      `<path d="M50,66 L50,80 M44,72 L56,72" stroke="#8a9ab0" stroke-width="1.6"/>` +
      // голова в шлеме
      `<circle cx="50" cy="38" r="9.5" fill="#1d150d"/>` +
      body2('M40,38 Q40,24 50,22 Q60,24 60,38 L58,42 Q50,38 42,42 Z', '#241a10') +
      `<rect x="42" y="36" width="16" height="3" rx="1.4" fill="#0a0704"/>` +
      eye(46, 37.5, 1.1, '#ffd88a') + eye(54, 37.5, 1.1, '#ffd88a') +
      // копьё
      '<g class="dd-arm-r" style="transform-origin:62px 60px;animation-duration:18.4s;animation-delay:-6.6s">' +
      limb('M62,60 L70,54', 5.5) +
      `<rect x="71" y="10" width="3" height="96" rx="1.4" fill="#332614"/>` +
      blade('M72.5,10 L68,2 L77,2 Z') +
      '</g>' +
      '<g class="dd-arm-l" style="transform-origin:38px 60px;animation-duration:16.3s;animation-delay:-2.7s">' +
      limb('M38,60 L30,70', 5.5) +
      '</g>' +
      rim('M63,56 L65,80', 0.45),

    herbalist: () => sh(28) +
      // длинный сюртук
      body2('M36,58 Q50,50 64,58 L68,120 Q50,128 32,120 Z', '#242c1a') +
      `<path d="M42,64 Q40,92 42,116 M58,64 Q60,92 58,116" stroke="#1a2012" stroke-width="1.4" fill="none"/>` +
      // платок и лицо
      `<circle cx="50" cy="40" r="9" fill="#241a10"/>` +
      body2('M40,42 Q38,26 50,24 Q62,26 60,42 Q55,36 50,36 Q45,36 40,42 Z', '#2c3420') +
      `<path d="M44,44 Q50,47 56,44" stroke="#0a0704" stroke-width="1.3" fill="none"/>` +
      eye(46.5, 39, 1.2, '#a8d08a') + eye(53.5, 39, 1.2, '#a8d08a') +
      // правая рука — пучок трав
      '<g class="dd-arm-r" style="transform-origin:62px 62px;animation-duration:15.6s;animation-delay:-3.9s">' +
      limb('M62,62 L72,70 L74,78', 5) +
      `<path d="M74,78 L78,70 M74,78 L80,74 M74,78 L76,68" stroke="#4a6a28" stroke-width="2" stroke-linecap="round"/>` +
      `<path d="M78,70 l3,-2 M80,74 l3,-1 M76,68 l2,-3" stroke="#6a8a38" stroke-width="1.4" stroke-linecap="round"/>` +
      '</g>' +
      '<g class="dd-arm-l" style="transform-origin:38px 62px;animation-duration:17.0s;animation-delay:-8.1s">' +
      limb('M38,62 L30,72', 5) +
      '</g>' +
      rim('M64,58 L68,120', 0.4),

    child: () => sh(20) +
      // тонкие ножки
      limb('M45,106 L44,122 L43,134', 5.5) + limb('M55,106 L56,122 L57,134', 5.5) +
      // простая рубаха-туника
      body2('M40,66 Q50,60 60,66 L62,92 Q50,100 38,92 Z', '#2c2414') +
      `<rect x="40" y="86" width="20" height="3.4" rx="1.6" fill="#3a2c14"/>` +
      // большая голова
      `<circle cx="50" cy="48" r="12" fill="#241a10"/>` +
      `<path d="M40,44 Q42,34 50,34 Q58,34 60,44 Q55,39 50,39 Q45,39 40,44 Z" fill="#1a140c"/>` +
      `<path d="M44,54 Q50,58 56,54" stroke="#0a0704" stroke-width="1.5" fill="none"/>` +
      eye(46, 47, 1.5, '#ffd88a') + eye(54, 47, 1.5, '#ffd88a') +
      // деревянный меч поднят вверх
      '<g class="dd-arm-r" style="transform-origin:60px 70px;animation-duration:13.0s;animation-delay:-2.1s">' +
      limb('M60,70 L68,62', 4.5) +
      `<rect x="66" y="34" width="3.4" height="30" rx="1.6" fill="#3a2c14" transform="rotate(18 68 49)"/>` +
      '</g>' +
      '<g class="dd-arm-l" style="transform-origin:40px 70px;animation-duration:14.3s;animation-delay:-6.3s">' +
      limb('M40,70 L34,80', 4.5) +
      '</g>',

  };

  const ALL = Object.assign({}, heroes, enemies, props);

  const cloakCape = () =>
    // мантия: от плеч к подолу с расширением; светлая кайма и складки
    body2('M37,50 Q50,43 63,50 L73,62 L78,94 Q79,108 76,119 L63,113 L50,117 L37,113 L24,119 Q21,108 22,94 L27,62 Z', '#7a5e14') +
    // тёмная внутренняя сторона у шеи
    body2('M40,51 Q50,45 60,51 L58,59 Q50,54 42,59 Z', '#4a3a0c') +
    fold('M31,64 Q28,90 27,112', 0.5, 1.2) + fold('M69,64 Q72,90 73,112', 0.5, 1.2) +
    fold('M40,68 Q38,92 36,110', 0.3) + fold('M60,68 Q62,92 64,110', 0.3) +
    `<path d="M27,62 L37,50 M63,50 L73,62 M22,94 Q21,108 24,119 L37,113 L50,117 L63,113 L76,119 Q79,108 78,94" fill="none" stroke="#c8a030" stroke-width="1.2" opacity=".85"/>` +
    stitch('M37,113 L50,117 L63,113', 'rgba(232,196,106,.4)');
  const cloakFront = () =>
    // воротник-стойка (поверх тела, вокруг шеи) + застёжка-самоцвет
    body2('M39,49 Q50,42 61,49 L59,56 Q50,50 41,56 Z', '#c8a030') +
    `<path d="M39,49 Q50,42 61,49" fill="none" stroke="#e8c46a" stroke-width="1" opacity=".9"/>` +
    `<circle cx="50" cy="53" r="2.7" fill="#e8c46a" filter="url(#ddGlow)"/>` +
    `<circle cx="50" cy="53" r="1" fill="#fff3d0"/>`;
  for (const hk of Object.keys(heroes)) ALL[hk + '-cloak'] = () => cloakCape() + heroes[hk]() + cloakFront();

  const FLAME_SWORDS = {
    'fighter': {
      d: 'M74,40 L80,40 L82,14 L77,4 L72,14 Z',
      t1: 'M77,14 Q72.8,8.5 77,2 Q81.2,8.5 77,14 Z',
      t2: 'M72.8,31 Q68.5,25 71.8,18 Q73.4,23 74.2,27 Q73.8,30 72.8,31 Z',
      t3: 'M81.2,28 Q85.5,22 82.2,15 Q80.6,20 79.8,24 Q80.2,27 81.2,28 Z',
    },
    'fighter-f': {
      d: 'M72,40 L78,40 L80,14 L75,4 L70,14 Z',
      t1: 'M75,14 Q70.8,8.5 75,2 Q79.2,8.5 75,14 Z',
      t2: 'M70.8,31 Q66.5,25 69.8,18 Q71.4,23 72.2,27 Q71.8,30 70.8,31 Z',
      t3: 'M79.2,28 Q83.5,22 80.2,15 Q78.6,20 77.8,24 Q78.2,27 79.2,28 Z',
    },
  };
  const flameify = hk => {
    const fs = FLAME_SWORDS[hk];
    // точный вывод blade(d) (:17-18) — цель замены внутри группы руки; если не совпадёт
    // (рефакторинг клинка) — replace молча ничего не делает, модель остаётся целой
    const steel = '<path d="' + fs.d + '" fill="#2c2317" stroke="#b08d4a" stroke-width="0.9" stroke-linejoin="round"/>';
    const fx =
      `<path d="${fs.d}" fill="url(#ddFlame)" stroke="#ffe9a8" stroke-width="1.1" stroke-linejoin="round" filter="url(#ddFlameGlow)"/>` +
      `<path class="dd-flame" style="animation-duration:.95s" d="${fs.t1}" fill="#ffcf5a"/>` +
      `<path class="dd-flame" style="animation-duration:1.25s;animation-delay:-.4s" d="${fs.t2}" fill="#ff9a2a" opacity=".9"/>` +
      `<path class="dd-flame" style="animation-duration:1.05s;animation-delay:-.7s" d="${fs.t3}" fill="#ff9a2a" opacity=".9"/>`;
    return () => heroes[hk]().replace(steel, fx);
  };
  ALL['fighter-flame'] = flameify('fighter');
  ALL['fighter-f-flame'] = flameify('fighter-f');
  ALL['fighter-cloak-flame'] = () => cloakCape() + flameify('fighter')() + cloakFront();
  ALL['fighter-f-cloak-flame'] = () => cloakCape() + flameify('fighter-f')() + cloakFront();

  return {
    defs: () => `
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  <linearGradient id="ddBody" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#241a10"/><stop offset="0.55" stop-color="#15100a"/><stop offset="1" stop-color="#0c0906"/>
  </linearGradient>
  <radialGradient id="ddShadow">
    <stop offset="0" stop-color="#000" stop-opacity="0.55"/><stop offset="1" stop-color="#000" stop-opacity="0"/>
  </radialGradient>
  <filter id="ddGlow" x="-80%" y="-80%" width="260%" height="260%">
    <feGaussianBlur stdDeviation="2" result="b"/>
    <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>
  <!-- v=20261215ab: «Пламенный клинок» — градиент пламени (вниз вверх: тлеющий → белое жерло) и свечение пылающего клинка -->
  <linearGradient id="ddFlame" x1="0" y1="1" x2="0" y2="0">
    <stop offset="0" stop-color="#d43a10"/><stop offset="0.55" stop-color="#ff9a2a"/><stop offset="1" stop-color="#fff3d0"/>
  </linearGradient>
  <filter id="ddFlameGlow" x="-80%" y="-80%" width="260%" height="260%">
    <feGaussianBlur stdDeviation="2.6" result="b"/>
    <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>
</defs></svg>`,
    has: key => !!ALL[key],
    inner: key => ALL[key] ? ALL[key]() : '',
    svg: (key, cls) =>
      `<svg class="dd-sp ${cls || ''}" viewBox="0 0 100 140" preserveAspectRatio="xMidYMax meet">${ALL[key] ? ALL[key]() : ''}</svg>`,

    tavernScene: () => {
      const W = 480, H = 270, FL = 190;                 // FL — линия пола
      let s = '<svg class="tv-scene" viewBox="0 0 480 270" preserveAspectRatio="xMidYMid slice" aria-hidden="true">';
      s += '<defs>' +
        '<radialGradient id="tvFire"><stop offset="0" stop-color="#f8c048" stop-opacity=".8"/><stop offset="1" stop-color="#f8c048" stop-opacity="0"/></radialGradient>' +
        '<radialGradient id="tvLamp"><stop offset="0" stop-color="#ffd88a" stop-opacity=".45"/><stop offset="1" stop-color="#ffd88a" stop-opacity="0"/></radialGradient>' +
        '</defs>';
      // задняя стена: горизонтальные доски с текстурой
      for (let y = 6, i = 0; y < FL - 12; y += 18, i++) {
        s += `<rect x="0" y="${y}" width="${W}" height="17" fill="${i % 2 ? '#42301a' : '#3a2a15'}"/>` +
          `<rect x="0" y="${y + 16}" width="${W}" height="1.6" fill="#241a0e"/>`;
        for (let g = 0; g < 3; g++) {
          const gx = (i * 61 + g * 137) % 420 + 20, gy = y + 4 + (i * 7 + g * 5) % 9;
          s += `<path d="M${gx},${gy} q14,2 28,0" stroke="#2e2010" stroke-width="1" fill="none" opacity=".5"/>`;
        }
      }
      // пол: доски со смещёнными стыками + плинтус
      s += `<rect x="0" y="${FL}" width="${W}" height="${H - FL}" fill="#241a0e"/>`;
      for (let y = FL, i = 0; y < H; y += 16, i++) {
        s += `<rect x="0" y="${y}" width="${W}" height="15" fill="${i % 2 ? '#2c1f10' : '#312412'}"/>` +
          `<rect x="0" y="${y + 14}" width="${W}" height="1.4" fill="#1a1208"/>`;
        for (let j = 0; j < 4; j++) {
          s += `<rect x="${(i * 97 + j * 131) % 440 + 20}" y="${y + 1}" width="1.4" height="13" fill="#1a1208" opacity=".65"/>`;
        }
      }
      s += `<rect x="0" y="${FL - 5}" width="${W}" height="6" fill="#1d1409"/>`;
      // угловые стойки сруба и потолочный венец
      s += `<rect x="0" y="0" width="14" height="${FL}" fill="#2e2010"/>` +
        `<rect x="466" y="0" width="14" height="${FL}" fill="#2e2010"/>` +
        `<rect x="0" y="0" width="${W}" height="9" fill="#241a10"/>`;
      // очаг (слева): кладка, топка с огнём, свечение, поленница и свечи на полке
      s += `<rect x="24" y="80" width="100" height="${FL - 80}" fill="#332c24"/>`;
      for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) {
        const sx = 26 + c * 32 + (r % 2 ? 9 : 0), sy = 84 + r * 21;
        if (sx + 28 > 122) continue;
        s += `<rect x="${sx}" y="${sy}" width="28" height="18" rx="4" fill="${(r + c) % 2 ? '#4a4038' : '#443a30'}"/>`;
      }
      s += `<path d="M46,${FL} L46,134 Q74,116 102,134 L102,${FL} Z" fill="#120c06"/>`;
      s += '<ellipse cx="74" cy="162" rx="48" ry="36" fill="url(#tvFire)" opacity=".5"/>';
      s += '<path d="M74,168 Q63,152 70,138 Q72,147 76,150 Q73,135 80,126 Q83,139 86,146 Q89,137 87,130 Q95,145 90,158 Q85,168 74,168 Z" fill="#c85a18"/>' +
        '<path d="M74,166 Q67,154 72,145 Q74,152 77,154 Q76,143 80,137 Q83,148 85,152 Q87,146 86,141 Q91,152 87,160 Q82,166 74,166 Z" fill="#e88a28"/>' +
        '<path d="M75,164 Q72,156 75,150 Q77,155 79,157 Q79,149 81,146 Q85,155 81,161 Q79,164 75,164 Z" fill="#f8c048"/>';
      s += '<rect x="18" y="72" width="112" height="9" rx="2" fill="#4a3520"/>' +   // поленница-полка
        '<rect x="34" y="60" width="9" height="12" rx="2" fill="#6a4a28"/>' +        // кружка на полке
        '<path d="M43,63 q5,3 0,6" stroke="#6a4a28" stroke-width="2" fill="none"/>' +
        '<rect x="98" y="56" width="4" height="16" fill="#d8cba8"/>' +               // свеча
        '<path d="M100,56 q-3,-5 0,-8 q3,3 0,8" fill="#f8c048"/>' +
        '<ellipse cx="100" cy="54" rx="10" ry="9" fill="url(#tvLamp)" opacity=".8"/>';
      // бар (справа): полки с бутылками, стойка, бочка, вывеска с кружкой
      s += '<rect x="350" y="78" width="114" height="5" fill="#4a3520"/>' +
        '<rect x="350" y="108" width="114" height="5" fill="#4a3520"/>';
      const bot = [[358, '#3a5a28'], [370, '#6a4a18'], [382, '#4a2a18'], [394, '#3a5a28'], [418, '#6a4a18'], [430, '#4a2a18'], [442, '#3a5a28']];
      for (const bb of bot) {
        s += `<rect x="${bb[0]}" y="62" width="7" height="16" rx="2" fill="${bb[1]}"/><rect x="${bb[0] + 2.4}" y="56" width="2.6" height="7" fill="${bb[1]}"/>` +
          `<rect x="${bb[0]}" y="92" width="7" height="16" rx="2" fill="${bb[1]}"/><rect x="${bb[0] + 2.4}" y="86" width="2.6" height="7" fill="${bb[1]}"/>`;
      }
      s += '<rect x="342" y="126" width="126" height="8" rx="2" fill="#5a4228"/>' +
        `<rect x="346" y="134" width="118" height="${FL - 134}" fill="#3b2a15"/>`;
      for (let px = 358; px < 460; px += 17) s += `<rect x="${px}" y="136" width="1.6" height="${FL - 138}" fill="#2a1d0e"/>`;
      s += '<rect x="308" y="146" width="30" height="44" rx="9" fill="#4a3520"/>' +   // бочка
        '<rect x="308" y="154" width="30" height="3.4" fill="#241a0e"/>' +
        '<rect x="308" y="176" width="30" height="3.4" fill="#241a0e"/>' +
        '<ellipse cx="323" cy="148" rx="15" ry="4" fill="#5a4228"/>';
      s += '<rect x="384" y="9" width="2" height="16" fill="#1a1208"/>' +              // вывеска
        '<rect x="424" y="9" width="2" height="16" fill="#1a1208"/>' +
        '<rect x="374" y="25" width="62" height="30" rx="4" fill="#4a3520" stroke="#241a10" stroke-width="2"/>' +
        '<rect x="392" y="33" width="16" height="15" rx="2" fill="#e8c46a"/>' +
        '<path d="M408,36 q7,4 0,9" stroke="#e8c46a" stroke-width="2.6" fill="none"/>' +
        '<rect x="392" y="30" width="16" height="4" rx="2" fill="#f4ead0"/>';
      // подвесные фонари
      for (const lx of [150, 330]) {
        s += `<rect x="${lx - 1}" y="9" width="2" height="24" fill="#1a1208"/>` +
          `<ellipse cx="${lx}" cy="52" rx="26" ry="24" fill="url(#tvLamp)"/>` +
          `<rect x="${lx - 6}" y="33" width="12" height="4" rx="1.5" fill="#241a10"/>` +
          `<rect x="${lx - 5}" y="37" width="10" height="14" rx="2" fill="#2e2010"/>` +
          `<rect x="${lx - 3.4}" y="39" width="6.8" height="10" rx="1.4" fill="#f8c048" opacity=".9"/>` +
          `<rect x="${lx - 6}" y="51" width="12" height="3.4" rx="1.5" fill="#241a10"/>`;
      }
      // стулья и столы (центр): стол 1 — дальний, стол 2 — ближний (стулья со смещением глубины)
      const chair = (cx, dy) => '<g fill="#2e2010" transform="translate(0,' + (dy || 0) + ')">' +
        `<rect x="${cx - 2}" y="166" width="4" height="34" rx="1.6"/>` +
        `<rect x="${cx - 9}" y="186" width="18" height="4.4" rx="2"/>` +
        `<rect x="${cx - 8}" y="190" width="3.4" height="22" rx="1.4"/>` +
        `<rect x="${cx + 4.6}" y="190" width="3.4" height="22" rx="1.4"/>` +
        `<rect x="${cx - 9}" y="162" width="18" height="4" rx="2"/></g>`;
      const table = (cx, cy, rx) =>
        `<ellipse cx="${cx}" cy="${cy + 27}" rx="${rx + 6}" ry="6" fill="#000" opacity=".35"/>` +
        `<rect x="${cx - 3.4}" y="${cy}" width="6.8" height="24" fill="#3b2a15"/>` +
        `<rect x="${cx - 12}" y="${cy + 22}" width="24" height="4.4" rx="2" fill="#2e2010"/>` +
        `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${rx * 0.3}" fill="#5a4228"/>` +
        `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${rx * 0.3}" fill="none" stroke="#3b2a15" stroke-width="1.6"/>`;
      // стол 1 (дальний): два стула, две кружки и свеча
      s += chair(130, 0) + chair(242, 0);
      s += table(186, 196, 32);
      s += '<rect x="170" y="186" width="9" height="10" rx="2" fill="#7a5a30"/>' +
        '<path d="M179,189 q5,3 0,6" stroke="#7a5a30" stroke-width="2" fill="none"/>' +
        '<rect x="196" y="184" width="9" height="10" rx="2" fill="#7a5a30"/>' +
        '<path d="M205,187 q5,3 0,6" stroke="#7a5a30" stroke-width="2" fill="none"/>' +
        '<rect x="184" y="180" width="3.6" height="12" fill="#d8cba8"/>' +
        '<path d="M185.8,180 q-3,-5 0,-8 q3,3 0,8" fill="#f8c048"/>' +
        '<ellipse cx="185.8" cy="176" rx="9" ry="8" fill="url(#tvLamp)" opacity=".85"/>';
      // стол 2 (ближний): два стула, кружка и игральные кости
      s += chair(224, 16) + chair(340, 16);
      s += table(282, 212, 36);
      s += '<rect x="268" y="202" width="9" height="10" rx="2" fill="#7a5a30"/>' +
        '<path d="M277,205 q5,3 0,6" stroke="#7a5a30" stroke-width="2" fill="none"/>' +
        '<rect x="288" y="204" width="6" height="6" rx="1.2" fill="#e8dcc0" transform="rotate(14 291 207)"/>' +
        '<rect x="297" y="202" width="6" height="6" rx="1.2" fill="#e8dcc0" transform="rotate(-9 300 205)"/>';
      s += '</svg>';
      return s;
    },
  };
})();
if (typeof window !== 'undefined') window.Sprites = Sprites;