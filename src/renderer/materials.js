'use strict';

// Один набор тайлов для фигур и реквизита. Узор рисуется в координатах
// детали и движется вместе с ней, сохраняя исходные блики и тени.
export const Materials = (() => {
  const tile = (id, w, h, art) =>
    `<pattern id="mat-${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse">${art}</pattern>`;
  const strokes = (d, stroke, width = 1) =>
    `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}"/>`;
  // Соседние ряды смещены; на стыках тайлов остаются целые камни.
  const stone = (x, y, w, variant) => {
    const crack = [
      'M18 1 32 13 29 18 42 23M30 17 19 23 14 33',
      `M${w-26} 55l-4 -9 7 -8 -2 -5 9 -9m-9 10 -12 -3 -5 -7`,
      'M1 36 15 29 23 33 31 30M19 31 22 40',
      `M${w-34} 1l-9 8 4 11 -8 12m6 -19 -15 -3`,
    ][variant % 4];
    return `<g transform="translate(${x} ${y})">` +
      `<path d="M1 8 8 1H${w-9}L${w-2} 7V45L${w-10} 54H10L1 48Z" fill="#cab7aa" opacity="${.025 + variant % 3 * .018}"/>` +
      strokes(`M2 32V9L8 3H${w-10}L${w-4} 8M9 6H${w*.62}`, '#f4c59722', 1.6) +
      strokes(`M1 46 10 54H${w-9}L${w-1} 46V7M-2 56H${w+2}`, '#0009', 3.5) +
      strokes(`M5 42 11 45 26 44M${w-19} 13l9 2 3 6M${w-32} 46l15 -4`, '#f6dfbd13', 2) +
      strokes(crack, '#0009', 1.8) + `<g transform="translate(1 1)">${strokes(crack, '#f4cf9227', .8)}</g>` +
      Array.from({length: 23}, (_,i) => {
        const px = 9 + (i*37 + variant*17) % (w-20), py = 8 + (i*i*3 + variant*11 + i*5) % 39;
        return strokes(`M${px} ${py}l${i%5+1} -1`, i%3 ? '#0005' : '#f8d7a71b', 1 + i%3*.45);
      }).join('') + '</g>';
  };
  const masonry = tile('stone', 360, 168,
    stone(0,0,142,0) + stone(142,0,112,1) + stone(254,0,106,2) +
    stone(-48,56,112,3) + stone(64,56,108,4) + stone(172,56,140,5) + stone(312,56,112,3) +
    stone(-96,112,130,6) + stone(34,112,102,7) + stone(136,112,128,8) + stone(264,112,130,6));
  const defs =
    masonry +
    tile('oak', 126, 18,
      strokes('M0 3Q19 2 27 4T53 4Q64 2 75 4T126 3M0 14Q28 15 53 12T94 13Q106 15 126 14M12 9Q30 8 49 9L63 7 76 9 90 8M99 6 115 7', '#15091191', .65) +
      strokes('M0 1H126M8 5 31 6 57 4M17 13 48 11M73 5 90 6 106 5M79 13 105 15', '#f4bd673d', .56) +
      strokes('M43 8Q62 2 74 9Q66 13 43 8ZM51 8 62 7 68 9 59 9Z', '#190c0a99', .6)) +
    tile('fur', 29, 26,
      strokes('M0 10 8 2 6 8 17 0M12 18 20 9 18 15 29 5M1 23 8 15M18 26 27 18', '#120b1d85', 2) +
      strokes('M1 12 6 7M8 9 14 4M13 21 17 16M19 17 26 10M5 22 9 17', '#ffe1a654', 1.6)) +
    tile('twill', 8, 8,
      strokes('M0 0 4 3 8 0M0 4 4 7 8 4', '#07041440', 1.3) +
      strokes('M0 1 4 4 8 1M0 5 4 8 8 5', '#ffe8c633', .85)) +
    tile('hide', 21, 19,
      strokes('M0 5 5 4 9 1M9 10 14 8 15 5M3 16 6 13M14 18 18 15 21 15M18 1 20 2', '#1d06164d', 1.3) +
      strokes('M1 6 5 5M8 11 14 9M1 16 3 15M15 18 18 16', '#ffcf824d', 1.1) +
      '<path d="M4 10h2v1H4ZM16 12h1v2h-1ZM11 4h1v1h-1Z" fill="#240e1355"/>') +
    tile('steel', 31, 33,
      strokes('M1 13 13 1M6 17 10 13M14 26 29 11M20 24 24 20M8 32 12 28', '#150c263d', .95) +
      strokes('M2 14 9 7M14 27 24 17M21 25 24 22M8 33 12 29', '#fffadd9c', .85)) +
    tile('wood', 23, 54,
      strokes('M2 0Q1 9 4 17T2 38V54M9 0Q12 10 8 20T9 44V54M18 0Q21 20 17 26T18 54M0 30Q11 36 4 50', '#290c1588', 1.4) +
      strokes('M6 3Q9 11 6 19M13 18Q6 26 13 39M20 29Q16 35 20 46M3 34Q8 38 5 45', '#ffbd674f', 1.1)) +
    tile('brocade', 18, 24,
      strokes('M0 0 9 12 18 0M0 24 9 12 18 24M5 0 9 6 13 0M5 24 9 18 13 24', '#edb45070', 1.1) +
      '<path d="M0 8 4 12 0 16ZM18 8 14 12 18 16Z" fill="#baf0d456"/>') +
    tile('scales', 20, 16,
      strokes('M0 0Q10 14 20 0M-10 8Q0 22 10 8Q20 22 30 8', '#0707157a', 2.2) +
      strokes('M2 0Q10 10 18 0M-8 8Q0 18 8 8M12 8Q20 18 28 8', '#ffedab54', 1.3));
  const layer = (d, id, opacity = 1) =>
    `<path d="${d}" fill="url(#mat-${id})" opacity="${opacity}" stroke="none"/>`;
  const stonework = '<svg aria-hidden="true" width="100%" height="100%"><rect width="100%" height="100%" fill="url(#mat-stone)"/></svg>';
  return {defs, layer, stonework};
})();
