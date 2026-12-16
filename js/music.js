'use strict';
const Music = (() => {
  // защита для не-браузерной среды (vm/logcheck): без window/document модуль
  // работает как чистый вычислитель настроек и не трогает AudioContext/DOM/localStorage
  const BROWSER = typeof window !== 'undefined' && typeof document !== 'undefined';

  const SCALES = {
    major: [0, 2, 4, 5, 7, 9, 11],
    minor: [0, 2, 3, 5, 7, 8, 10],
    harmonic: [0, 2, 3, 5, 7, 8, 11],
    phrygian: [0, 1, 3, 5, 7, 8, 10],
  };
  const ROOTS_CYCLE = [40, 41, 43, 45, 38];   // E–F–G–A–D, смена тональностей по этажам
  const ARP = [0, 2, 4, 7, 9];                // арпеджио для щипков и фанфары

  let enabled = true;
  if (BROWSER) { try { enabled = localStorage.getItem('dnd-music') !== '0'; } catch (e) { } }
  let ctx = null, bus = null, master = null, dryG = null, wetG = null, conv = null, analyser = null;
  let timer = null;
  const st = {
    scene: '', floor: 0, type: '', cfg: null,
    nextBar: 0, barIdx: 0, intensity: 0, lastFanfare: -99,
    drone: null, wind: null, started: false,
  };

  // детерминированный PRNG (mulberry32): один и тот же такт звучит одинаково
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function m2f(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  // ступень лада → MIDI-нота с переносом октав (ступень может быть ≥7 или <0)
  function scaleNote(cfg, deg, oct) {
    const sc = SCALES[cfg.mode] || SCALES.minor;
    const n = sc.length;
    const i = ((deg % n) + n) % n;
    return cfg.root + sc[i] + 12 * ((oct || 0) + Math.floor(deg / n));
  }

  // ── настройки сцен (чистая функция — тестируется в logcheck MUSIC33) ──
  function tuningFor(scene, floor, type) {
    floor = floor | 0;
    const boss = type === 'boss';
    if (scene === 'title') {
      // D минор, медленный цикл аккордов i–VII–VI–v, хор + распев
      return { root: 38, mode: 'minor', prog: [0, 6, 5, 4], bar: 8, chant: 0.40, bell: 0.10, pluck: 0.22, boom: 0, drone: 0.85, wind: 0.5, density: 0.55, seed: 10101 };
    }
    if (scene === 'tavern') {
      // G мажор, живее и короче такт, только щипки — без дрона и ветра
      return { root: 43, mode: 'major', prog: [0, 4, 5, 3], bar: 5, chant: 0, bell: 0.06, pluck: 0.65, boom: 0, drone: 0, wind: 0, density: 0.65, seed: 20202 };
    }
    if (scene === 'death') {
      // низкий фригийский, очень медленно и редко
      return { root: 33, mode: 'phrygian', prog: [0, 5, 1, 4], bar: 12, chant: 0.50, bell: 0.10, pluck: 0.06, boom: 0.08, drone: 0.7, wind: 0.7, density: 0.30, seed: 30303 };
    }
    // ── подземелье ──
    const vault = typeof VAULT_FLOOR === 'number' ? VAULT_FLOOR : 15;
    if (floor === vault) {
      // логово дракона: самый низ, колокола и глухие удары
      return { root: 34, mode: 'phrygian', prog: [0, 1, 0, 6], bar: 10, chant: 0.30, bell: 0.22, pluck: 0.10, boom: 0.55, drone: 1.0, wind: 0.8, density: boss ? 0.95 : 0.80, seed: 40404 + floor * 7919 };
    }
    if (floor > vault) {
      // Бездна (d — глубина ниже логова): с глубиной ниже, мрачнее и разреженнее
      const d = floor - vault;
      const modes = ['harmonic', 'phrygian', 'minor'];
      const density = Math.max(0.22, 0.70 - d * 0.02);
      return {
        root: 41 - Math.min(9, Math.floor(d * 0.7)), mode: modes[d % 3], prog: [0, 6, 5, 4],
        bar: 9, chant: 0.30, bell: 0.10, pluck: 0.15, boom: 0.25, drone: 0.9, wind: 0.7,
        density: boss ? Math.min(0.95, density * 1.35) : density, seed: 700000 + floor * 104729,
      };
    }
    // этажи 1–14: лад по полосе этажей, тоника по циклу (4–6 — на два тона ниже)
    const mode = floor <= 3 ? 'minor' : floor <= 6 ? 'harmonic' : 'phrygian';
    let root = ROOTS_CYCLE[(Math.max(1, floor) - 1) % ROOTS_CYCLE.length];
    if (floor >= 4 && floor <= 6) root -= 2;
    return {
      root, mode, prog: [0, 6, 5, 4], bar: 8, chant: 0.32, bell: 0.08, pluck: 0.18,
      boom: 0.12, drone: 0.9, wind: 0.6, density: boss ? Math.min(0.95, 0.75 * 1.35) : 0.75,
      seed: 50505 + floor * 104729,
    };
  }

  // ── реверб: импульс с экспоненциальным затуханием + ранние отражения от камня ──
  function makeIR(c) {
    const len = Math.max(1, Math.floor(c.sampleRate * 3.2));
    const buf = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const t = i / len;
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 2.8);
      }
      const taps = [0.011, 0.019, 0.027, 0.041, 0.063];
      taps.forEach((tt, k) => {
        const idx = Math.floor((tt + ch * 0.004) * c.sampleRate);
        if (idx < len) d[idx] += (k % 2 ? -1 : 1) * 0.5;
      });
    }
    return buf;
  }

  // граф: bus → dry(0.55) + convolver → wet(0.6) → master(0.8) → analyser → выход
  function buildGraph(c) {
    master = c.createGain();
    master.gain.value = 0.8;
    analyser = c.createAnalyser();
    analyser.fftSize = 2048;
    master.connect(analyser);
    analyser.connect(c.destination);
    bus = c.createGain();
    dryG = c.createGain(); dryG.gain.value = 0.55;
    wetG = c.createGain(); wetG.gain.value = 0.6;
    conv = c.createConvolver();
    conv.buffer = makeIR(c);
    bus.connect(dryG); dryG.connect(master);
    bus.connect(conv); conv.connect(wetG); wetG.connect(master);
  }

  // ── инструменты (каждый принимает контекст c и назначение dest — переиспользуются
  //    в OfflineAudioContext для __renderTest) ──

  // хор: две расстроенные треугольные волны + суб-октавный синус, ФНЧ+ФВЧ, вибрато
  function choir(c, dest, f, t0, dur, vol) {
    try {
      const atk = Math.min(2.2, dur * 0.35);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + atk);
      g.gain.setValueAtTime(vol, t0 + dur * 0.6);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400;
      const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 180;
      const lfo = c.createOscillator(); lfo.frequency.value = 4.6;
      const lfoG = c.createGain(); lfoG.gain.value = 6;      // ±6 центов
      lfo.connect(lfoG);
      lfo.start(t0); lfo.stop(t0 + dur + 0.1);
      const parts = [[f, -5, 'triangle', 1], [f, 5, 'triangle', 1], [f * 0.5, 0, 'sine', 0.6]];
      for (const p of parts) {
        const o = c.createOscillator();
        o.type = p[2]; o.frequency.value = p[0]; o.detune.value = p[1];
        lfoG.connect(o.detune);
        const og = c.createGain(); og.gain.value = p[3];
        o.connect(og); og.connect(lp);
        o.start(t0); o.stop(t0 + dur + 0.1);
      }
      lp.connect(hp); hp.connect(g); g.connect(dest);
    } catch (e) { }
  }

  // щипок: треугольная волна + пила чуть расстроена, фильтр вниз, быстрый спад — «лютня»
  function pluck(c, dest, f, t0, vol) {
    try {
      const dur = 1.1;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      const lp = c.createBiquadFilter(); lp.type = 'lowpass';
      lp.frequency.setValueAtTime(2800, t0);
      lp.frequency.exponentialRampToValueAtTime(600, t0 + dur * 0.8);
      const o1 = c.createOscillator(); o1.type = 'triangle'; o1.frequency.value = f;
      const o2 = c.createOscillator(); o2.type = 'sawtooth'; o2.frequency.value = f; o2.detune.value = 6;
      const g2 = c.createGain(); g2.gain.value = 0.4;
      o1.connect(lp); o2.connect(g2); g2.connect(lp);
      lp.connect(g); g.connect(dest);
      o1.start(t0); o1.stop(t0 + dur + 0.05);
      o2.start(t0); o2.stop(t0 + dur + 0.05);
    } catch (e) { }
  }

  // колокол: FM (отношение 2.4), длинный спад — звук склепа
  function bell(c, dest, f, t0, vol) {
    try {
      const dur = 4.5 + (Math.abs(f) % 7) * 0.5;
      const car = c.createOscillator(); car.type = 'sine'; car.frequency.value = f;
      const mod = c.createOscillator(); mod.type = 'sine'; mod.frequency.value = f * 2.4;
      const modG = c.createGain();
      modG.gain.setValueAtTime(Math.max(1, f * 2.2), t0);
      modG.gain.exponentialRampToValueAtTime(1, t0 + dur * 0.5);
      mod.connect(modG); modG.connect(car.frequency);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      car.connect(g); g.connect(dest);
      car.start(t0); car.stop(t0 + dur + 0.1);
      mod.start(t0); mod.stop(t0 + dur + 0.1);
    } catch (e) { }
  }

  // распев: сольный голос с гармониками 1/3/4 и дыхательным вибрато — монах издалека
  function chantVoice(c, dest, f, t0, dur, vol) {
    try {
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + Math.min(1.6, dur * 0.3));
      g.gain.setValueAtTime(vol, t0 + dur * 0.6);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      const lfo = c.createOscillator(); lfo.frequency.value = 5.2;
      const lfoG = c.createGain(); lfoG.gain.value = f * 0.006;
      lfo.connect(lfoG);
      lfo.start(t0); lfo.stop(t0 + dur + 0.1);
      const parts = [[1, 0.5], [3, 0.28], [4, 0.12]];
      for (const p of parts) {
        const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f * p[0];
        lfoG.connect(o.frequency);
        const og = c.createGain(); og.gain.value = p[1];
        o.connect(og); og.connect(g);
        o.start(t0); o.stop(t0 + dur + 0.1);
      }
      g.connect(dest);
    } catch (e) { }
  }

  // глухой удар (дальний барабан / толчки породы)
  function boom(c, dest, t0, vol) {
    try {
      const dur = 0.9;
      const o = c.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(64, t0);
      o.frequency.exponentialRampToValueAtTime(30, t0 + dur * 0.7);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(dest);
      o.start(t0); o.stop(t0 + dur + 0.05);
    } catch (e) { }
  }

  // дрон: непрерывная низкая опора (пила ±5 центов + квинта + октава + суб),
  // запускается со сценой и гаснет при её смене
  function startDrone(c, dest, cfg) {
    if (!cfg || !(cfg.drone > 0)) return null;
    try {
      const f = m2f(cfg.root);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, c.currentTime);
      g.gain.linearRampToValueAtTime(0.02 + 0.075 * cfg.drone, c.currentTime + 3);
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260 + 120 * cfg.drone;
      const parts = [[f, -5, 'sawtooth', 0.5], [f, 5, 'sawtooth', 0.5], [f * 1.5, 0, 'sine', 0.3], [f * 2, 0, 'sine', 0.18], [f * 0.5, 0, 'sine', 0.4]];
      const oscs = [];
      for (const p of parts) {
        const o = c.createOscillator();
        o.type = p[2]; o.frequency.value = p[0]; o.detune.value = p[1];
        const og = c.createGain(); og.gain.value = p[3];
        o.connect(og); og.connect(lp);
        o.start();
        oscs.push(o);
      }
      const lfo = c.createOscillator(); lfo.frequency.value = 0.055;   // медленное дыхание
      const lfoG = c.createGain(); lfoG.gain.value = 0.02 * cfg.drone;
      lfo.connect(lfoG); lfoG.connect(g.gain);
      lfo.start();
      lp.connect(g); g.connect(dest);
      return { oscs: oscs, lfo: lfo, g: g };
    } catch (e) { return null; }
  }

  function stopDrone() {
    const d = st.drone;
    st.drone = null;
    if (!d || !ctx) return;
    try {
      const t = ctx.currentTime;
      d.g.gain.cancelScheduledValues(t);
      d.g.gain.setValueAtTime(Math.max(0.0002, d.g.gain.value), t);
      d.g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
      d.oscs.forEach(o => o.stop(t + 1.4));
      d.lfo.stop(t + 1.4);
    } catch (e) { }
  }

  // ветер: коричневый шум (интеграл белого) через низкий фильтр — сквозняк склепа
  function startWind(c, dest, cfg) {
    if (!cfg || !(cfg.wind > 0)) return null;
    try {
      const len = Math.max(1, Math.floor(c.sampleRate * 2));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        last = (last + 0.02 * w) / 1.02;
        d[i] = last * 3.5;
      }
      const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 340;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, c.currentTime);
      g.gain.linearRampToValueAtTime(0.004 + 0.02 * cfg.wind, c.currentTime + 4);
      src.connect(lp); lp.connect(g); g.connect(dest);
      src.start();
      return { src: src, g: g };
    } catch (e) { return null; }
  }

  function stopWind() {
    const w = st.wind;
    st.wind = null;
    if (!w || !ctx) return;
    try {
      const t = ctx.currentTime;
      w.g.gain.cancelScheduledValues(t);
      w.g.gain.setValueAtTime(Math.max(0.0002, w.g.gain.value), t);
      w.g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
      w.src.stop(t + 1.4);
    } catch (e) { }
  }

  // ── сетка тактов ──
  function scheduleBar(c, dest, cfg, t0, barIdx, intensity, isBoss) {
    try {
      const rng = mulberry32((cfg.seed + barIdx * 2654435761) >>> 0);
      const dens = cfg.density * (1 + intensity * 0.8);
      const deg = cfg.prog[barIdx % cfg.prog.length];
      const dur = cfg.bar * 0.95;
      // аккорд: тоника, терция, квинта (медленный хор; иногда — низкая октава)
      choir(c, dest, m2f(scaleNote(cfg, deg, 0)), t0, dur, 0.15);
      choir(c, dest, m2f(scaleNote(cfg, deg + 2, 0)), t0 + 0.12, dur * 0.92, 0.10);
      choir(c, dest, m2f(scaleNote(cfg, deg + 4, 0)), t0 + 0.24, dur * 0.85, 0.085);
      if (rng() < 0.5 * dens) choir(c, dest, m2f(scaleNote(cfg, deg, -1)), t0, dur, 0.09);
      // распев — редкая сольная нота
      if (rng() < cfg.chant * dens) {
        const note = scaleNote(cfg, deg + (rng() < 0.5 ? 2 : 4), 1);
        chantVoice(c, dest, m2f(note), t0 + rng() * cfg.bar * 0.4, 2.5 + rng() * 2, 0.09);
      }
      // арпеджио щипками
      if (rng() < cfg.pluck * dens) {
        const steps = 3 + Math.floor(rng() * 3);
        for (let i = 0; i < steps; i++) {
          pluck(c, dest, m2f(scaleNote(cfg, deg + ARP[i % ARP.length], 1)), t0 + 0.6 + i * 0.45, 0.11);
        }
      }
      // колокол
      if (rng() < cfg.bell * dens) {
        bell(c, dest, m2f(scaleNote(cfg, deg + 4, 2)), t0 + rng() * cfg.bar * 0.5, 0.09);
      }
      // глухие удары; у босса — сердцебиение (пара ударов каждые 2 такта)
      if (cfg.boom > 0 && rng() < cfg.boom * dens) boom(c, dest, t0 + rng() * cfg.bar * 0.5, 0.45);
      if (isBoss && barIdx % 2 === 0) { boom(c, dest, t0, 0.4); boom(c, dest, t0 + 0.55, 0.28); }
    } catch (e) { }
  }

  // фанфара победы: восходящее арпеджио щипками + колокол
  function fanfare() {
    if (!ctx || !enabled || !st.cfg) return;
    try {
      if (ctx.currentTime - st.lastFanfare < 2) return;   // victory+boss9slain в одном бою — не двоится
      st.lastFanfare = ctx.currentTime;
      const t0 = ctx.currentTime + 0.05;
      const cfg = st.cfg;
      for (let i = 0; i < ARP.length; i++) {
        pluck(ctx, bus, m2f(scaleNote(cfg, ARP[i], 1)), t0 + i * 0.13, 0.14);
      }
      bell(ctx, bus, m2f(scaleNote(cfg, 0, 2)), t0 + 0.75, 0.10);
    } catch (e) { }
  }

  function tick() {
    if (!ctx || !enabled || !st.cfg) return;
    // страховка: сетка отстала (вкладка была приостановлена) — пересинхронизация
    if (st.nextBar < ctx.currentTime - 0.5) st.nextBar = ctx.currentTime + 0.1;
    const horizon = ctx.currentTime + 2.6;
    let guard = 0;
    while (st.nextBar < horizon && guard++ < 8) {
      scheduleBar(ctx, bus, st.cfg, st.nextBar, st.barIdx, st.intensity, st.type === 'boss');
      st.nextBar += st.cfg.bar;
      st.barIdx++;
    }
  }

  function startSceneAudio() {
    if (!ctx || !st.cfg) return;
    stopDrone(); stopWind();
    st.drone = startDrone(ctx, bus, st.cfg);
    st.wind = startWind(ctx, bus, st.cfg);
    st.nextBar = ctx.currentTime + 0.15;
    st.barIdx = 0;
    st.started = true;
    tick();
  }

  function stopSceneAudio() {
    stopDrone(); stopWind();
    st.started = false;
    if (timer) { clearInterval(timer); timer = null; }
  }

  function setScene(scene, floor, type) {
    floor = floor | 0;
    const nt = type === 'boss' ? 'boss' : '';
    if (st.scene === scene && st.floor === floor && st.type === nt && st.cfg) return;   // дедупликация
    st.scene = scene; st.floor = floor; st.type = nt;
    st.cfg = tuningFor(scene, floor, nt);
    st.intensity = 0;
    if (ctx && enabled) startSceneAudio();
  }

  function ensure() {
    if (!BROWSER || !enabled) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        ctx = new AC();
        buildGraph(ctx);
      } catch (e) { ctx = null; return null; }
    }
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) { } }
    if (!timer) timer = setInterval(tick, 400);
    if (st.cfg && !st.started) startSceneAudio();
    return ctx;
  }

  // ── публичное API ──

  function screen(id, floor, type) {
    if (id === 'scr-title') setScene('title', 0, '');
    else if (id === 'scr-tavern') setScene('tavern', 0, '');
    else if (id === 'scr-death') setScene('death', 0, '');
    else if (id === 'scr-game') {
      const f = (floor | 0) || st.floor || 1;
      const t = type === 'boss' ? 'boss' : '';
      setScene('dungeon', f, t);
    }
  }

  // musical=false — темп «мгновенно»: сцена следует всегда, фанфары/интенсивность нет
  function event(ev, musical) {
    if (!ev) return;
    switch (ev.t) {
      case 'room': setScene('dungeon', ev.floor, ev.type); break;
      case 'dead': setScene('death', 0, ''); break;
      case 'combatStart': if (musical !== false) st.intensity = 0.95; break;
      case 'victory': case 'boss9slain':
        st.intensity = 0;
        if (musical !== false) fanfare();
        break;
      case 'fled': st.intensity = 0; break;
    }
  }

  function toggle() {
    enabled = !enabled;
    try { if (BROWSER) localStorage.setItem('dnd-music', enabled ? '1' : '0'); } catch (e) { }
    if (enabled) {
      ensure();
      if (ctx && st.cfg && !st.started) startSceneAudio();
    } else if (ctx) {
      stopSceneAudio();
      try { ctx.suspend(); } catch (e) { }
    }
    return enabled;
  }

  // текущий уровень сигнала (0..1) — для E2E-проверки, что контекст жив
  function __level() {
    if (!ctx || !analyser) return -1;
    try {
      const arr = new Uint8Array(analyser.fftSize);
      analyser.getByteTimeDomainData(arr);
      let sum = 0;
      for (let i = 0; i < arr.length; i++) {
        const v = (arr[i] - 128) / 128;
        sum += v * v;
      }
      return Math.sqrt(sum / arr.length);
    } catch (e) { return -1; }
  }

  // офлайн-рендер сцены (для E2E: доказывает, что синтез действительно звучит):
  // те же scheduleBar/инструменты в OfflineAudioContext → RMS и пик
  function __renderTest(scene, floor, seconds) {
    if (typeof OfflineAudioContext !== 'function') return Promise.resolve({ error: 'нет OfflineAudioContext' });
    try {
      const sr = 22050;
      const dur = seconds || 6;
      const oc = new OfflineAudioContext(2, Math.floor(sr * dur), sr);
      const m2 = oc.createGain(); m2.gain.value = 0.8; m2.connect(oc.destination);
      const b2 = oc.createGain();
      const d2 = oc.createGain(); d2.gain.value = 0.55;
      const w2 = oc.createGain(); w2.gain.value = 0.6;
      const cv = oc.createConvolver(); cv.buffer = makeIR(oc);
      b2.connect(d2); d2.connect(m2);
      b2.connect(cv); cv.connect(w2); w2.connect(m2);
      const cfg = tuningFor(scene || 'dungeon', floor || 1, '');
      startDrone(oc, b2, cfg);
      startWind(oc, b2, cfg);
      const bars = Math.ceil(dur / cfg.bar);
      for (let i = 0; i < bars; i++) scheduleBar(oc, b2, cfg, 0.05 + i * cfg.bar, i, 0, false);
      return oc.startRendering().then(buf => {
        let sum = 0, peak = 0;
        for (let ch = 0; ch < buf.numberOfChannels; ch++) {
          const d = buf.getChannelData(ch);
          for (let i = 0; i < d.length; i++) {
            const v = d[i];
            sum += v * v;
            if (Math.abs(v) > peak) peak = Math.abs(v);
          }
        }
        return { rms: Math.sqrt(sum / (buf.length * buf.numberOfChannels)), peak: peak, mode: cfg.mode, root: cfg.root };
      });
    } catch (e) {
      return Promise.resolve({ error: String((e && e.message) || e) });
    }
  }

  if (BROWSER) {
    // скрытая вкладка — контекст спит; возврат — просыпается (если музыка включена)
    document.addEventListener('visibilitychange', () => {
      if (!ctx) return;
      try {
        if (document.hidden) ctx.suspend();
        else if (enabled) ctx.resume();
      } catch (e) { }
    });
  }

  return {
    unlock: ensure,
    enabled: () => enabled,
    toggle,
    screen,
    event,
    tuningFor,
    __level,
    __renderTest,
  };
})();