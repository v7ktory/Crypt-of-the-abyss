import {CLASSES} from '../engine/data'
import {Materials} from './materials'
'use strict';

// Иллюстрации в сетке 200 × 280. Суставы — вложенные группы, без копий
// модели для анимаций, портретов или эффектов снаряжения.
export const HeroArt = (() => {
  const ink = '#100f19', gilt = '#efc477', gold = 'url(#haGold)', steel = 'url(#haSteel)';
  const white = '#fff2c4', dark = '#211929', leather = '#59352b';
  const palettes = {
    // тени, ткань, свет, блик, кожа в тени, кожа, цвет глаз
    fighter:  ['#380f21','#992331','#e64936','#ff9860','#9c5035','#eca573','#ffbf4a'],
    paladin:  ['#282135','#3d516d','#96aeca','#fff3ba','#643634','#b56742','#ffe484'],
    rogue:    ['#092332','#085060','#13878a','#70f4dc','#75403a','#d98961','#68ffeb'],
    bard:     ['#3b122d','#84224c','#d94963','#ffb17a','#b8583b','#ffc48a','#9ceac4'],
    sorcerer: ['#20143a','#522684','#9952df','#e3b2ff','#826080','#e7b6ba','#fcabff']
  };
  const gradients = {
    Gold: ['#67351c','#c17a31','#ffe69a','#ffce63','#9c5922','#ffe8a6'],
    Steel: ['#222036','#44516c','#92adc2','#e1ece6','#526078','#27283c'],
    Pearl: ['#403850','#937d67','#fff3c9','#efe2c3','#b2a288','#fffff3'],
    Hair: ['#514462','#8e7a96','#e6ddee','#fff9da'],
    Fire: ['#b52e12','#ff7427','#fff8b4','#ffa42f','#ec4412']
  };
  const defs = Object.entries(gradients).map(([id, colors]) =>
    `<linearGradient id="ha${id}" x2="95%" y2="35%">` +
    colors.map((color,i) => `<stop offset="${i/(colors.length-1)}" stop-color="${color}"/>`).join('') +
    '</linearGradient>').join('') +
    '<radialGradient id="haAura"><stop stop-color="#f8a0ff" stop-opacity=".85"/>' +
    '<stop offset="1" stop-color="#c25eff" stop-opacity="0"/></radialGradient>';

  const p = (d, fill, stroke = 'none', w = 2) =>
    `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
  const surface = (d, fill, texture, stroke = 'none', w = 2) =>
    p(d,fill,stroke,w) + Materials.layer(d,texture);
  const edge = (d, color = gilt, w = 1.4) => p(d, 'none', color, w);
  const dot = (x,y,r,fill,stroke = 'none') =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}"/>`;
  const at = (transform, content) => `<g transform="${transform}">${content}</g>`;
  const joint = (name,x,y,content) =>
    `<g class="ha-${name}" style="transform-origin:${x}px ${y}px">${content}</g>`;
  const jewel = (x,y,r,color) => at(`translate(${x} ${y}) scale(${r/8})`,
    p('M0 -11 9 0 0 11 -9 0Z',gold,ink,1.5) + p('M0 -8 6 0 0 8 -6 0Z',color,ink,1) +
    p('M0 -7 0 0 -5 0Z',white) + p('M0 7 0 0 5 0Z','#270f375e'));
  const sun = (x,y,size,color) => at(`translate(${x} ${y}) scale(${size/20})`,
    p('M0 -24 4 -8 14 -14 8 -4 20 0 8 4 14 14 4 8 0 24 -4 8 -14 14 -8 4 -20 0 -8 -4 -14 -14 -4 -8Z',gold,ink,1) +
    dot(0,0,7,color,ink) + dot(0,0,4,white));

  const many = (n,fn) => Array.from({length:n},(_,i)=>fn(i)).join('');
  const fine = (d,c = ink,w=.65) => edge(d,c,w);
  const silk = '#fff5db';
  function veteran(h) {
    const {fighter,holy,thief,bard,mage}=h;
    const [, , , ,shade,skin,iris]=h.c;
    const deep=holy?'#3b1e22':mage?'#45314d':bard?'#773425':'#562a24';
    const light=holy?'#ec9d68':mage?'#f9dbe5':'#ffd19a';
    const hair=holy?'#d8d1c5':mage?'#c0b9cc':bard?'#79301c':'#231b20';
    const strand=holy?'#fff5d5':mage?'#fff6f5':bard?'#e77b3f':'#785356';
    const low=holy?'#756779':mage?'#5e526e':bard?'#401c1b':'#110f16';
    const sockets=thief?'#080f17':mage?'#231932':'#241416';
    const jaw=holy||fighter?'L124 66 116 75 100 74 87 64':mage?'L121 63 114 72 105 72 91 61':'L123 65 116 73 103 72 90 64';
    let s=p(`M84 42 92 25 116 24 126 36 125 46 126 51 123 57 ${jaw}Z`,shade,ink,2.1)+
      p('M92 34 113 29 124 36 123 44 125 50 121 58 122 64 115 71 104 70 95 59 97 55 91 50Z',skin)+
      p('M90 39 108 33 120 37 113 38 114 42 107 38 102 39 109 43 94 42ZM97 50 109 51 98 57 90 53 89 47Z',shade)+
      p('M92 54 100 55 109 52 102 57 100 62 91 59ZM118 51 125 49 121 54 120 58Z',shade)+
      p('M93 50 105 51 98 54ZM120 51 124 49 121 54Z',light)+
      p('M91 46 96 53 90 58 86 55 83 48 85 45Z',skin,ink,1.35)+
      fine('M85 48 88 47 91 51 89 54 88 51',deep,1);
    if(mage)s+=p('M95 47 66 35 82 54 93 57Z',skin,ink,1.6)+p('M90 49 73 40 85 52 89 53 85 49Z',shade)+fine('M78 44 84 47',light);
    // Надбровные дуги и глубокие глазницы остаются на месте при моргании.
    s+=p('M91 42 103 42 112 46 108 51 101 50 96 48 92 50ZM116 46 124 41 125 46 123 50 118 51Z',sockets)+
       p('M93 45 100 49 109 50 107 52 100 51 96 49 91 48ZM118 51 124 48 121 52Z',deep)+
       fine('M97 52 101 53 105 52M93 49 96 49M111 43 113 45M117 40 115 44',deep,.85);
    const glare=p('M97.3 46.1 109 48.7 105.7 49.4 100.6 48.6ZM118 48.5 123.6 45.6 122.6 48.2 120.5 49.4Z',mage?'#ffd4ff':thief?'#9cffff':'#fff3cf');
    let eyes=glare;
    if(mage||thief){
      eyes+=`<g style="filter:blur(1.3px)">${glare}</g>`+glare+fine('M103 48.1 105 48.4M121 47.8 122 47.4','#fff',1.1);
    }else{
      // The bard raises the near brow. Keep pupils inside the blink joint.
      const near=bard?'M96 45Q102 43.5 109 47.8Q102 52 96 45Z':
        holy?'M96 45.7Q103 45 109 47.9Q102 52.3 96 45.7Z':
          'M96 45.5 109 48Q103 52.3 96 45.5Z';
      const pupil=bard?'#12534c':holy?'#885119':'#913f1a';
      const y=bard?47:47.7;
      eyes=p(near,silk)+p('M117.4 47.9Q120 45.8 124 44.8Q123.3 51.1 117.4 47.9Z',silk)+
        dot(104,y,2.13,pupil,ink)+dot(121.5,47,1.82,pupil,ink)+
        dot(104,y+.3,1.55,iris)+dot(121.5,47.3,1.25,iris)+
        dot(104.4,y,1.2,ink)+dot(121.9,47,1,ink)+
        dot(105,y-.32,.58,'#fff')+dot(122.3,46.9,.51,'#fff')+
        p(bard?'M96 45Q102 43.5 109 47.8L110 44 99 42Z':
          holy?'M96 45.7Q103 45 109 47.9L110 45 99 42Z':
          'M96 45.5 109 48 110 46 99 43Z',sockets)+
        p('M117.4 47.9Q120 45.8 124 44.8L124 43 118 46Z',sockets);
    }
    s+=joint('eyes',108,48,eyes);
    const brows=holy?'#eee0cc':mage?'#d8c6df':bard?'#5d2419':'#17111a';
    const brow=bard?'M92 43Q98 36 105 40L112 44 110 45Q98 40 92 43Z':
      holy?'M91 43 97 39 104 40 112 44 111 46 99 42Z':
      'M91 42 94 39 101 40 109 44 112 43 111 47 103 45 95 43Z';
    s+=p(brow,brows,ink,1.05)+
       p(holy||bard?'M116 44Q122 38 126 40L126 42 117 46Z':'M116 45 124 39 126 42 117 47Z',brows,ink,.95)+
       fine(bard?'M108 40 111 42':'M106 39 110 42 111 40M114 43 115 40',deep,.75);
    if(holy||fighter||bard)s+=fine('M98 49Q103 52 108 50M119 50 123 49',shade,.8)+
      p('M99 54 107 52 103 55 97 57ZM120 53 124 50 121 55Z',light);
    if(fighter)s+=p('M103 32 102 40 99 45 97 45 100 38ZM99 49 96 56 93 60 95 53Z','#99352a')+
      fine('M102 39 99 45M99 50 96 57M94 55 98 54',light,.75);
    if(thief)return s+fine('M107 38 103 43M102 51 99 55','#ad5950',1.3)+fine('M107.5 39 104 43M103 51 100 55',light,.55);
    s+=p('M110 46 114 45 114 50 119 55 115 57 107 56 109 52Z',shade)+
       p('M114 46 116 49 119 54 115 54 113 52Z',light)+
       p('M107 55 111 54.4 114 56 117 55 119 54 118.6 56 114 57.5 110.8 56.4Z',deep)+
       fine('M106 56 102 59 100 63M120 56 122 59',deep,1.05)+
       fine('M104 60 106 58M120 60 119 58',light,.72);
    if(fighter||holy){
      const tip=holy?'L121 75 116 82 114 79 110 87 105 83 104 85 94 77 94 79 86 68':'L123 72 118 78 115 77 113 81 102 79 91 72 87 65';
      s+=p(`M89 46 94 49 95 56 101 61 108 59 118 59 123 56 124 62 ${tip} 85 55 90 56Z`,hair,ink,1.8)+
        p(holy?'M87 58 94 66 95 62 102 70 103 67 110 71 116 68 111 76 109 73 110 84 103 76 104 81 96 71 96 75 89 67Z':'M87 58 96 66 96 62 104 70 110 68 117 69 114 73 119 72 113 79 101 76 90 69Z',low)+
        p('M102 64 109 59 117 59 122 64 118 68 107 68Z',deep,ink,.8)+
        p('M104 64Q113 62 120 64L117 66 109 66Z',skin)+
        fine(holy?'M103 63Q112 65 121 63':'M103 64Q113 62 121 64',ink,1.22)+
        fine('M109 65.5 115 65.5',light,.65)+
        p('M95 64Q102 55 110 56L114 58 110 61 105 62 99 67 94 68ZM114 58 118 56Q125 57 126 66L122 64 119 61 116 61Z',hair,ink,1.1)+
        p('M96 66 104 60 112 58 108 61 103 63 100 66ZM115 59 119 58 124 63 119 60Z',low)+
        p('M101 68 110 70 116 68 114 73 111 71 108 75Z',hair)+
        fine('M92 54 94 60M90 61 94 68M96 68 101 73M102 70 106 75M109 70 111 76M116 69 114 73M121 66 119 72M100 62Q105 57 110 57.8M119 58 122 61',strand,.9);
      if(holy)s+=fine('M118 74 116 78M112 78 110 82M99 76 104 81M92 70 95 74',silk,1.1)+fine('M100 52 104 53M95 51 99 55',deep,.9);
    }else if(bard){
      s+=p('M88 46 94 49 96 58 102 63 105 67 111 65 118 66 122 60 123 67 117 76 106 77 99 73 89 66Z',hair,ink,1.4)+
        p('M91 57 96 65 101 67 108 73 115 73 110 77 101 72 93 65Z',low)+
        p('M96 56Q100 60 105 57L111 56 114 58 110 60 105 60 100 62 96 61 93 57ZM115 58 119 56 122 58 127 55 125 60 121 61 118 59 116 60Z',hair,ink,1)+
        p('M101 60Q110 63 121 60Q113 67 101 60Z',deep,ink,.75)+
        p('M103 61Q111 62.5 119 60.8Q112 64 103 61Z',silk)+
        fine('M109 65 115 65',shade,.75)+fine('M94 56 95 61M99 65 104 70M107 69 111 74M115 69 114 73M119 69 117 72M99 60 105 58',strand,.8);
    }else{
      s+=p('M91 53 99 57 106 55 101 60 102 64 98 61Z',deep)+
        p('M94 58 103 66 110 68 118 67 122 60 122 68 115 83 114 78 111 88 105 80 103 81 100 71Z',hair,ink,1.45)+
        p('M99 64 105 70 111 70 114 74 110 73 111 85 105 75 104 78Z',low)+
        fine('M102 66 106 73M111 70 113 77M119 68 116 76',silk,.85)+
        p('M103 63 108 60 118 60 121 62 111 62Z',ink)+fine('M108 64 116 64',deep,1.15)+
        fine('M101 51 99 55 102 58 101 62M104 52 102 55M121 51 120 54','#692580',1.15);
    }
    return s;
  }
  function heroine(h) {
    const {holy,bard,thief,mage,c:[,,,,shade,skin]}=h;
    const lips = holy?'#652f2f':mage?'#743957':'#8c382e';
    const arch = bard ? 'M95 44Q101 38 110 44L109 45Q102 42 95 44Z' :
      'M95 42Q99 39 105 42L111 45Q107 45 102 43Z';
    const chin='Q119 64 115 67L111 70Q109 71 106 70L99 66 92 59';
    const light=holy?'#eea172':mage?'#ffe5ee':'#ffe1ab';
    const farColor=mage?'#b333f4':holy?'#a65810':bard?'#187766':thief?'#14a8a4':'#ad5d16';
    const cheek='M94 49Q100 53 107 52L100 56 94 60Z';
    const eyeLid='M94 45Q100 46 104 46L110 48Q105 52 100 50Z';
    const eyes= p(eyeLid,ink)+p('M98.2 47.1Q102.7 46.7 108.8 48.7Q102.6 52.3 98.2 47.1Z',silk)+
      p('M102.3 47.4Q101.8 50.8 105.6 50L107.1 48.3Z',farColor,ink,.45)+
      dot(105,48.65,1.08,ink)+dot(105.75,48.1,.55,'#fff')+
      p('M115.6 48Q119 45 122.6 44.6L121.7 49.5Q119.5 51.6 116.9 50.1Z',ink)+
      p('M116.6 48.6 121.5 46.2Q121.7 50.1 118 49.8Z',silk)+
      p('M118.3 47.7 121.5 46.2Q122 49.4 119.5 49.7L118.5 49.2Z',farColor,ink,.35)+
      dot(120.3,48.2,.92,ink)+dot(120.6,47.55,.43,'#fff')+
      fine('M96.3 46 94 43.8M98 46 96.6 44.4',ink,.65)+
      fine('M99 50.3Q102 52 106 51M117.8 51 120.8 50.5',shade,.5);
    let s=p(`M86 46Q84 23 105 24Q124 24 124 39L123 49 122 56 ${chin}Z`,shade,ink,1.9)+
      p('M94 39 110 29 123 38 122.3 46 121 56 Q119 64 110 69L104 67 99 60 98 54 93 48Z',skin)+
      p('M91 39 110 32 122 37 121 40 112 38 103 41 96 40Z','#2712244a')+
      p(cheek,shade)+p('M95 45 100 42 110 45 112 48 101 46 98 48ZM115 45 122 41 122 45 116 48Z',shade)+
      p('M116 51 119 51 121 50 120 56 118 57Z',light)+
      p('M101 55 107 52 110 52 105 54Z',light)+
      p('M112.4 46Q112.6 51.6 116.8 54.2L114.4 55.8 109.9 55 112.6 53.8Z',shade)+
      fine('M114.3 55.5 116.6 54.3 115.1 52.9M110.2 54.8 111.5 54.65',lips,.65)+
      fine('M114 49.8 115 52',light,.85)+
      p(mage?'M95 48 69 37Q78 53 89 57L95 58Z':'M95 49Q84 41 87 53Q90 59 95 58Z',skin,ink,1.2)+
      p(mage?'M91 50 75 41 88 54 90 53 89 50Z':'M89 49Q92 48 93 53L91 56 90 52Z',shade)+
      fine('M89 50 92 52 91 54',lips,.75)+
      dot(90,57,1.5,gold,ink)+
      joint('eyes',108,49,eyes)+p(arch,ink)+p('M115 44Q120 40 123 40L122 42 116 45Z',ink);
    if(h.fighter)s+=fine('M103 35 101.5 42M100 51 96.5 59','#91372d',1.25)+fine('M101 51 98 57',light,.56);
    if(thief)return s;
    s+=p(bard?'M103 58 110 59 114 58 118 58 115 61 111 62 107 61Z':'M105 60 110 58.6 112 59 114 58.6 117.5 60 113 62.3 109 62Z',lips)+fine('M110 61.2 113 61.5','#faac90',.7);
    s+=fine(bard?'M104 58.9Q111 62 117.5 58.5':'M105 60.8 110 60 117 60.4',ink,.85)+fine('M109 63.3 113 63.3',shade,.7);
    if(bard)s+=many(7,i=>dot(99+i*1.35,54+(i*3%5)*.49,.37,'#a45233'));
    return s;
  }
  function face(h) {
    const { f, mage, holy, bard, thief, c: [shade,mid,light,hi] } = h;
    const hair = mage || holy ? 'url(#haHair)' : bard || (thief && f) ? '#aa4021' : '#261e29';
    const gleam = mage || holy ? white : bard || thief ? '#ff9750' : '#78515a';
    let back = '';
    if (holy) {
      back = joint('halo',104,44,
        dot(104,44,35,'#ffb83c14',gilt) + dot(104,44,31,'none','#a67236') +
        Array.from({length:12},(_,i) => at(`rotate(${i*30} 104 44)`,
          p('M101 12 104 3 107 12 104 16Z',gold))).join(''));
    }
    if (thief) {
      back += p('M69 83 73 43 70 30 88 14 112 10 134 34 140 47 131 71 116 84Z',shade,ink,3);
    } else if (mage && !f) {
      back += joint('locks',85,39,
        p('M98 22Q76 20 57 8L71 28 51 24 74 42 61 39 85 60 102 37Z',hair,ink,2.4) +
        edge('M65 16 87 30M64 30 88 38',white));
    } else if (f || bard) {
      back += joint('locks',85,39,
        p('M88 30C57 31 79 65 38 61Q48 70 62 68Q47 82 32 75Q46 96 75 78L68 93 98 68 123 77 120 33Z',hair,ink,2.7) +
        p('M82 34Q70 79 44 79Q78 90 91 40M114 36 118 68 126 80 114 76Z','#24112f77') +
        edge('M78 42Q68 67 46 63M73 69Q61 82 49 81',gleam));
    }
    let head=f?heroine(h):veteran(h);
    if (thief) {
      // Wrap the cloth behind both cheeks, including the far edge of the jaw.
      head += p('M84 47 103 51.8 114 50 121 52 126 47 128 54 125 69 114 79 105 79 86 67Z',ink,ink,1.4) +
        p('M88 52 103 55 114 52 121 54 126 50 123 61 118 68 111 71 96 65Z','#1b3040') +
        p('M90 53 104 56 119 54 114 57 102 59 115 63 96 60 112 69 97 65Z','#396071') +
        p('M120 56 125 51 122 60 118 64Z','#345366') +
        fine('M91 52 103 54.8 114 51.8 121 53.8 126 49.8M103 67 112 70 119 65','#68b9b6',.72)+
        p('M72 72 75 41 70 30 88 14 112 10 133 34 136 43 118 34 98 41 88 64 97 76Z',mid,ink,2.6) +
        p('M74 31 89 16 111 12 94 27 118 21 91 35 83 57 82 40Z',light) +
        p('M82 71 86 40 115 26 133 40 115 35 96 43Z',shade) +
        edge('M86 63 95 42 116 33 132 40',hi,2) + edge('M73 30 89 16 110 11',hi) +
        (f ? p('M90 42Q97 55 86 69L93 64 89 81Q104 65 96 43Z',hair,ink,1) +
          p('M75 41Q80 66 66 66L73 68Q60 76 48 66Q57 81 76 73Q69 82 59 83Q81 85 83 63Z',hair,ink,1.7) +
          edge('M88 23 107 16 119 26',gilt,2.3) + jewel(112,29,6,hi) + jewel(84,58,4,hi) : '');
    } else {
      if(!f && h.fighter)head+=p('M83 47 77 33 81 34 75 20 85 24 84 14 95 19 98 10 103 17 118 12 116 18 127 21 128 34 123 39 116 30 109 33 100 31 94 38 92 51 88 46Z',hair,ink,2.2)+
        p('M82 28 91 31 89 22 99 27 101 20 105 24 115 18 110 26 120 22 115 28 99 28 90 40Z','#664048')+
        fine('M81 25 87 27M89 20 94 23M102 22 111 17M118 21 124 25 126 32M84 37 88 40M84 40 88 43','#ad7461',1.15);
      else head += p('M90 55 82 50 77 34 82 36 79 23 89 26 93 17 95 21Q123 9 126 39L117 35 119 39 109 34 96 40 92 51 89 46Z',hair,ink,2.3) +
        p('M84 34 91 28 87 34 101 23 96 31 112 23 98 35 90 39 88 46Z',gleam) +
        edge('M97 23Q113 16 121 29M83 29 85 43',gleam,1.6);
      if(f||!h.fighter)head+=fine('M89 37Q96 29 106 26M85 27 87 37M97 37Q107 26 116 31L121 35M110 24Q118 24 125 35M82 34 85 41',gleam,.9)+
        fine('M90 28 93 24 92 32 100 23M102 32Q111 25 117 29M111 32 116 38','#180f2055',.8);
      if (f) head += p('M107 27Q89 37 96 52L91 66 91 50 85 42Q84 27 107 27Z',hair,ink,1.3) +
        edge('M92 48Q88 36 101 29',gleam) + jewel(88,58,3,hi);
      if (f && (bard || mage || holy)) head += joint('locks',83,44,
        p('M88 34C67 45 93 58 74 69Q61 74 67 89L70 78Q75 97 59 101Q79 105 82 83Q98 78 88 65Q82 52 92 43Z',hair,ink,1.8) +
        edge('M83 47Q91 62 79 72T74 93',gleam,2.1));
      if (holy || mage) head += p('M88 33 105 35 111 24 116 34 124 32 118 38 105 39Z',gold,ink,1) + jewel(111,34,4,mid);
      if (bard) head += p('M68 38Q82 33 84 19L110 14 125 30Q137 30 145 22Q139 42 110 39L69 48 56 39Z',f?'#95294e':shade,ink,3) +
        p('M63 40 124 30 108 36 73 45Z',gold) + edge('M85 21 109 16 120 28',light,2) +
        joint('plume',78,37,p('M80 36C64 -4 40 8 22 17L45 18 38 22 58 24 54 27Q72 27 80 36Z',f?'#ffcd72':'#f37731',ink,2) +
          edge('M32 16Q63 10 79 35',white,2)) + jewel(78,36,6,hi);
    }
    if((f||bard)&&!thief)back+=fine('M82 45Q76 72 54 69M83 56Q72 81 40 78M81 66Q69 85 53 85M83 61Q74 73 73 85',gleam,1.1);
    if(bard)head+=fine('M61 40 90 37 119 32M95 21 108 18 115 26M75 26 61 23M71 23 64 15M58 16 48 20M58 15 50 12',silk,.85);
    if(thief)head+=fine('M79 44 76 32 91 19 109 14M85 49 89 37 114 24 126 31',light,1.1);
    return back + head;
  }

  function cloak(h) {
    const [shade,mid,light,hi] = h.cloak ? ['#50271a','#aa5d18','#f6af34',white] : h.c;
    const hem = h.thief ? '9 201 37 187 29 206 62 190 57 211 110 190' :
      h.bard ? '12 175 43 192 82 179 110 184' : '7 215 36 205 68 228 115 213';
    return joint('cape',96,81,
      surface(`M113 72Q64 56 47 104C31 132 43 153 6 180L20 178  ${hem} 146 226 133 95Z`,shade,h.cloak?'brocade':'twill',ink,3) +
      p('M88 74C32 87 61 145 9 178L35 170 24 181Q62 182 74 138L52 169 89 136Z',mid) +
      p('M79 77Q53 87 47 130L57 115Q46 153 27 166Q63 157 67 104Z',light) +
      edge('M80 76Q53 80 44 124Q38 153 12 174',hi,1.5) +
      p('M65 131 55 175 22 205 39 178 31 182Z','#0a07133d')+
      fine('M21 179 41 166 53 149M33 176 50 165M37 163 50 150',light,1.1)+
      edge(`M20 178 ${hem} 144 225`, h.cloak ? white : light,2.5) +
      (h.cloak ? sun(45,180,13,mid) : ''));
  }

  function legs(h) {
    const [shade,mid,light,hi] = h.c;
    const plate = h.heavy ? h.metal : '#48303a';
    function leg(front) {
      const shape = p('M-16 0 14 0 13 32 9 54 3 86 -14 91 -13 60 -19 44Z',dark,ink,3) +
        p('M2 19 13 11 10 38 -7 46 4 31 -10 34Z','#533948') +
        p('M-18 50 10 44 12 63 6 80 7 98 24 104 26 112 -14 112 -15 85 -20 64Z',ink,ink,2) +
        surface('M-16 57 10 52 3 92 -9 96Z',plate,h.heavy?'steel':'hide') +
        p('M-13 65 -9 92 -15 86M-12 99 5 96 21 105 10 102 1 106 -12 106Z',leather) +
        p('M-18 49 -6 40 11 44 12 54 0 64 -17 59Z',plate,ink,2) +
        edge('M-15 58 0 62 11 54M-11 88 5 84M-10 94 4 90',h.heavy?gilt:'#bf885d',2) +
        p('M-1 67 7 60 2 80Z',h.heavy?white:'#ba8468') +
        edge('M8 100 19 104 21 107',h.heavy?white:gilt,1.8) +
        fine('M-12 108 2 108 13 109 23 108M-12 100 2 98 7 102','#a9764b',1.25)+
        fine('M-8 66 -4 82 0 84M-4 64 -1 76M1 97 4 99',h.heavy?ink:'#c99766',.8)+
        p('M-15 80 -5 81 7 77 6 81 -6 85 -15 84Z',leather,ink,.9)+
        at('translate(-6 82) rotate(-8)',p('M-3 -2H3V2H-3Z',leather,gilt,1)+fine('M0 0H3',white))+
        dot(-13,54,1.3,gilt,ink)+dot(7,51,1.3,gilt,ink)+
        (h.heavy ? jewel(-1,51,5,mid) : edge('M-10 66 3 80M6 65 -9 82',gilt));
      const x = front ? 122 : 78;
      const spread = h.thief ? 21 : h.bard ? 6 : h.mage ? 4 : 12;
      const angle = front ? spread * .72 : -spread;
      const width = h.heavy ? 1 : h.f ? .8 : .9;
      return joint(front?'lead':'trail',x,158,at(`translate(${x} 158) skewX(${angle}) scale(${width} 1)`,shape));
    }
    const tail = h.mage ? 'M75 143Q69 199 36 243L73 235 96 249 112 183 122 233 156 245Q129 179 123 145Z' :
      'M73 142 122 141 140 183 122 181 108 200 94 181 57 190Z';
    return leg(false) + leg(true) + p(tail,shade,ink,2.6) +
      p(h.mage?'M83 150 102 163 93 239 70 231 49 237Q79 205 83 150ZM120 162 150 237 128 228Z':
        'M79 150 112 149 108 195 94 174 62 186Z',mid) +
      p(h.mage?'M88 159Q81 215 59 231L77 225 90 233 85 221 95 175Z':'M87 154 78 175 90 167 104 184 100 156Z',light) +
      Materials.layer(tail,h.mage||h.bard?'brocade':'twill',.8) +
      edge(h.mage?'M51 235 73 229 94 242 107 170M126 227 149 237':'M64 184 94 177 107 194 117 152',hi,1.7) +
      (h.mage ? fine('M56 228 73 224 92 236 103 169M126 222 145 231M91 229 88 220 96 207 89 201 95 181',gilt,1.2)+
        jewel(91,218,3,hi)+jewel(76,228,3,hi):
        fine('M91 157 93 171 106 188 112 158M65 180 89 174',gilt,.95))+
      (h.heavy ? p('M65 149 89 153 89 175 58 182Z M117 151 130 147 142 174 122 169Z',plate,ink,2) +
        edge('M63 167 87 162M121 160 136 163',gold,3) : '');
  }

  function torso(h) {
    const [shade,mid,light,hi,shadow] = h.c;
    const plate = h.metal;
    const material = h.heavy ? plate : h.mage || h.bard ? mid : leather;
    const waist = h.f ? '118 134 126 149 72 149 83 134' : '124 136 128 150 70 150 76 136';
    let coat = p('M89 60 112 61 121 94 81 87Z',shadow,ink) +
      surface(`M68 83 91 73 105 83 117 74 131 90 136 110 ${waist} 62 108Z`,material,
        h.heavy?'steel':h.mage||h.bard?'brocade':'hide',ink,3) +
      p('M65 93 80 97 89 117 110 128 128 117 122 137 88 148 76 136Z','#1b132484') +
      p('M112 92 129 92 133 108 111 119 116 104Z',h.heavy?white:light) +
      edge('M77 106 107 123 133 111M81 120 105 132 125 123',ink,2.5) +
      edge('M81 109 107 125 130 115',h.heavy?gilt:hi);
    if (h.holy) coat += sun(108,105,14,mid);
    if (h.armor === 'studded' || h.armor === 'scale') {
      coat += [0,1,2].map(row => [0,1,2,3].map(col => {
        const x = 89 + col*10 + row%2*4, y = 104 + row*8;
        return h.armor === 'scale' ? at(`translate(${x} ${y})`, p('M-5 -3H5L0 6Z',steel,ink,1)) :
          dot(x,y,2,gold,ink);
      }).join('')).join('');
    }
    if (h.mage) coat += p('M69 89 54 48 87 70 107 98 124 67 140 57 130 89 108 128Z',shade,ink,2) +
      edge('M56 51 107 121 138 59M71 74 106 108 127 79',gold,3) + jewel(106,104,10,light);
    else if (h.bard) coat += p('M86 78 107 86 124 76 116 99 106 113 95 95 87 96Z',white,ink) +
      edge('M95 83 104 95 116 87M94 94 106 101 115 95','#af7452') + jewel(106,90,6,light);
    else coat += p('M64 76 84 61 94 69 115 75 127 65 125 81 105 93 75 86Z',mid,ink,2.5) +
      p('M76 71 103 82 123 75 106 88Z',light) + edge('M75 73 104 83 121 78',hi);
    if (h.thief || h.fighter) coat += p('M74 91 82 86 128 136 118 142Z',leather,ink) +
      edge('M80 94 119 137','#e7ac74',1.4) + jewel(97,111,5,shade);
    if(h.heavy) coat+=fine('M110 121 115 115 125 113 130 106M101 117 96 110 86 108M111 128 122 124M94 129 103 133',gilt,1.05)+
      fine('M117 88 127 92 131 101M124 104 121 110M120 105 119 108',silk,1.25)+
      many(3,i=>dot(115+5*i,120-i*2,.95,gold,ink));
    if(h.fighter||h.thief)coat+=many(7,i=>at(`translate(${84+i*5} ${93+i*5.45})`,fine('M0 0 2 2','#e1b979',.75)))+
      at('translate(95 114) rotate(-41)',p('M-5 -3H5V3H-5Z',leather,gold,1.8)+fine('M0 0V3',white));
    if(h.mage)coat+=fine('M77 87 105 119 130 80M82 88 106 113 121 96M90 127 103 134 121 124',gilt,.85)+
      dot(100,122,1.5,gold)+dot(106,126,1.5,gold)+dot(112,122,1.5,gold);
    return coat + p('M73 135 103 141 126 133 130 149 103 157 70 149Z',leather,ink,3) +
      edge('M74 138 103 143 126 136M75 148 104 154 127 147','#b47a48') +
      [80,90,118].map(x => dot(x,146,1.8,gilt)).join('') + jewel(105,147,10,light) +
      p('M68 143 84 147 80 167 62 165Z',leather,ink,2) +
      fine('M65 162 78 164 82 155M69 145 82 148','#a87147',.8)+
      edge('M67 150 74 156 82 153',gilt) + dot(74,157,2,gold);
  }

  function shoulder(h) {
    const [shade,mid,light,hi] = h.c;
    if (h.heavy) return surface('M42 110 45 88 63 73 80 79 91 102 72 118Z',h.metal,'steel',ink,3) +
      p('M47 95 64 81 83 93 67 88Z',white) +
      p('M43 101 64 94 88 101 80 111 59 106 44 110Z',steel,ink,2) +
      edge('M43 98 64 91 86 98M43 108 62 103 81 110',gold,3.4) +
      (h.holy? p('M54 88 38 66 61 75 71 88 55 79 63 89Z',gold,ink,1.2) : '') +
      fine('M46 96 64 87 83 95M47 111 59 109 73 113',gilt,1)+
      dot(49,102,1.6,gold,ink)+dot(79,103,1.6,gold,ink)+
      jewel(66,94,6,mid);
    if (h.bard) return p('M48 115Q31 86 66 75Q91 75 80 111L64 122Z',light,ink,3) +
      p('M61 79Q44 90 52 110L56 98 53 109 60 114Q53 93 69 81Q61 96 66 114L71 111 76 85 77 106 81 92 75 79Z',shade) +
      edge('M49 111 65 118 78 110',gold,4);
    return p('M37 106 57 77 82 72 87 96 73 113Z',mid,ink,3) +
      p('M42 103 62 83 82 78 71 85Z',light) + edge('M41 104 73 110 85 93',hi,2) + jewel(73,98,7,light);
  }

  function weapon(id,flame) {
    if (!id) return '';
    if (id === 'shortbow' || id === 'longbow') {
      return at(id === 'shortbow'?'scale(.8)':'scale(1)',
        joint('string',-10,0,edge('M-11 -84 -20 0 -11 84','#f8eaca')) +
        edge('M-11 -84Q-16 -72 0 -57Q23 -41 0 0Q23 41 0 57Q-16 72 -11 84',ink,9) +
        edge('M-11 -84Q-16 -72 0 -57Q23 -41 0 0Q23 41 0 57Q-16 72 -11 84',gold,5));
    }
    if (['staff','scepter','abyss_scepter'].includes(id)) {
      const end = id === 'staff'?148:35;
      return edge(`M0 ${end}V-60`,ink,10) + edge(`M0 ${end}V-60`,gold,5) +
        p('M-4 -46 -18 -68 -12 -85 -8 -66 0 -60 8 -66 12 -85 18 -68 4 -46Z',gold,ink) +
        joint('spark',0,-75,jewel(0,-75,11,id==='abyss_scepter'?'#ff388c':'#bd85ff'));
    }
    const haft = edge('M0 24V-66',ink,10) + edge('M0 22V-66',gold,5) + jewel(0,23,5,'#c64332');
    if (id === 'warhammer') return haft + edge('M0 -12V-55M0 10V20','#ad7248',4.5)+
      fine('M-1 -13V-54M-1 11V20',silk,1)+
      many(6,i=>edge(`M-3 ${-19-i*5}l6 -3`,ink,1.7))+
      p('M-6 -54H6L4 -48H-4Z',gold,ink,1.3)+
      p('M-20 -85 -7 -79 8 -79 20 -85 24 -80 24 -54 19 -50 7 -57 -8 -57 -19 -50 -24 -54 -24 -80Z',gold,ink,2.6) +
      p('M-19 -78 -10 -75 -10 -61 -19 -56ZM11 -75 20 -79 20 -56 11 -61Z',steel,ink,1) +
      edge('M-22 -80 -22 -55M21 -79V-56',silk,1.3)+
      fine('M-16 -75 -13 -68 -16 -61M16 -75 13 -68 16 -61',gold,1.5)+sun(0,-68,10,'#b9442b');
    if (id === 'greataxe' || id === 'battleaxe') return haft +
      [1,...(id==='greataxe'?[-1]:[])].map(side=>at(`scale(${side} 1)`,
        p('M-4 -80Q18 -76 24 -91Q40 -66 24 -42Q18 -56 -4 -56Z',steel,ink,3) +
        edge('M24 -85Q35 -64 24 -47',white,3))).join('') + jewel(0,-68,7,'#ad3a32');
    const blade = id === 'rapier' ? 'M-3 -18 0 -108 3 -18Z' : 'M-7 -18 -6 -85 0 -106 6 -85 7 -18Z';
    return at(id==='dagger'?'scale(.87 .85)':'scale(1)',
      at(id==='dagger'?'translate(0 -8) scale(1 .53)':'scale(1)',
      (flame ? joint('fire',0,-20,
        p('M-6 -20Q-20 -41 -11 -72L-8 -52Q1 -86 -4 -114Q12 -100 8 -69L13 -81Q20 -43 6 -20Z','#ff6315') +
        p('M-7 -23Q-13 -50 0 -92L8 -34Z','#ffde58')) : '') +
      p(blade,flame?'url(#haFire)':steel,flame?'#ffe89a':ink,2) +
      edge('M0 -99 0 -23',flame?'#fffad1':'#ecfaff',1.4) +
      (id==='rapier'?'':fine('M-4 -80 -5 -25 0 -21 5 -25 4 -80M-4 -54 4 -59',silk,.85)+
      p('M0 -42 2 -31 0 -26 -2 -31Z',gold,ink,.65)))+
      edge('M0 -16V19',ink,9) + edge('M0 -16V19',leather,5) +
      fine('M-2 9V18M-2 -15V-9',gilt,1.4)+edge('M-3 13 3 12M-3 16 3 15',gold,1.55)+
      p('M-20 -24 -7 -18 7 -18 20 -24 17 -16 3 -12 -3 -12 -17 -16Z',gold,ink,1.6) +
      (id==='rapier'?edge('M-13 -17C-24 0 -18 23 5 18M-14 -14Q1 2 15 -14',gold,3):'') +
      jewel(0,-16,6,'#cb3e2e') + jewel(0,20,5,'#b9432b'));
  }

  function grip(h) {
    const armor=h.heavy, mat=armor?steel:'#53332d', bright=armor?'#ccdfdf':'#cc8955';
    const fingers=many(4,i=>at(`translate(${[.1,1,.6,-.6][i]} ${-8.6+4.4*i})`,
      p('M-3 .8Q0 -.5 6 0L9 1Q11 2.5 9 4.3L6 4.8 -2 4.7 -4 3Z',mat,ink,.96)+
      p('M1 .85 6 .65 8 1.7 5 1.5 1 2.7Z',bright)+
      fine('M5 1 5 3.8M-1 1.4 0 3.7',ink,.55)));
    return p('M-12 -2 -6 -10 3 -10 8 -6 8 6 3 10 -6 9 -11 6Z',mat,ink,1.8)+
      p('M-11 0 -7 -5 -5 5 0 9 -8 7Z','#201825')+fingers+
      p('M-10 -1Q-9 -6 -6 -10L0 -12 6 -10Q8 -8 5 -6L.5 -6 -3 -1 -6 1Z',mat,ink,1.25)+
      p('M-7 -5 -5 -9 0 -11 5 -9 -1 -9Z',bright)+fine('M-1 -10.5 -2 -7M-9 2 -5 4 -5 7',ink,.75)+
      (armor?fine('M-9 2 -6 5 -6 7M-5 -3 -2 -7',gilt,1.15):fine('M-9 1 -6 4M-7 -5 -5 -7','#b06d43',.8));
  }
  // Тыльная сторона перчатки. Рукоять проходит за костяшками, клинок выходит у мизинца.
  function daggerGuard(h) {
    const mat=h.heavy?steel:'#57342d', shine=h.heavy?'#ccdfdf':'#cc8955';
    const hand=p('M-12 -6 -3 -10 6 -9 10 -5 9 6 5 10 -4 9 -12 5Z',mat,ink,1.6)+
      p('M-11 0 -3 5 5 5 6 9 -4 8 -11 5Z','#211825')+
      many(4,i=>at(`translate(${[1,2,1,-1][i]} ${-9+i*4.6})`,
        p('M0 1 5 0 8 1 8 4 3 4.7 -1 3.5Z',mat,ink,.95)+
        fine('M1 1.5 5 1 6 2',shine,1)))+
      p('M-9 -5 -5 -10 1 -12 6 -10 4 -8 -2 -8 -5 -5Z',mat,ink,1.25)+
      fine('M-8 -5 -4 -9 1 -11M-7 -2 -3 -4',shine,1);
    // Общая ось от локтя до кулака сохраняется на всём замахе.
    return at('translate(37 124) rotate(47)',cuff(h,0,0,28,0)+
      at('translate(35 0)',at('rotate(180)',weapon('dagger'))+hand));
  }
  function sleeve(h) {
    const [shade,mid,light,hi]=h.c;
    return p('M119 82 136 81 143 96 151 123 150 138 142 144 133 139 128 117 117 103Z',shade,ink,2.4)+
      p('M125 85 136 84 142 104 133 117Z',mid)+
      p('M130 105 145 100 149 110 133 119Z',h.heavy?steel:leather,ink,1.5)+
      edge('M133 108 146 103M135 115 147 109',gold,1.7)+
      p('M118 92 121 77 132 78 141 88 145 104 128 101Z',h.heavy?h.metal:mid,ink,2)+
      edge('M125 79 135 83 142 98 133 96',gold,2.5)+
      fine('M136 86 140 96M137 119 146 115M136 123 143 120',hi,.9);
  }
  // Наруч от локтя к запястью.
  function cuff(h,x1,y1,x2,y2) {
    const d=Math.hypot(x2-x1,y2-y1),a=Math.atan2(y2-y1,x2-x1)*180/Math.PI;
    const mat=h.heavy?steel:leather;
    return at(`translate(${x1} ${y1}) rotate(${a}) scale(${d/31} 1)`,
      p('M-7 -5 0 -11 12 -10 27 -6 33 -5 33 6 23 7 11 11 1 11 -7 6Z',mat,ink,2.1)+
      p('M-7 0 1 5 13 3 28 1 30 5 11 10 0 10 -7 6Z','#100d198c')+
      p('M2 -9 14 -8 26 -6 11 -5 5 -4Z',h.heavy?silk:'#b17853')+
      p('M-5 -10 1 -12 8 -10 6 -2 9 9 1 13 -7 8 -10 -3Z',h.heavy?h.metal:h.c[0],ink,1.5)+
      edge('M-6 -7 0 -10 6 -8M-5 7 1 10 6 8',gold,1.7)+dot(0,0,2.2,gold,ink)+
      p('M20 -8 23 -9 27 -8 26 0 28 7 23 9 20 7Z',gold,ink,1.25)+
      fine('M23 -7 22 0 24 7',silk,.85)+
      (h.heavy?fine('M9 -8 12 -2 10 8M14 -8 16 -2 14 7',ink,1.1):
        fine('M10 -6 17 6M16 -6 11 7',gilt,1.1)));
  }
  function magic(h) {
    const [shade,mid,light,hi,shadow,skin]=h.c;
    return p('M36 126 26 121 15 121 12 116 11 111Q9 109 8 112L8 119 13 125 20 132 32 134Z',shadow,ink,1.4)+
      p('M30 127 24 122 14 122 9 118 6 111Q4 109 3 112L4 119 10 126 19 131Z',skin,ink,1.15)+
      p('M29 131 22 126 13 125 8 122 4 116Q2 115 2 118L5 125 12 130 23 134Z',skin,ink,1.1)+
      p('M33 126 27 121 26 115Q25 113 23 115L22 120 24 125 20 128 14 129 10 127 6 123Q4 122 5 125L9 130 16 134 25 135 31 134Z',skin,ink,1.15)+
      p('M30 130 24 134 16 133 10 130 18 131 23 129 26 124Z',shadow)+
      fine('M24 116 24 120M8 119 13 123M11 125 18 127M16 130 21 130',silk,.8)+
      edge('M29 133 35 123',gold,2.6)+
      at('translate(0 -5)',joint('spark',19,96,dot(19,99,31,'url(#haAura)')+
      p('M20 115Q3 115 4 95L10 101C3 85 22 81 15 64Q34 77 27 94Q35 89 34 83C45 100 32 114 20 115Z',mid,'#d58aff',1.25)+
      p('M19 113Q7 110 10 100L15 104Q12 92 23 78Q20 96 26 99L32 94Q32 109 19 113Z',light)+
      p('M18 111Q12 105 18 97L19 101 23 93 25 104Z',hi)+
      jewel(20,103,7,'#fff6ff')+
      fine('M8 106Q17 121 32 107M15 88Q20 83 19 77',silk,.9)+
      dot(4,84,1.3,hi)+dot(30,73,1,hi)+dot(1,111,.8,white)+dot(40,92,.9,hi)));
  }
  function musician(h) {
    const [,mid,,,shadow,skin]=h.c;
    const far=sleeve(h)+cuff(h,143,131,152,112);
    const lute=at('translate(89 148) rotate(58)',
      p('M-5 -22 -5 -88 -8 -99 -5 -110 5 -110 8 -98 5 -88 5 -22Z','#914421',ink,2)+
      p('M-4 -91H4V-19H-4Z','#362021',ink,.8)+
      many(3,i=>edge(`M-10 ${-93-i*5}H10`,gold,2.5))+
      many(10,i=>fine(`M-4 ${-85+i*5}H4`,gilt,.6))+
      p('M-31 13C-31 -6 -13 -15 -8 -29H9C14 -15 34 -5 34 15Q34 45 2 47Q-31 46 -31 13Z','#723025',ink,2.2)+
      p('M-29 12C-28 -6 -11 -17 -7 -30H7C12 -17 29 -6 29 12Q29 41 0 42Q-29 41 -29 12Z','#ce7e3c',ink,1.4)+
      p('M-26 12Q-25 0 -6 -25L-1 -25 -1 39Q-26 38 -26 12Z','#e8a34e')+
      Materials.layer('M-29 12C-28 -6 -11 -17 -7 -30H7C12 -17 29 -6 29 12Q29 41 0 42Q-29 41 -29 12Z','wood',.66)+
      fine('M-22 0C-42 48 38 53 24 3M-13 30Q0 41 13 30',white,1.15)+
      dot(0,3,13,'#854020',ink)+dot(0,3,11,gold,ink)+dot(0,3,9,ink)+
      many(12,i=>at(`rotate(${i*30} 0 3)`,p('M-1 -7 0 -9 1 -7 0 -5Z',white)))+
      edge('M-11 24H11',ink,5)+many(5,i=>fine(`M${i*1.35-2.7} -103L${i*1.7-3.4} 25`,silk,.51))+
      fine('M-16 20Q-21 27 -13 29M16 20Q21 27 13 29',ink,1.25));
    const hold=at('translate(152 109) rotate(-32)',
      p('M-8 0 -8 7 -4 13 6 13 10 7V0Z',shadow,ink,1.3)+
      many(4,i=>at(`translate(${i*4.6-7} ${[1,-1,1,3][i]}) rotate(${[-9,-5,2,12][i]})`,
        p('M-2 2 -2 -4Q0 -7 2 -5L2 2 3 6 1 9 -1 8Z',skin,ink,1)+fine('M-1 1H1M0 -3V-1',shadow,.7))));
    const pluck=at('translate(80 139) rotate(21)',
      p('M-6 -6 4 -8 11 -6 16 -3 13 4 5 8 -5 6Z',skin,ink,1.7)+
      many(4,i=>at(`translate(${i<2?11:10-(i-2)*2} ${-4+i*3.4}) rotate(${i*7})`,
        p(`M-4 -1 4 -1 8 ${i==0?1:2}Q10 5 7 5L3 3 -3 2`,skin,ink,.95)+fine('M3 0 2 2',shadow,.6)))+
      p('M-2 -5 4 -10 12 -10 16 -8Q17 -6 12 -6L7 -6 3 -3',skin,ink,1.1)+fine('M2 -7 10 -9',silk,.9));
    return {right:far,left:p('M47 93 69 102 58 140 38 145 36 129Z',mid,ink,2.5)+
      shoulder(h)+lute+hold+joint('strum',46,137,cuff(h,46,137,76,138)+pluck)};
  }
  function arms(h) {
    const [shade,mid,light,hi]=h.c;
    const tilt=h.weapon==='rapier'?14:h.weapon==='dagger'?24:h.holy?6:9;
    const held=weapon(h.flame?'longsword':h.weapon,h.flame);
    const right=joint('arm',127,91,sleeve(h)+
      joint('elbow',143,133,cuff(h,143,133,164,115)+
        at('translate(166 112)',joint('wrist',0,0,held?at(`rotate(${tilt})`,held+grip(h)):'')+
          (held?'':grip(h)))));
    let left=p('M50 95 76 101 64 135 56 145 37 135Z',h.heavy?steel:shade,ink,2.4)+
      p('M49 103 66 109 60 128 45 124Z',h.heavy?'#363443':mid)+
      edge('M44 120 62 126M47 114 65 120',gold,2)+
      fine('M46 111 53 115M52 121 59 123',white,.8)+shoulder(h);
    if(h.shield){
      left+=cuff(h,46,136,68,151)+
        joint('shield',54,161,at('translate(12 17) rotate(-10 45 160) scale(.93 .93)',
          p('M16 139 45 116 81 131 81 165Q75 196 48 211Q21 193 16 168Z',leather,ink,3.2)+
          p('M11 132 44 112 79 126 77 165Q72 192 47 207Q17 194 12 164Z',gold,ink,2.7)+
          p('M17 136 44 119 73 130 71 165Q65 187 47 199Q23 185 19 163Z',shade,ink,1.7)+
          p('M44 120 71 132 69 163 46 195Z',mid)+
          edge('M22 139 44 125 68 134M25 168 45 190 65 169',gilt,1.65)+
          fine('M14 134 43 115 73 127M15 146 17 164 27 182M52 199Q68 185 73 168',silk,1.25)+
          fine('M25 146 32 140M62 145 67 140M25 151 30 146M56 178 63 170','#ffffff44',1.1)+
          (h.holy?dot(45,155,20,shade,gilt)+sun(45,155,24,mid):p('M24 144 42 150 45 131 49 150 66 140 62 151 51 156 46 182 40 156 29 154Z',gold,ink,1.3)+jewel(45,154,7,light))+
          [[16,135],[74,130],[22,177],[68,177],[47,200],[15,153],[74,153],[44,116]].map(([x,y])=>dot(x,y,1.8,gold,ink)+dot(x-.5,y-.4,.65,white)).join('')));
    }else if(h.thief){
      left=p('M53 88 76 103 45 134 28 122 37 108Z',leather,ink,2.2)+
        p('M40 107 62 112 52 122 37 115Z',mid)+
        edge('M39 110 55 120M35 116 49 125',gold,1.8)+shoulder(h)+daggerGuard(h);
    }else if(h.mage){
      left+=p('M43 112 70 111 66 145 45 166 48 147 35 149Z',mid,ink,2)+
        p('M65 118 59 143 50 157 55 128Z',light)+edge('M39 146 54 142 49 159 64 143',gold,1.8)+
        cuff(h,58,139,32,129)+magic(h);
    }else{
      left+=cuff(h,48,134,67,151)+at('translate(69 154) rotate(34)',grip(h));
    }
    return {right,left:joint('guard',65,93,left)};
  }

  // В покое и при заклинании бард играет двумя руками. Во время выпада
  // подменяем только руки по обе стороны корпуса, сохраняя порядок слоёв.
  function stanceArms(h) {
    const combat=arms(h);
    if(!h.bard || h.shield || h.weapon!=='rapier')return combat;
    const music=musician(h);
    const layer=side=>`<g class="ha-playing">${music[side]}</g>`+
      `<g class="ha-dueling" opacity="0">${combat[side]}</g>`;
    return {right:layer('right'), left:layer('left')};
  }
  function character(cls,f) {
    return { c:palettes[cls], f, fighter:cls==='fighter', holy:cls==='paladin',
      mage:cls==='sorcerer', thief:cls==='rogue', bard:cls==='bard' };
  }
  function model(cls,f,gear) {
    const h = { ...character(cls,f), ...gear };
    h.heavy = h.armor === 'plate' || h.armor === 'chainmail';
    h.metal = h.armor==='plate' ? gold : h.holy ? 'url(#haPearl)' : steel;
    const {right,left} = stanceArms(h);
    const stance = h.thief ? 'translate(0 6) rotate(9 100 149)' : h.bard ? 'rotate(-4 100 149)' :
      h.mage ? 'rotate(-3 100 149)' : '';
    const upper = at(stance, right + torso(h) + left + joint('head',102,73,face(h)));
    return `<g class="ha-model ha-${cls}" transform="scale(.5)" stroke-linejoin="round" stroke-linecap="round">` +
      '<ellipse cx="97" cy="270" rx="96" ry="11" fill="url(#ddShadow)"/>' +
      joint('pose',100,262,cloak(h) + legs(h) + joint('chest',101,148,upper)) +
      '<g class="ha-trace" opacity="0"></g></g>';
  }

  function portrait(cls,f) {
    const h = character(cls,f);
    return `<svg class="ha-portrait" viewBox="55 2 94 94" aria-hidden="true" stroke-linejoin="round">` +
      torso({...h,heavy:h.holy||h.fighter,metal:steel}) + shoulder(h) + face(h) + '</svg>';
  }
  const sprites = {};
  for (const cls of Object.keys(palettes)) {
    for (const f of [false,true]) for (const cloak of [false,true]) {
      for (const flame of cls==='fighter'?[false,true]:[false]) {
        const key = cls + (f?'-f':'') + (cloak?'-cloak':'') + (flame?'-flame':'');
        sprites[key] = (gear = CLASSES[cls].start) => model(cls,f,{...gear,cloak,flame});
      }
    }
  }
  return { defs, sprites, portrait, accent: cls => palettes[cls][2] };
})();
