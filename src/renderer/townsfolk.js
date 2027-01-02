import {Materials} from './materials'
'use strict';

// Бран и странствующий торговец. Та же сетка 200 × 280, что и у героев.
export const TownArt = (() => {
  const ink='#150f19', plum='#301a2a', tan='#9d5433', leather='#532b29', amber='#db894a';
  const skin='#f6aa69', shadow='#af5035', cream='#fff1c1', linen='#ddb976';
  const gold='url(#haGold)', steel='url(#haSteel)', teal='#12525a', sea='#2c8a83', mint='#89ddbd';
  const defs='<radialGradient id="townLight"><stop stop-color="#fff5a2" stop-opacity=".9"/>'+
    '<stop offset=".38" stop-color="#ffab31" stop-opacity=".47"/><stop offset="1" stop-color="#ff931c" stop-opacity="0"/></radialGradient>';
  const p=(d,c,s=ink,w=2.4)=>`<path d="${d}" fill="${c}" stroke="${s}" stroke-width="${w}"/>`;
  const fill=(d,c)=>p(d,c,'none');
  const line=(d,c,w=1.4)=>p(d,'none',c,w);
  const dot=(x,y,r,c,s='none',w=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${s}" stroke-width="${w}"/>`;
  const at=(t,body)=>`<g transform="${t}">${body}</g>`;
  const joint=(name,x,y,body)=>`<g class="town-${name}" style="transform-origin:${x}px ${y}px">${body}</g>`;
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const surface=(d,c,id,w=2.5)=>p(d,c,ink,w)+Materials.layer(d,id);
  const stud=(x,y,r=2.1)=>dot(x,y,r,gold,ink,1.1)+dot(x-.5,y-.6,r*.35,cream);
  const jewel=(x,y,r)=>at(`translate(${x} ${y}) scale(${r/10})`,
    p('M0 -13 10 0 0 13 -10 0Z',gold)+p('M0 -9 6 0 0 9 -6 0Z','#1b9c9b',ink,1)+
    fill('M0 -9V0H-6Z',cream)+fill('M0 9V0H6Z',teal));
  const shadowFloor='<ellipse cx="100" cy="269" rx="98" ry="11" fill="url(#ddShadow)"/>';
  function boots(){
    return [1,-1].map(s=>at(`translate(100 0) scale(${s} 1)`,
      p('M8 175 48 173 51 203 45 221 52 246 20 249 11 219Z','#382535',ink,3)+
      fill('M15 197 42 195 31 204 45 202 20 214 35 212 29 224Z','#78504a')+
      surface('M16 213 47 208 51 246 72 256 75 267 18 267 19 245 14 228Z',leather,'hide',3)+
      fill('M38 222 44 227 47 247 68 257 48 255 30 242 21 242 29 235Z',tan)+
      p('M12 213 50 207 53 219 21 226 13 222Z',tan)+
      line('M15 216 48 210M20 251 46 248M21 259 54 261 70 259',amber,1.7)+
      line('M18 232 47 227M20 239 48 234',ink,3)+
      p('M32 228 41 226 42 237 33 239Z',leather,gold,1.8)+line('M38 233H42',cream)+
      line('M24 243 33 243M56 255 66 258',linen,1.3))).join('');
  }
  function fingers(x,y,t,z=1){
    return at(`translate(${x} ${y}) rotate(${t}) scale(${z})`,
      p('M-8 -7 -1 -12 7 -9 11 4 5 10 -7 8Z',shadow,ink,1.6)+
      repeat(4,i=>at(`translate(${[1,-1,0,2][i]} ${i*4.8-8})`,
        p('M-7 -2 -1 -2 5 -1 6 2 3 3 -6 3Q-11 0 -7 -2Z',skin,ink,1.15)+
        line('M-6 -1H-2',cream,.8)+line('M0 -1V2',shadow,.8)))+
      p('M9 2 6 -4 -1 -5Q-5 -9 0 -11L8 -10 13 -5 13 1',skin,ink,1.4)+line('M1 -9H6',cream,1));
  }
  function tankard(){
    const body='M7 82 43 82 41 125 36 130 10 128Z';
    return line('M40 89Q65 80 61 108Q59 124 39 118',ink,9)+
      line('M40 89Q65 80 61 108Q59 124 39 118',gold,5.4)+
      surface(body,'#9b4821','wood',3)+
      fill('M11 92H17L19 121H12ZM23 94H29L28 119H24Z','#ffa93b88')+
      line('M18 89 20 126M31 95 30 125M37 92 35 126',leather,1.6)+
      p('M5 84 44 83 45 92 6 94ZM8 118 42 119 42 128 9 128Z',steel,ink,1.9)+
      line('M7 89 43 87M11 121 40 122',cream,1.3)+stud(13,90)+stud(36,89)+stud(15,124)+stud(35,124)+
      p('M6 85Q1 80 9 76Q10 67 19 69Q25 61 32 69Q41 67 42 76Q51 78 44 85L37 85Q32 86 33 98Q29 107 26 98V86L20 84Q20 97 14 93L13 85Z',cream,ink,1.8)+
      fill('M8 83Q14 79 18 82L16 90 14 83ZM22 81Q27 77 30 82L39 81 31 86 29 98 27 83Z',linen)+
      line('M13 75Q15 70 21 74M23 70Q25 66 30 70M33 76Q37 72 40 78','#fff',2.4)+
      dot(11,64,2.4,cream,ink)+dot(19,58,1.6,cream)+dot(39,62,1.7,cream)+dot(15,100,1.8,cream);
  }
  function branHead(){
    return joint('head',102,71,
      p('M67 39 74 21 101 15 124 22 133 36 129 54 116 75 85 76 70 54Z',shadow,ink,3)+
      fill('M73 40 81 25 103 20 123 26 125 46 117 62 91 67 78 53Z',skin)+
      fill('M79 49 90 46 95 51 86 55ZM107 49 118 43 125 47 121 54 112 55Z','#e67447')+
      p('M74 47Q60 36 64 51Q68 59 75 56M127 44Q141 34 136 50L131 55 126 54',skin,ink,1.7)+
      line('M67 47 71 50 70 53M133 45 130 48 131 51',shadow)+stud(69,56,2.6)+
      p('M70 47 63 35 66 28 59 25 72 21 73 12 81 15Q86 3 102 9L111 4 125 10 120 13 135 14 129 24 136 30 130 44 125 45 122 30 110 21 96 24 101 18 79 29 76 48Z',leather,ink,2.8)+
      fill('M65 28 76 24 73 29 83 21 76 34 73 44ZM121 25 130 28 126 29 132 32 127 42Z','#bbb1a2')+
      line('M77 20 87 13 84 19 99 11M94 15 107 10 117 12M105 17 118 15',amber,1.5)+
      line('M68 29 72 36M73 30 74 34M126 31 128 36',cream,1)+
      line('M89 28Q100 30 109 26M91 31 100 31',shadow,1)+
      p('M79 38Q86 30 95 35L94 38 86 36ZM103 35Q115 29 122 37L114 35 104 39Z',leather,ink,1.15)+
      joint('eyes',99,43,
        p('M80 42Q87 37 94 43 86 48 80 42ZM104 42Q111 36 119 40 111 47 104 42Z',cream,ink,1.15)+
        dot(87,42,2.55,teal,ink)+dot(111,41,2.6,teal,ink)+dot(87,41.6,1.3,ink)+dot(111,41,1.4,ink)+
        dot(86,41,.9,'#fff')+dot(110,40,.9,'#fff'))+
      line('M78 42 81 45M118 45 122 43M83 47 89 48M109 46 114 46',shadow,1)+
      p('M76 46 80 57 90 53 108 52 120 58 126 46 129 55 126 72 119 70 119 79 112 76 103 87 96 82 93 86 81 77 78 79 71 64Z',leather,ink,2)+
      fill('M75 57 81 66 89 66 99 74 111 68 119 65 124 55 122 69 117 67 114 75 108 73 103 81 96 77 94 81 85 73 82 74Z','#934328')+
      p('M84 58Q100 63 115 56Q103 79 84 58Z',ink,ink,1.3)+
      fill('M87 59 99 61 111 58Q103 66 92 63Z',cream)+fill('M96 66Q101 63 106 65L101 68Z','#ea8270')+
      p('M99 52Q91 47 83 54L76 54Q78 64 92 59L99 56Q107 62 116 60L123 54Q119 56 113 52Q105 47 99 52Z','#853a22',ink,1.8)+
      line('M80 57Q87 58 93 53M105 53Q111 57 116 57M83 66 89 72M91 71 97 77M103 72 103 77M113 70 110 74',amber,1.4)+
      p('M96 39 95 44Q88 47 94 51L100 53 106 50Q108 47 103 45L102 41',skin,shadow,1.4)+
      fill('M92 48 99 49 106 47 104 51 99 53 94 51Z','#d96741')+line('M95 47 99 46',cream,1.6));
  }
  // Правая рука Брана. Локоть остаётся у бока, а запястье при тосте
  // компенсирует поворот предплечья. Дужка проходит внутри кулака.
  function toastingArm(){
    const sleeve=p('M62 78Q42 74 34 92L24 118 31 127 56 132 66 104 70 98',linen,ink,3)+
      fill('M59 79Q41 81 36 96L30 112 43 106 40 112 53 116 60 99 48 104Z',cream)+
      fill('M68 97 55 108 49 121 58 122Z',tan)+
      line('M39 99 49 94M32 111 42 110M61 94 55 100',linen,1.5)+
      surface('M26 112Q38 110 60 121L56 132 21 124Z',cream,'twill',2.2)+
      line('M26 115Q39 115 56 123',linen,2)+
      p('M25 124 54 131 48 141Q46 148 38 148L27 142Z',shadow,ink,2.4);
    const hand=joint('grasp',21,122,
      fill('M25 124 13 126 7 117 8 104 17 102Q26 102 26 113Z',shadow)+
      at('translate(-43 9)',tankard())+
      p('M26 117Q28 107 21 104L13 101Q8 99 6 103L4 108 4 117Q5 123 12 126L16 128',skin,ink,2.1)+
      fill('M5 118 14 120 18 115 17 121 25 117 23 125 15 126Z',shadow)+
      p('M15 108 10 108 6 110Q2 109 4 105Q6 101 12 102L18 104',skin,ink,1.35)+
      p('M15 113 10 113 5 115Q1 114 3 110L7 108 14 108',skin,ink,1.35)+
      p('M15 118 10 118 6 120Q2 119 4 115L9 113 14 113',skin,ink,1.35)+
      p('M15 122 10 123Q5 124 6 120L10 118 14 118',skin,ink,1.35)+
      p('M24 113Q25 108 21 103L15 99 8 99Q4 102 9 104L14 105 18 110',skin,ink,1.7)+
      line('M10 101H14M7 105 11 104.8M6 111 10 110M7 116 10 115M10 120H12',cream,1.1)+
      line('M16 103 18 104M16 114 18 113M19 117 22 115',shadow,1.1));
    const forearm=p('M16 114Q23 111 27 117L42 128Q51 136 46 145Q41 154 31 149L22 140 13 124Z',shadow,ink,2.6)+
      fill('M16 120 24 115 40 129Q48 135 43 142L38 145 30 142 23 132Z',skin)+
      fill('M25 119Q40 128 42 134L34 130Z','#ffcf88')+
      line('M30 133 32 136M34 134 35 136M36 131 38 134M38 141 39 142',tan,1);
    return sleeve+joint('toast',39,140,forearm+hand);
  }
  // Левая ладонь обращена к бедру. Большой палец смотрит вперёд,
  // расслабленные пальцы чуть согнуты и заканчиваются на разной высоте.
  function restingArm(){
    return p('M138 76Q159 73 168 90L177 114 172 123 145 128 141 109 134 99',linen,ink,3)+
      fill('M141 78Q159 77 165 92L172 108 159 103 165 109 149 113 143 97 154 102Z',cream)+
      fill('M138 94 147 105 153 115 145 118Z',tan)+
      line('M151 89 161 95M160 98 165 101M147 104 155 108',linen,1.5)+
      p('M149 120 173 116 178 131Q182 142 178 154L173 173Q176 182 173 189L169 196Q166 199 164 196Q161 201 158 197Q154 198 154 193L155 182 151 186Q146 186 148 181L151 174 158 166 155 151Q151 142 154 134Z',shadow,ink,2.5)+
      fill('M153 122 171 119 174 132Q178 142 175 153L171 168 162 169 159 159 158 144 162 133 156 136Z',skin)+
      fill('M166 135 173 131 175 143 170 158 170 144Z','#ffd68a')+
      line('M154 133 162 130M160 140 163 137M162 144 164 141M165 147 167 144M170 145 171 143',tan,1.1)+
      fill('M160 166Q167 169 172 166L173 181 169 192 166 194 160 195 156 193 157 179 151 184 149 182 153 174Z',skin)+
      line('M157 175 156 181 153 184M161 182 160 190 158 197M166 183 166 189 163 196M171 183 170 188 167 193',leather,1.35)+
      line('M151 180 153 176M158 182 157 187M163 183 162 189M168 183 167 187',cream,1.15)+
      line('M161 169 169 170M158 176 161 173M162 179 163 176M166 179 167 177',shadow,1)+
      surface('M143 116Q154 109 175 107L179 118Q161 120 147 128Z',cream,'twill',2.5)+
      line('M147 118Q160 112 174 111',linen,1.9);
  }
  function bran(){
    const apron='M72 96 128 94 148 147 153 212 137 222 73 219 48 209 54 146Z';
    const body=p('M50 81 83 66 119 64 151 80 165 136 150 178 55 180 41 129Z','#812734',ink,3.8)+
      fill('M52 91 74 75 94 102 63 137ZM111 101 125 72 148 85 153 140Z','#bc4235')+
      p('M77 68 99 84 124 66 131 94 101 119 72 92Z',cream)+line('M81 86 99 99 120 85',tan,2)+
      p('M57 81 66 75 83 101 74 110ZM131 76 140 80 128 109 118 105Z',leather)+
      surface(apron,'#6f352a','hide',3)+
      fill('M73 101 122 100 138 139 124 130 129 144 68 139 80 129 63 133Z',tan)+
      fill('M63 164 83 167 68 201 78 195 97 211 137 212 146 205 130 216 75 215 54 206Z',leather)+
      line('M73 100 65 135M80 101 122 99 134 132M55 199 76 211 135 214 148 208',amber,1.8)+
      repeat(12,i=>line(`M${79+i*5} ${216+i*.17}h2`,linen,.85))+stud(77,102,3.2)+stud(124,101,3.2)+
      p('M83 113 111 111 115 130 100 136 85 131Z',leather,ink,1.5)+
      line('M86 116 110 114M88 128 99 132 110 128',amber)+
      line('M98 128 99 116M99 125 94 121M99 122 104 118M99 120 96 117',linen,1.6)+
      surface('M52 139Q102 153 151 137L152 155Q100 170 50 155Z',plum,'hide')+
      line('M55 143 96 149 146 142M59 154Q101 165 144 153',amber,1.3)+
      p('M88 145H111V164H88Z',gold)+p('M93 150H106V159H93Z',leather,ink,1)+line('M101 155H110',cream,2)+
      stud(78,153)+stud(121,153)+stud(132,151)+
      surface('M62 149 83 151 72 165 68 194 59 192 55 200 39 192 52 168Z',linen,'twill')+
      fill('M67 153 64 169 49 189 56 172 49 180ZM73 158 65 187 59 191Z',cream)+
      line('M44 187 56 193 65 187M47 183 57 189 65 183','#912936',1.8);
    return boots()+joint('breath',104,159,body+restingArm()+toastingArm()+branHead());
  }
  function bottle(x,y,angle,c,light){
    return at(`translate(${x} ${y}) rotate(${angle})`,
      p('M-4 -14H4V-5Q16 3 8 13Q0 17 -8 13Q-16 3 -4 -5Z',plum,ink,1.8)+
      fill('M-9 2Q-4 0 1 3L9 1Q12 14 0 13Q-12 13 -9 2Z',c)+
      fill('M-8 7Q0 11 8 5L5 11 -3 12Z',light)+
      p('M-5 -18H5V-10H-5Z',tan,ink,1.3)+line('M-6 -10H6',gold,3)+
      line('M-2 -7V-4L-6 0M-7 4V6',cream,1.5)+dot(3,3,1.4,cream));
  }
  function pack(){
    return surface('M129 43 171 51 191 80 188 146 168 175 134 172 112 86Z',leather,'hide',3)+
      surface('M154 59 177 64 191 87 189 125 165 118Z',tan,'hide')+
      at('translate(163 38) rotate(21)',surface('M-7 1H7V52H-7Z',linen,'twill')+
       p('M-10 4V-4L-6 -9 7 -8 11 0 7 6Z',cream,ink,1.7)+
       line('M6 4Q11 -5 1 -6Q-8 -6 -5 1Q-1 5 3 0L0 -2',tan,1.45)+line('M-7 15H8','#a82728',5))+
      at('translate(184 52) rotate(24)',p('M-6 6 6 4 5 36 -7 33Z',linen)+dot(0,0,9,cream,ink,1.7)+
       line('M4 5Q10 -3 1 -6Q-6 -5 -5 1L0 4 3 0 -1 -2',tan))+
      at('translate(131 60) rotate(14)',surface('M-3 -17H46V17H-3Z','#883953','brocade',3)+
       p('M12 -19H21V18H12ZM36 -18H42V17H36Z',leather,ink,1.6)+
       dot(46,0,16,'#5b223d',ink,2.6)+
       line('M38 10Q27 -4 42 -11Q56 -15 58 -1Q57 12 46 10Q35 8 40 -2Q46 -9 51 -3Q55 4 46 4L46 0','#e29166',2)+stud(16,3))+
      p('M165 116 189 111 195 144 168 151Z',leather)+
      line('M165 101 189 98M166 128 191 122',gold,3)+stud(182,129,3)+
      bottle(178,107,-12,'#117288','#65ecdd');
  }
  function lantern(){
    return joint('lamp',31,116,
      dot(30,153,41,'url(#townLight)')+
      line('M20 138 31 116 42 138',ink,4)+line('M20 138 31 116 42 138',gold,2)+
      p('M12 140 30 130 47 140 43 170 30 179 16 171Z',plum,ink,3)+
      p('M15 144 31 141 44 144 40 166 32 171 19 168Z','#ed7622',gold,2)+
      fill('M19 150 29 144 40 148 38 164 30 169 20 165Z','#ffbe3e')+
      joint('fire',30,167,fill('M29 166Q19 163 25 153L26 157 32 144Q31 153 38 156Q41 163 29 166Z','#fff7ad'))+
      line('M15 145 30 150 44 144M30 149V172M17 169 30 174 43 169',leather,2)+
      line('M14 139 30 133 45 139M31 151V168M17 170 30 175 41 170',gold,1.6)+
      stud(30,133,2.6)+stud(30,180,2.5));
  }
  function merchantHead(){
    return joint('head',102,79,
      surface('M60 81 53 59 61 28 90 8 117 12 140 43 147 82 121 97 82 86Z','#162834','brocade',3.3)+
      fill('M57 55 65 30 91 12 113 15 133 39 115 31 120 40 99 30 77 44 63 65Z',teal)+
      fill('M65 47 67 31 93 13 113 19 93 20 99 24Z',sea)+
      p('M62 64 69 44 88 28 111 32 136 54 127 79 94 93 71 80Z',ink,gold,2.8)+
      p('M71 52 85 36 105 36 119 51 114 66 99 78 84 80 74 66Z','#99513d',ink,2)+
      fill('M76 51 87 42 103 41 111 51 108 60 97 66 89 60 81 64Z','#c4794e')+
      fill('M75 52 86 55 83 63 74 60ZM93 54 111 48 109 57 99 61Z',plum)+
      joint('eyes',94,55,
       p('M76 54 86 55 82 58 79 57ZM95 55 108 52 104 56 99 57Z',cream,ink,1.05)+
       dot(80,55.8,1.6,ink)+dot(100,55,1.7,ink)+dot(80,55,.6,cream)+dot(100,54.4,.7,cream))+
      p('M74 49 81 48 86 52 77 51ZM94 51Q102 44 111 48L103 49 94 53Z',leather,ink,1)+
      line('M89 53 85 61 92 62',leather,1.5)+
      dot(102,55,9,'#52dabc4d',ink,3.8)+dot(102,55,9,'none',gold,2)+
      line('M96 53 101 48M106 59 109 55',cream,1.35)+
      line('M110 57Q116 76 126 60',gold,1.6)+stud(125,59,3.6)+
      surface('M66 61 86 66 115 58 131 68 114 95 83 85 70 76Z','#702341','twill',2.2)+
      fill('M70 64 85 69 113 61 102 68 78 71 86 75 119 68 89 81 76 74Z','#c34d55')+
      line('M75 77 92 83 118 72M68 61 86 65 107 60',gold,1.65)+
      p('M62 44 88 19 119 32 136 48 105 34 88 30Z',teal,ink,1.6)+
      line('M62 46 89 25 114 33 136 49',gold,2.5)+jewel(90,27,9)+
      line('M61 58 65 74M132 45 139 70 133 80',sea,2));
  }
  function cat(){
    return at('translate(42 240)',
      joint('tail',9,25,line('M10 26Q-36 37 -31 9Q-28 1 -23 10',ink,7)+
        line('M10 25Q-34 34 -30 11','#605171',2.3))+
      p('M-11 0Q-18 15 -14 23L-18 29H20L18 17 10 5Z','#242134',ink,2.7)+
      fill('M-9 5 -1 8 5 6 -4 18 -6 24Z','#d4c3a9')+
      line('M5 10 2 24 -1 27M14 14 18 23M-14 25 -11 24', '#756381',1.8)+
      p('M-15 -4 -15 -25 -5 -17 5 -17 16 -26 14 -5 4 3 -5 4Z','#201d32',ink,2)+
      fill('M-13 -21 -7 -16 -12 -13ZM8 -16 14 -22 13 -13Z','#cd7167')+
      fill('M-13 -10 -3 -8 -7 -5 -11 -6ZM2 -8 12 -11 10 -6 5 -5Z','#ddff77')+
      line('M-8 -10V-6M6 -10V-6',ink,1.4)+
      fill('M-4 -4 2 -4 -1 -1Z','#f1a190')+
      line('M-9 -3 -23 -6M-8 -1 -21 1M9 -4 21 -7M9 -2 23 -1',linen,.78)+
      line('M-11 3 1 6 11 3','#ac3047',3)+stud(0,7,3.1));
  }
  function merchant(){
    const robe='M69 89 130 74 153 120 151 161 181 244 119 251 91 222 77 241 44 231 63 138Z';
    const body=pack()+
      surface(robe,'#11313f','twill',3.3)+
      fill('M85 113 95 165 65 231 78 224 80 233 55 227ZM111 158 130 140 139 196 161 235 123 241 105 214Z',teal)+
      fill('M121 167 144 226 131 220 132 233 118 212 112 186ZM64 203 71 156 78 166Z',sea)+
      surface('M87 116 105 117 110 166 99 187 101 214 91 232 75 213 85 172Z','#702142','brocade')+
      surface('M114 167 133 218 157 220 153 207 163 220 174 240 122 246 102 211Z',teal,'brocade')+
      line('M82 163 66 230 51 225M111 166 109 191 123 240 173 237M97 188 94 216 88 222',gold,2.5)+
      line('M120 210 128 233 163 231M131 234 132 240M141 234 142 239M151 232 152 238',mint,1.3)+
      surface('M61 74 84 82 105 95 132 63 157 98 132 130 103 118 87 128 57 100Z',teal,'brocade',3)+
      fill('M67 77 101 100 130 71 138 82 111 105 139 97 105 117 74 99 94 102Z',sea)+
      line('M63 93 100 114 148 92M71 102 98 121 130 112',gold,2.6)+jewel(101,114,10)+
      surface('M134 79 146 83 90 159 77 153Z',leather,'hide')+
      line('M140 85 84 154',amber,1.3)+at('translate(115 116) rotate(36)',p('M-8 -6H8V6H-8Z',leather,gold,2.5)+line('M0 0V6',linen,1.6))+
      surface('M61 147 91 154 148 137 151 153 95 175 58 162Z',leather,'hide')+
      line('M63 151 91 158 144 143M63 160 93 171 132 156',amber,1.4)+jewel(90,163,10)+
      surface('M138 89 158 81 177 109 174 141 158 159 135 138 144 113Z',teal,'brocade',3)+
      fill('M147 88 159 86 172 106 155 102 163 113 148 107Z',sea)+
      surface('M155 120 170 137 139 159 119 146 123 134Z','#762948','twill')+
      line('M155 123 165 137 140 154 127 146M134 132 145 148',gold,2.5)+
      surface('M103 153 131 147 144 169 138 189 110 195 99 179Z',tan,'hide')+
      p('M100 154 133 145 137 159 121 172 102 167Z',leather,ink,1.7)+stud(120,165,3)+
      fingers(117,143,-27,1.05)+bottle(151,168,-15,'#a32346','#f85965')+bottle(69,174,11,teal,mint);
    const arm=joint('carry',69,93,
      surface('M69 79 49 84 44 110 30 105 21 121 49 140 67 132 79 103Z',teal,'brocade',3)+
      fill('M51 90 64 84 56 107 66 102 50 124 48 111Z',sea)+
      line('M37 110 29 124 48 135 59 132M45 115 38 128',gold,2.4)+
      lantern()+fingers(31,111,-11,.93));
    return boots()+joint('breath',106,159,body+arm+merchantHead())+cat();
  }
  function model(kind,art){
    return `<g class="town-${kind}" transform="scale(.5)" stroke-linejoin="round" stroke-linecap="round">${shadowFloor}${art}</g>`;
  }
  const trader=model('merchant',merchant()), innkeeper=model('bran',bran());
  const portrait=`<svg aria-hidden="true" class="shop-portrait" viewBox="19 0 59 59">${trader}</svg>`;
  return {defs,portrait, sprites:{merchant:()=>trader,tavernkeeper:()=>innkeeper}};
})();
