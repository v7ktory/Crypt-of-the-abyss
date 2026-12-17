import {TavernArt} from './tavern'
import {TownArt} from './townsfolk'
import {Materials} from './materials'
import {EnemyArt} from './enemies'
import {HeroArt} from './heroes'
'use strict';
// ═══ Склеп Бездны — sprites.js ═══
// SVG-силуэты в духе Darkest Dungeon: тёмные фигуры, контровой свет факела,
// светящиеся глаза. Все sprites рисуются в viewBox 0 0 100 140, земля y≈136.
// Общие градиенты/фильтры объявляет UI один раз (Sprites.defs()).

export const Sprites = (function () {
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
  const rim = (d, o = 0.5) =>
    `<path d="${d}" fill="none" stroke="#9a6a28" stroke-width="1.1" opacity="${o}" stroke-linecap="round"/>`;
  const rivet = (x, y, c = '#8a6a30') => `<circle cx="${x}" cy="${y}" r=".9" fill="${c}" opacity=".9"/>`;
  // ═══ РЕКВИЗИТ ═══
  const props = {
    chest: () => sh(30) +
      // сундук
      body2('M22,84 L78,84 L78,124 Q78,130 72,130 L28,130 Q22,130 22,124 Z', '#241a0e') +
      body2('M22,84 Q24,64 50,62 Q76,64 78,84 Z', '#2c2012') +
      Materials.layer('M23 84 Q25 64 50 63 Q75 64 77 84 V126 H23Z','wood',.66) +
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

  const ALL = Object.assign({}, HeroArt.sprites, EnemyArt.sprites, TownArt.sprites, props);

  return {
    defs: () => `
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  ${Materials.defs}
  ${TownArt.defs}
  ${HeroArt.defs}
  ${EnemyArt.defs}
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
    svg: (key, cls, gear) =>
      `<svg class="dd-sp ${cls || ''}" viewBox="0 0 100 140" preserveAspectRatio="xMidYMax meet">${ALL[key] ? ALL[key](gear) : ''}</svg>`,

    tavernScene: TavernArt.scene,
  };
})();
