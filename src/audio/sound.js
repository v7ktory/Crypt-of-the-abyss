import {mixer} from './mixer'
import {useSession,configure} from '../app/session'
'use strict';
export const Sound = (() => {
  let ctx = null, master = null, noiseBuf = null;
  let muted = false;
  muted=!useSession.getState().settings.sound;
  useSession.subscribe(s=>{muted=!s.settings.sound})
  const VOL = 0.25;

  function ensure() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        ctx = mixer().context;
        master = ctx.createGain();
        master.gain.value = VOL;
        master.connect(mixer().output);
      } catch (e) { ctx = null; return null; }
    }
    if (ctx.state === 'suspended') { try { ctx.resume().catch(()=>{}); } catch (e) { } }
    return ctx;
  }

  function noiseGet() {
    if (!noiseBuf) {
      noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.6), ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return noiseBuf;
  }

  function envGain(t0, peak, dur) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + Math.min(0.01, dur * 0.3));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    return g;
  }

  // осциллятор со свипом частоты f0→f1 (тонкие sounds: перезвоны, арпеджио, рычание)
  function tone(type, f0, f1, dur, vol, when) {
    if (!ensure()) return;
    try {
      const t0 = ctx.currentTime + (when || 0);
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(Math.max(1, f0), t0);
      if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + dur);
      const g = envGain(t0, vol, dur);
      o.connect(g); g.connect(master);
      o.start(t0); o.stop(t0 + dur + 0.06);
    } catch (e) { }
  }

  // белый шум через биквадратный фильтр (шумовые sounds: удары, всплески, ветер, фонтан)
  function noise(dur, vol, filt, f0, f1, q, when) {
    if (!ensure()) return;
    try {
      const t0 = ctx.currentTime + (when || 0);
      const s = ctx.createBufferSource();
      s.buffer = noiseGet(); s.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = filt;
      f.frequency.setValueAtTime(Math.max(20, f0), t0);
      if (f1 && f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
      f.Q.value = q || 1;
      const g = envGain(t0, vol, dur);
      s.connect(f); f.connect(g); g.connect(master);
      s.start(t0); s.stop(t0 + dur + 0.06);
    } catch (e) { }
  }

  // ── отдельные звуки ──
  const swing = () => noise(0.16, 0.22, 'bandpass', 600, 1800, 1.5);                    // взмах оружием
  const hit = () => { noise(0.09, 0.8, 'lowpass', 2400, 320); tone('sine', 165, 55, 0.13, 0.75); };   // попадание по врагу
  const hitHero = () => { noise(0.1, 0.7, 'lowpass', 1800, 260); tone('sine', 120, 42, 0.16, 0.85); }; // удар по герою (глуше)
  const crit = () => { hit(); tone('square', 1046, 1568, 0.09, 0.18, 0.02); noise(0.14, 0.35, 'highpass', 2500, 4200, 1, 0.01); }; // крит: удар + звон стали
  const miss = () => noise(0.2, 0.3, 'bandpass', 450, 2200, 2);                          // промах/свист
  const spellHit = () => { tone('sawtooth', 740, 160, 0.2, 0.28); noise(0.12, 0.3, 'highpass', 1800, 3200); }; // магическое попадание
  const smite = () => { tone('triangle', 784, 784, 0.35, 0.22); tone('triangle', 1175, 1175, 0.3, 0.15, 0.03); hit(); }; // божественная кара
  const heal = () => { tone('sine', 659, 659, 0.3, 0.2); tone('sine', 988, 988, 0.35, 0.14, 0.08); }; // лечение
  const rest = () => { tone('sine', 392, 392, 0.7, 0.16); tone('sine', 523, 523, 0.7, 0.12, 0.1); tone('sine', 659, 659, 0.8, 0.1, 0.2); }; // длинный отдых
  const die = () => { noise(0.28, 0.5, 'lowpass', 1500, 110, 0.7); tone('sine', 150, 40, 0.42, 0.6); tone('sine', 84, 30, 0.5, 0.3, 0.08); };
  const death = () => { tone('sine', 196, 49, 1.3, 0.4); noise(0.6, 0.25, 'lowpass', 400, 80); };       // смерть героя
  const coin = () => { tone('square', 1245, 1245, 0.06, 0.13); tone('square', 1660, 1660, 0.1, 0.11, 0.06); }; // золото/лут
  const levelup = () => { [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, 0.25, 0.2, i * 0.09)); };
  const victory = () => { [392, 523, 659].forEach((f, i) => tone('triangle', f, f, 0.45, 0.16, i * 0.08)); };
  const door = () => { noise(0.4, 0.4, 'lowpass', 350, 100); tone('sine', 75, 45, 0.35, 0.4); };        // вход в комнату (тяжёлая дверь)
  const sting = () => { tone('sine', 150, 55, 0.26, 0.6); noise(0.16, 0.4, 'lowpass', 1000, 200); tone('sine', 150, 55, 0.2, 0.35, 0.16); }; // начало боя (барабаны)
  const growl = () => { tone('sawtooth', 90, 52, 0.8, 0.32); tone('sawtooth', 67, 44, 0.8, 0.22, 0.06); noise(0.7, 0.1, 'lowpass', 220, 120); }; // рычание босса

  let lastVoiceAt = 0;
  const j8 = (f) => Math.round(f * (0.92 + Math.random() * 0.16));

  const roar = () => {                                            // рёв дракона: субгармоники + дыхание
    tone('sawtooth', j8(88), j8(40), 0.9, 0.4);
    tone('sawtooth', j8(64), j8(33), 0.85, 0.3, 0.05);
    tone('sine', j8(46), j8(28), 0.9, 0.25, 0.03);
    noise(0.8, 0.14, 'lowpass', 340, 90, 0.8, 0.05);
  };
  const scream = (j) => {                                         // визг демона/чудовища: два свипа + шип
    j = j || 1;
    tone('sawtooth', j8(430 * j), j8(175 * j), 0.55, 0.3);
    tone('square', j8(640 * j), j8(265 * j), 0.5, 0.18, 0.04);
    noise(0.5, 0.16, 'bandpass', 900 * j, 2400 * j, 2.5, 0.02);
  };
  const groan = () => {                                           // нежить: стон/мычание с костяным послевкусием
    tone('sawtooth', j8(104), j8(72), 0.75, 0.2);                 // основной стон, медленный свип вниз
    tone('triangle', j8(79), j8(55), 0.8, 0.17, 0.07);            // октавный слой, чуть позже
    tone('sine', j8(52), j8(38), 0.85, 0.15, 0.04);               // грудной резонанс
    noise(0.6, 0.08, 'bandpass', 330, 170, 1.7, 0.1);             // хриплое дыхание
    noise(0.12, 0.05, 'highpass', 1100, 800, 1.2, 0.45);          // костяной стук (тихий хвост)
  };
  const bellow = () => {                                          // великан: раскатистый рёв + грудной суб
    tone('sawtooth', j8(140), j8(70), 0.7, 0.34);
    tone('triangle', j8(105), j8(52), 0.65, 0.24, 0.05);
    tone('sine', j8(52), j8(31), 0.75, 0.2, 0.02);
    noise(0.55, 0.1, 'lowpass', 500, 160, 0.8, 0.04);
  };
  const rumble = () => {                                          // элементаль: утробный гул + треск искр
    tone('sawtooth', j8(58), j8(34), 0.6, 0.3);
    noise(0.6, 0.16, 'lowpass', 260, 80, 0.7, 0.02);
    for (let i = 0; i < 3; i++)                                   // треск тлеющих искр
      noise(0.05, 0.08, 'highpass', 2300 + Math.random() * 900, 3600, 1.5, 0.12 + i * 0.14 + Math.random() * 0.06);
  };
  const shout = () => {                                           // гуманоид (гоблин, орк): хриплый клич
    tone('sawtooth', j8(300), j8(150), 0.3, 0.26);
    tone('square', j8(220), j8(110), 0.26, 0.14, 0.03);
    noise(0.24, 0.12, 'bandpass', 700, 1400, 2, 0.02);
  };
  const yell = () => {                                            // гуманоид, вариант 2: пронзительный боевой вой
    tone('sawtooth', j8(390), j8(195), 0.36, 0.24);
    tone('square', j8(260), j8(140), 0.3, 0.11, 0.04);
    noise(0.3, 0.13, 'bandpass', 950, 1700, 2.2, 0.02);
  };
  const grunt = () => {                                           // гуманоид, вариант 3: рычание-выдох
    tone('square', j8(175), j8(88), 0.24, 0.2);
    tone('sine', j8(88), j8(54), 0.3, 0.15, 0.03);
    noise(0.2, 0.09, 'lowpass', 520, 230, 1.4, 0.01);
  };
  const hiss = () => {                                            // змея/василиск: шипение
    noise(0.5, 0.22, 'highpass', 2400, 3800, 1.4);
    noise(0.4, 0.12, 'bandpass', 5200, 6800, 3, 0.08);
  };
  const squeak = () => {                                          // мелкая тварь: грызунное трещание (1–3 цоканья)
    const n = 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) {
      const t0 = i * (0.09 + Math.random() * 0.05);
      tone('square', j8(1350 + Math.random() * 250), j8(720), 0.11, 0.15, t0);
      tone('square', j8(1850), j8(980), 0.09, 0.1, t0 + 0.035);
    }
  };
  const bgrowl = () => {                                          // зверь: мычащий рык + суб-слой + дыхание
    tone('sawtooth', j8(118), j8(58), 0.5, 0.26);
    tone('square', j8(62), j8(33), 0.55, 0.13, 0.03);             // суб-мычание
    noise(0.45, 0.11, 'lowpass', 320, 110, 0.9, 0.02);            // сопящее дыхание
  };

  const VOICES = {
    dragon: roar, demon: (j) => scream(j), devil: () => scream(0.9), giant: bellow,
    elemental: rumble, monstrosity: () => scream(1.15), beast: bgrowl,
    // v=20261213n: гуманоид — три варианта клича (каждый раз разный «голос»), нежить — стон
    humanoid: () => [shout, yell, grunt][Math.floor(Math.random() * 3)](),
    undead: groan,
  };
  const HISSED = { anaconda: 1, basilisk: 1 };                    // по id: змеи шипят
  function enemyVoice(etype, id, size) {
    if (muted) return;
    const now = Date.now();
    if (now - lastVoiceAt < 140) return;
    lastVoiceAt = now;
    if (id && HISSED[id]) hiss();
    else if (size && size <= 0.9) squeak();
    else (VOICES[etype] || bgrowl)(size ? Math.min(1.4, Math.max(0.8, 1.1 - size * 0.2)) : 1);
  }
  const santa = () => { [880, 1108, 1319, 1760].forEach((f, i) => tone('triangle', f, f, 0.16, 0.16, i * 0.1)); }; // подарок Деда Мороза
  const status = () => { tone('square', 311, 311, 0.1, 0.1); tone('square', 233, 233, 0.14, 0.1, 0.09); }; // плохой статус
  const err = () => { tone('square', 155, 155, 0.09, 0.09); tone('square', 110, 110, 0.12, 0.09, 0.1); };
  const react = () => tone('sine', 880, 1320, 0.12, 0.13);                                   // реакция (уклон/отражение)
  const thunk = () => { noise(0.06, 0.4, 'lowpass', 1400, 400); tone('sine', 210, 110, 0.08, 0.3); }; // экипировка
  const click = () => { noise(0.03, 0.14, 'highpass', 2600); tone('square', 1900, 1900, 0.025, 0.06); }; // клик кнопки

  function dice(tempo) {
    [0,.061,.146,.242].forEach((t,i) => {
      tone('triangle', 440 + i*93, 120, .043, .085-i*.012, t/tempo);
      noise(.029,.053,'bandpass',2900,750,2,t/tempo);
    });
  }

  // исход броска атаки: крит/промах/попадание; у героя-заклинателя — магический звук
  function result(ev, isHero, defense) {
    if (ev.res === 'crit') crit();
    else if (defense === 'block') {
      noise(.115,.16,'bandpass',980,180,1.3,0);
      tone('triangle',163,62,.17,.13,0);
      tone('sine',760,650,.11,.041,.009);
    } else if (defense === 'parry') {
      noise(.062,.12,'bandpass',3600,1100,2,0);
      tone('sine',1720,1690,.22,.056,0);
      tone('sine',2450,2360,.145,.035,.008);
    } else if (ev.res === 'miss') miss();
    else if (ev.res === 'hit') { if (ev.spell) spellHit(); else if (isHero) hit(); else hitHero(); }
  }

  // диспетчер событий: всё, кроме атак (атки озвучивает анимация — взмах + исход)
  function forEvent(ev) {
    switch (ev.t) {
      case 'room': door(); if (ev.cursed) growl(); break;   // проклятая комната: дверь + рык
      case 'combatStart': sting(); break;
      case 'bossTaunt': growl(); break;
      // v=20261213n: безмолвный страж (зверь/нежить) при входе — голос вместо реплик
      case 'bossVoice': enemyVoice(ev.etype, ev.id, ev.size); break;
      case 'merchantTalk': react(); break;
      case 'heal': heal(); break;
      case 'revive': heal(); victory(); break;
      case 'spellDmg': spellHit(); break;
      case 'smite': smite(); break;
      case 'die': die(); break;
      case 'gold': case 'loot': case 'bought': case 'sold': coin(); break;
      case 'victory': victory(); break;
      case 'levelup': levelup(); break;
      case 'longrest': rest(); break;
      case 'santa': santa(); break;
      case 'equip': thunk(); break;
      case 'status': status(); break;
      case 'react': react(); break;
      case 'fled': miss(); break;
      case 'err': err(); break;
      case 'dead': death(); break;
      // 'dmg' молчит: удар уже прозвучал в atk/eatk (иначе двойной топот)
    }
  }

  return {
    spring(speed) {
      noise(1.3/speed, .34, 'bandpass', 750, 3500, .8);
      [420, 590, 790, 930].forEach((hz,i) => tone('sine', hz, hz*1.6, .18/speed, .18, i*.12/speed));
    },
    waterChime(speed) {
      noise(.8/speed, .26, 'highpass', 1400, 6200, .8);
      [784, 1175, 1568].forEach((hz,i) => tone('sine', hz, hz, .76/speed, .16, i*.07/speed));
    },
    canvasRustle(speed) {
      noise(.6/speed, .31, 'lowpass', 1500, 250, 1);
      tone('triangle', 182, 63, .18/speed, .34, .42/speed);
    },
    kindle(speed) {
      noise(1.12/speed, .62, 'lowpass', 1250, 230, .7);
      [.02, .13, .32, .36, .51, .74].forEach((time,i) =>
        noise(.055/speed, .28, 'bandpass', 4000-i*430, 580, .8, time/speed));
    },
    chestUnlock(speed) {
      tone('triangle', 165, 490, .55/speed, .22);
      noise(.09, .3, 'bandpass', 2400, 750, 3, .4/speed);
      tone('sine', 1690, 1320, .23/speed, .22, .42/speed);
    },
    chestReveal(speed) {
      tone('sine', 145, 44, .7/speed, .85);
      noise(.46/speed, .35, 'lowpass', 4200, 280, 1);
      [392, 587.33, 784, 987.77, 1174.66, 1568].forEach((hz, i) =>
        tone('sine', hz, hz, .95/speed, .34 - i*.037, i*.082/speed));
    },
    unlock: ensure,
    muted: () => muted,
    toggle() {
      muted = !muted;
      configure({sound:!muted});
      if (!muted) ensure();
      return muted;
    },
    swing, hit, hitHero, crit, miss, spellHit, smite, heal, rest, die, death,
    coin, levelup, victory, door, sting, growl, santa, status, err, react, thunk, click,
    roar, enemyVoice,
    result, forEvent, dice,
  };
})();
