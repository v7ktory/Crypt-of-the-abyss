import {Materials} from './materials'
'use strict';

// Декорации привязаны к линии пола, а не к краям одного широкого рисунка:
// в портретной ориентации камин и стойка остаются в кадре.
export const TavernArt = (() => {
  const ink = '#160e12', brass = '#c78843', ember = '#fc8730';
  const many = (count, draw) => Array.from({length:count}, (_,i)=>draw(i)).join('');
  const path = (d, fill, stroke='none', width=1) =>
    `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
  const line = (d, color, width=1) => path(d,'none',color,width);
  const group = (transform, body) => `<g transform="${transform}">${body}</g>`;
  const circle = (x,y,r,c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const ellipse = (x,y,w,h,c) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${c}"/>`;
  const layer = (name,w,h,body) =>
    `<svg class="tv-${name}" viewBox="0 0 ${w} ${h}" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;
  const beam = (x,y,w,h) => group(`translate(${x} ${y})`,
    path(`M0 0H${w}V${h}H0Z`,'#4e281d',ink,1.3)+
    Materials.layer(`M0 0H${w}V${h}H0Z`,'oak',.9)+
    line(`M1 1H${w-1}`,'#ab6230',1.2)+line(`M1 ${h-1}H${w-1}`,'#291517',1.6)+
    [3,w-3].map(x=>circle(x,h/2,1.1,ink)+circle(x-.2,h/2-.4,.44,brass)).join(''));

  const defs = `<svg width="0" height="0"><defs>
    <radialGradient id="tvGlow">
      <stop stop-color="#ffca59" stop-opacity=".85"/><stop offset=".46" stop-color="#f5721c" stop-opacity=".38"/>
      <stop offset="1" stop-color="#f64612" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="tvFlame" x2="0" y2="1">
      <stop stop-color="#ed4212"/><stop offset=".56" stop-color="#ff9316"/><stop offset="1" stop-color="#ffda3a"/>
    </linearGradient>
    <linearGradient id="tvStone" x2=".24" y2="1">
      <stop stop-color="#665148"/><stop offset=".53" stop-color="#453538"/><stop offset="1" stop-color="#251b23"/>
    </linearGradient>
    <linearGradient id="tvWell" x2="0" y2="1">
      <stop stop-color="#0e0910"/><stop offset=".6" stop-color="#421915"/><stop offset="1" stop-color="#ec4810"/>
    </linearGradient>
    <pattern id="tvBond" width="56" height="23" patternUnits="userSpaceOnUse">
      ${many(2,row=>many(3,col=>group(`translate(${col*28-row*14} ${row*11.5})`,
        path('M.5 2 3 .5H24L27 2V9L25 11H2L.5 9Z',(col+row)%2?'#483638':'#533f3a',ink,.8)+
        line('M1.5 5V2.5L4 1.4H21M23 1.7L25 3','#8d6850',.7)+
        line('M4 9H19L21 8M9 4 13 3M5 5 6 6','#35232a',.9)+
        line(row?'M17 1 13 5 14 7 11 10':'M24 7 20 5 18 7',ink,.55))))}
    </pattern>
    <pattern id="tvOak" width="480" height="132" patternUnits="userSpaceOnUse">
      ${many(3,i=>group(`translate(0 ${44*i})`,
        path('M0 0H480V44H0Z',['#50291c','#48231c','#562b1f'][i])+
        group(`translate(${-i*59} 0) scale(2.4)`,Materials.layer('M0 0H260V18H0Z','oak',.57))+
        line('M0 42H480','#1c1114',4)+line('M0 1H480','#8c4626',2)))}
    </pattern>
  </defs></svg>`;

  function hearth(){
    // Сужение дымосборника переходит в сквозную трубу за потолочной балкой.
    const stack='M44 -400H93V22L121 60V72H16V60L44 22Z';
    const masonry=path(stack,'#21181d',ink,3)+path(stack,'url(#tvBond)')+
      path('M83 -400H93V22L121 60V72H102L83 24Z','#16091988')+
      line('M45 -400V22L18 60M94 26 116 58','#946042',1.2)+
      path('M40 17H97V23H40ZM34 32H103L107 38H30Z','url(#tvStone)',ink,1.4)+
      line('M41 18H96M35 33H102','#ae7750')+
      path('M16 65H121V155H16Z','#271c20',ink,2)+
      path('M16 65H121V155H16Z','url(#tvBond)')+
      path('M16 67H121V81L106 73H30L16 86Z','#180f16ba')+
      beam(9,58,119,9)+beam(14,67,109,4)+
      [18,106].map(x=>group(`translate(${x} 71)`,
        path('M0 0H13L10 8 7 14H3L0 8Z','#432421',ink,1.4)+
        line('M2 1 5 11H7L10 2',brass,.8)+circle(6,5,1.5,ink))).join('');
    const mouth=path('M30 154V119A38 38 0 0 1 106 119V154Z','url(#tvWell)',ink,3)+
      line('M34 151V118A34 34 0 0 1 102 118V150','#9b4d2d',2)+
      line('M36 116H50M86 116H101M36 128H52M81 128H101M40 104H55M82 104H96M44 117V128M92 117V128','#150e13',1.8);
    const arch=many(11,i=>group(`rotate(${(i-5)*180/11} 68 119)`,
      path(i===5?'M60 69H76L73 88H63Z':'M61.6 74 64 72H72L74.4 74 72.7 85H63.3Z',
        i===5?'#90664c':'url(#tvStone)',ink,1.2)+
      line('M64 83 72 83','#ad6035',1.1)+line('M64 74 70 73.5','#ab805f',.7)+
      line(i%2?'M70 80 67 78 68 75':'M65 81 67 77 69 77','#311b1f',.74)))+
      [20,102].map((x,j)=>many(3,i=>group(`translate(${x} ${119+i*11})`,
        path('M0 1 2 0H13L15 2V10L13 11H1Z','url(#tvStone)',ink,1.1)+
        line(j?'M2 2V9L5 10':'M13 1V9L9 10','#db7132',1.25)+
        line('M3 2H10M5 4H6','#ae7958',.8)))).join('');
    const log=(x,y,a)=>group(`translate(${x} ${y}) rotate(${a})`,
      path('M0 -4 35 -5 39 -2V5L1 4Z','#55221a',ink,1.5)+
      line('M1 -3 13 -2 17 0 28 -3 35 -3M6 3H20L28 1',ember,1.4)+
      ellipse(1,0,4.7,4.5,'#2b1011')+circle(1,0,3.2,'#ac4521')+circle(1,0,2,'#572019')+line('M1 0 3 2','#ffbc47',.8));
    const flame=(x,y,z,flip)=>group(`translate(${x} ${y}) scale(${flip?-z:z} ${z})`,
      `<g class="tv-flame">`+
      path('M0 0C-17 -5 -5 -22 -12 -32Q-5 -29 -4 -21C3 -32 -3 -39 7 -50C3 -33 15 -31 10 -16Q17 -20 16 -27C24 -13 14 2 0 0Z','url(#tvFlame)')+
      path('M0 0C-9 -4 -2 -12 -6 -20L0 -14Q5 -21 3 -32C15 -18 5 -19 11 -7L14 -13Q14 1 0 0Z','#ffe265')+
      path('M1 0Q-4 -5 3 -14L7 -7 9 -10Q9 -1 1 0Z','#fff2ab')+'</g>');
    const fire=ellipse(68,145,35,6,'#fa5210')+log(41,143,-12)+log(63,134,14)+
      flame(50,139,.55,true)+flame(81,138,.72,true)+flame(64,140,1,false)+
      log(46,145,-6)+log(91,145,188)+
      many(13,i=>`<circle class="tv-spark" cx="${45+(i*17)%47}" cy="${137-i%6*5}" r="${.45+i%3*.27}" fill="#ffcf54" style="animation-delay:-${i*.47}s"/>`)+
      path('M35 142H101V146H35ZM40 136H43V152H40ZM93 136H96V152H93Z','#1b1015')+
      line('M36 142H100M41 136V140M94 136V140','#d36124',.85)+
      many(6,i=>line(`M${49+i*7.5} 143v-5`,ink,2));
    return layer('hearth',136,166,
      ellipse(71,158,84,12,'#10070ba8')+masonry+mouth+arch+
      path('M13 151H123L133 157V163H4V157Z','url(#tvStone)',ink,2)+
      line('M7 157H130M18 152H120','#b96a37',1.2)+
      line('M37 152 33 157V163M99 152 104 157V163','#281822',1.6)+
      `<g class="tv-blaze">${circle(68,135,81,'url(#tvGlow)')}${ellipse(68,172,94,18,'url(#tvGlow)')}</g>`+fire);
  }

  function bottle(i){
    const [base,light]=[['#334633','#a0bf69'],['#77351d','#e69b44'],['#452839','#bd6261'],['#254041','#62aaa1']][i%4];
    const shape=['M-2 -23H2V-16Q6 -14 5 -9V0H-5V-10Q-6 -14 -2 -16Z',
      'M-2 -17H2V-12Q10 -7 5 0H-5Q-10 -7 -2 -12Z',
      'M-2 -26H2V-14L4 -11V0H-4V-11L-2 -14Z'][i%3];
    return path(shape,base,ink,1.25)+line('M-3 -9V-3M-1 -16V-13',light,1.25)+
      line(`M-2 ${[-23,-17,-26][i%3]}h4`,brass,2)+
      (i%2?path('M-4 -8H4V-3H-4Z','#aa773b')+circle(0,-5.5,1.7,'#762d20'):'')+
      line('M-3 -10V-8','#ffe2a5',.8);
  }
  function barrel(x,y,z){
    return group(`translate(${x} ${y}) scale(${z})`,
      ellipse(0,0,25,5,'#11090cb0')+
      path('M-17 0Q-25 -22 -17 -44H17Q25 -22 17 0Q0 6 -17 0Z','#69371f',ink,1.8)+
      Materials.layer('M-17 0Q-25 -22 -17 -44H17Q25 -22 17 0Q0 6 -17 0Z','wood')+
      path('M4 -44H17Q25 -22 17 0L4 3Q13 -21 4 -44Z','#200f1480')+
      line('M-10 -42Q-16 -23 -10 1M-2 -41V2M8 -42Q13 -22 9 2','#2b1516',1.2)+
      [-39,-24,-8].map((v,i)=>group(`translate(0 ${v}) scale(${i===1?1.12:1} 1)`,
        path('M-19 0Q0 4 19 0V4Q0 8 -19 4Z','#382a2a',ink)+
        line('M-18 1Q-6 3 6 3','#967053',.85)+circle(-11,3,1,brass))).join('')+
      ellipse(0,-44,18.3,4,ink)+ellipse(0,-44,17,3,'#90532c')+ellipse(0,-44,14,2,'#49241a'));
  }
  function bar(){
    const jug=path('M6 -16Q17 -19 14 -8Q12 -4 7 -5','none',ink,4)+
      line('M6 -16Q17 -19 14 -8Q12 -4 7 -5','#975632',2)+
      path('M-6 -22H6L5 -16Q14 -9 8 0H-8Q-15 -11 -5 -16Z','#a45a31',ink,1.4)+
      path('M2 -20H5L4 -16Q13 -9 7 -1H1Q7 -9 2 -15Z','#67301e')+
      line('M-6 -20H6M-10 -10Q0 -7 10 -10M-10 -7Q0 -4 10 -7','#f2b563',1.25);
    const shelf=(y,items)=>group(`translate(13 ${y})`,beam(0,0,128,5)+
      items.map(([x,size,item])=>group(`translate(${x} 0) scale(${size})`,item)).join(''));
    const shelves=shelf(47,[[12,1, jug],[40,.89,bottle(2)],[51,.84,bottle(6)],[73,.93,bottle(3)],
      [85,.92,bottle(7)],[107,1,bottle(0)],[118,.81,bottle(1)]])+
      shelf(79,[[8,.86,bottle(8)],[19,1,bottle(9)],[32,1,bottle(10)],
        [57,.81,mug()],[73,.81,mug()],[89,.81,mug()],[113,1.05,jug]]);
    return layer('bar',154,166,
      path('M7 9H147V159H7Z','#241319',ink,2)+
      Materials.layer('M12 12H143V120H12Z','wood',.36)+
      beam(3,5,148,9)+beam(7,14,140,4)+shelves+
      group('translate(47 113)',bottle(2))+group('translate(63 113)',bottle(0))+
      [5,140].map(x=>group(`translate(${x} 116) rotate(-90)`,beam(0,0,102,9))).join('')+
      ellipse(84,158,87,9,'#10070bba')+
      beam(14,120,136,38)+many(8,i=>group(`translate(${16+i*16.5} 155) rotate(-90)`,beam(0,0,33,16)))+
      beam(12,150,140,9)+beam(7,113,147,9)+
      group('translate(103 113) scale(.88)',mug())+group('translate(124 113) scale(.76)',mug())+
      barrel(3,154,.9)+barrel(32,162,1.13));
  }
  function mug(){
    return line('M6 -14Q18 -16 15 -7Q14 -4 7 -4',ink,4)+line('M6 -14Q18 -16 15 -7Q14 -4 7 -4',brass,2)+
      path('M-9 -19H9L8 0H-8Z','#87431d',ink,1.4)+line('M-4 -16V-2M3 -16V-2','#4c2217',1.5)+
      line('M-9 -16H9M-8 -3H8','#b38b63',2.2)+
      path('M-9 -18Q-12 -22 -6 -22Q-3 -27 1 -23Q7 -25 9 -19L4 -18 2 -15 0 -18Z','#e7ba77',ink,.85);
  }
  function table(){
    return layer('table',140,78,
      path('M4 33H136L124 78H16Z','#2e1716',ink,3)+
      ellipse(70,34,73,25,ink)+ellipse(70,30,72,25,'#61341e')+
      ellipse(70,27,72,24,'#311817')+ellipse(70,26,70,23,'#864822')+
      ellipse(70,26,70,23,'url(#mat-oak)')+
      line('M8 16H131M1 28H139M14 39H127','#411f18',1.4)+
      ellipse(83,31,26,8,'#281517')+ellipse(83,29,25,8,'#b07439')+ellipse(83,29,23,7,'#4a281f')+
      path('M64 30Q64 18 79 16Q99 13 103 26Q92 35 64 30Z','#aa5020',ink,1.3)+
      path('M66 27Q72 14 90 18L96 21 87 20 79 25Z','#de8b38')+
      line('M73 19 79 25M83 17 89 23M92 18 97 23','#6d321c',1.7)+
      ellipse(40,26,17,5,'#301719')+group('translate(34 24) scale(1.25)',mug()));
  }
  function lamp(side){
    return layer(`lamp tv-${side}`,36,62,
      line('M18 -120V20',ink,2.4)+line('M17 -120V18','#99603a',.65)+
      circle(18,39,45,'url(#tvGlow)')+circle(18,39,24,'url(#tvGlow)')+
      path('M4 29 18 18 32 29 29 51 18 59 7 51Z','#341a15',ink,2)+
      path('M7 31 18 33 29 31 26 49 18 53 10 49Z','#ffba41',brass,1.4)+
      path('M9 33 16 35V50L12 47ZM20 36 27 33 24 48 20 50Z','#fff1ad')+
      line('M4 29 18 32 32 29M18 32V54M7 51 18 55 29 51',ink,2.3)+
      line('M6 27 18 20 29 27M8 52 18 57 28 52',brass,1.15)+circle(18,18,2,brass));
  }
  function scene(){
    return `<div class="tv-scene" aria-hidden="true">${defs}
      <svg class="tv-wall" width="100%" height="100%"><rect width="100%" height="100%" fill="url(#tvOak)"/></svg>
      <div class="tv-floor"></div><div class="tv-timbers"></div>
      ${bar()}${hearth()}${lamp('west')}${lamp('east')}${table()}
    </div>`;
  }
  return {scene};
})();
