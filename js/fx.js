'use strict';
const Fx = (function () {
  // палитры по типу урона: c1 — яркое ядро, c2 — основной цвет, c3 — край, rgb — для rgba()
  const PAL = {
    fire:      { c1: '#fff6cf', c2: '#ffa02e', c3: '#ff4d00', rgb: '255,150,50' },
    cold:      { c1: '#f0fbff', c2: '#9ad4f5', c3: '#4a8fd8', rgb: '150,210,250' },
    lightning: { c1: '#fffde8', c2: '#ffe14a', c3: '#f0a800', rgb: '255,225,90' },
    thunder:   { c1: '#f6f1ff', c2: '#b9a6ef', c3: '#7d5fc0', rgb: '180,160,235' },
    psychic:   { c1: '#fbe4ff', c2: '#d873e0', c3: '#93339e', rgb: '210,110,220' },
    radiant:   { c1: '#fffbe6', c2: '#ffe89a', c3: '#e8b830', rgb: '255,230,150' },
    necrotic:  { c1: '#e6ffe0', c2: '#86b56a', c3: '#45703a', rgb: '130,180,100' },
    poison:    { c1: '#eeffd8', c2: '#a2c850', c3: '#5f8a20', rgb: '160,200,80' },
    acid:      { c1: '#f4ffd8', c2: '#c8e848', c3: '#8aa820', rgb: '200,230,70' },
    force:     { c1: '#e8fdff', c2: '#7ce8f0', c3: '#2aa8c8', rgb: '120,230,240' },
    physical:  { c1: '#ffffff', c2: '#d8c8a8', c3: '#9a8a68', rgb: '220,200,160' },
  };

  // стили по id заклинания (data.js SPELLS). По умолчанию — снаряд по типу урона,
  // так что новое заклинание получает анимацию автоматически.
  const STYLES = {
    firebolt:          { pal: 'fire',    kind: 'burst',    size: 1,    fly: 'orb' },
    viciousmockery:    { pal: 'psychic', kind: 'ripple',   size: 0.85, fly: null },
    dissonantwhispers: { pal: 'psychic', kind: 'ripple',   size: 1.2,  fly: 'wave' },
    burninghands:      { pal: 'fire',    kind: 'burst',    size: 1.05, fly: null, aoe: true },
    shatter:           { pal: 'thunder', kind: 'burst',    size: 1.15, fly: null, aoe: true, shock: true },
    fireball:          { pal: 'fire',    kind: 'bigburst', size: 1.6,  fly: 'bigorb', aoe: true, flash: true, quake: true },
    smite:             { pal: 'radiant', kind: 'flare',    size: 1 },
    shield:            { pal: 'force',   kind: 'barrier' },
    mirrorimage:       { pal: 'force',   kind: 'veil' },
    overchannel:       { pal: 'force',   kind: 'aura' },
    bless:             { pal: 'radiant', kind: 'aura' },
    shieldoffaith:     { pal: 'radiant', kind: 'aura' },
    divinefavor:       { pal: 'radiant', kind: 'aura' },
    invisibility:      { pal: 'force',   kind: 'aura' },
  };

  let speed = 1;   //ui.js выставляет Fx.speed = speed при каждом событии; 0 — мгновенно
  function ms(v) { return Math.max(30, Math.round(v / (speed || 1))); }

  function host() { return document.getElementById('sc-fx') || document.getElementById('scene'); }
  function pal(st) { return PAL[st && st.pal] || PAL.physical; }

  function put(cls, x, y, styles, html) {
    const d = document.createElement('div');
    d.className = cls;
    if (styles) for (const k in styles) d.style.setProperty(k, styles[k]);
    d.style.left = x + 'px';
    d.style.top = y + 'px';
    if (html !== undefined) d.innerHTML = html;
    host().appendChild(d);
    return d;
  }
  function later(d, t) { setTimeout(() => d.remove(), t); return d; }

  // ─── ЗАКЛИНАНИЕ: стиль по id (с фолбэком от типа урона) ───
  function styleFor(sid, dtype) {
    // «Осквернённые Бездной» (v=20261213k): заклинание врага — палитра по типу урона
    // (dtype в событии), снаряд-орб летит от кастера к герою
    if (sid === 'abyss') return { pal: PAL[dtype] ? dtype : 'psychic', kind: 'burst', size: 1, fly: 'orb' };
    if (STYLES[sid]) return STYLES[sid];
    const sp = (typeof SPELLS !== 'undefined' && SPELLS[sid]) || null;
    if (sp && sp.dmg) {
      return { pal: PAL[sp.dmg.t] ? sp.dmg.t : 'physical', kind: 'burst', size: 1, fly: 'orb',
        aoe: sp.target === 'allEnemies' };
    }
    if (sp && sp.heal) return { pal: 'radiant', kind: 'aura' };
    return { pal: 'force', kind: 'burst', size: 1, fly: null };
  }

  // ─── СНАРЯД: летит от A к B по лёгкой дуге ───
  // kind: 'orb' (обычный), 'bigorb' (огненный шар), 'wave' (волна шёпота)
  function fly(from, to, st, opts) {
    opts = opts || {};
    if (speed === 0 || !from || !to) return Promise.resolve(false);
    const p = pal(st);
    const dx = to.x - from.x, dy = to.y - from.y;
    const big = st && (st.fly === 'bigorb' || opts.big);
    const size = (big ? 34 : 16) * ((st && st.size) || 1) * (opts.size || 1);
    const dur = opts.dur || (big ? 420 : 340);
    const arc = big ? 46 : 26;
    const el = put('fx-proj fx-' + ((st && st.fly) || 'orb') + ' pal-' + (st && st.pal || 'physical'),
      from.x, from.y, {
        '--dx': dx + 'px', '--dy': dy + 'px', '--arc': -arc + 'px',
        '--dur': ms(dur) + 'ms', '--s': size + 'px',
        '--c1': p.c1, '--c2': p.c2, '--c3': p.c3,
      });
    later(el, ms(dur) + 120);
    return new Promise(res => setTimeout(() => res(true), ms(dur)));
  }

  // ─── ВЗРЫВ/РЕЗУЛЬТАТ НА ЦЕЛИ ───
  // kind: 'burst' (огненный шар/взрыв), 'bigburst' (огненный шар — крупный),
  // 'ripple' (психическая рябь), 'flare' (кара — вертикальный луч), 'fizzle' (промах)
  function burst(x, y, st, opts) {
    opts = opts || {};
    if (speed === 0) return Promise.resolve(false);
    const p = pal(st);
    const kind = opts.kind || (st && st.kind) || 'burst';
    const size = (opts.size || (st && st.size) || 1);
    const dur = opts.dur || (kind === 'bigburst' ? 620 : kind === 'ripple' ? 520 : 460);
    const vars = { '--c1': p.c1, '--c2': p.c2, '--c3': p.c3, '--rgb': p.rgb, '--s': size };

    if (kind === 'flare') {
      const beam = put('fx-flare', x, y, vars);
      later(beam, Math.max(ms(dur) + 150, 520));   // луч живёт 480 мс (v=aw)
      sparks(x, y, vars, 8, dur * 0.8, true);
      later(put('fx-burstwrap', x, y, vars, '<div class="fx-core"></div><div class="fx-ring"></div>'), Math.max(ms(dur) + 100, 720));
      return wait(dur * 0.7);
    }
    if (kind === 'fizzle') {   // промах: снаряд рассеивается — тусклый колечко-дымка
      const w = put('fx-burstwrap fx-fizzle', x, y, Object.assign({ '--rgb': '160,150,130' }, vars),
        '<div class="fx-ring"></div>');
      later(w, 620);
      return wait(200);
    }
    if (kind === 'ripple') {   // психическая рябь: три расходящихся кольца, без ядра
      const w = put('fx-burstwrap fx-ripple-wrap', x, y, vars,
        '<div class="fx-ring r1"></div><div class="fx-ring r2"></div><div class="fx-ring r3"></div>');
      later(w, Math.max(ms(dur) + 350, 1000));   // кольцо r3 живёт до 940 мс (v=aw)
      return wait(dur * 0.75);
    }

    // burst / bigburst: ядро + кольца + искры (+ угольки для огня)
    const big = kind === 'bigburst';
    const wrap = put('fx-burstwrap' + (big ? ' fx-big' : ''), x, y, vars,
      '<div class="fx-core"></div><div class="fx-ring r1"></div><div class="fx-ring r2"></div>');
    later(wrap, Math.max(ms(dur) + 200, 760));   // кольцо r2 живёт 680 мс (CSS): не обрезаем (v=aw)
    sparks(x, y, vars, big ? 14 : 9, dur * 0.85, false);
    if (p === PAL.fire) embers(x, y, vars, big ? 8 : 5, dur);
    return wait(big ? dur * 0.65 : dur * 0.6);
  }

  function sparks(x, y, vars, n, spread, up) {
    const wrap = put('fx-burstwrap', x, y, vars);
    let html = '';
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * i) / n + Math.random() * 0.7;
      const r = (up ? 30 : 42) + Math.random() * (up ? 46 : 40);
      const px = Math.cos(a) * r, py = (up ? -Math.abs(Math.sin(a)) * r : Math.sin(a) * r);
      html += `<i class="fx-spark" style="--px:${px.toFixed(1)}px;--py:${py.toFixed(1)}px;--d:${Math.round(ms(spread) * (0.75 + Math.random() * 0.5))}ms"></i>`;
    }
    wrap.innerHTML = html;
    later(wrap, ms(spread) + 500);
  }
  function embers(x, y, vars, n, dur) {   // угольки, всплывающие вверх после взрыва
    const wrap = put('fx-burstwrap', x, y, vars);
    let html = '';
    for (let i = 0; i < n; i++) {
      html += `<i class="fx-ember" style="--ex:${((Math.random() - 0.5) * 56).toFixed(1)}px;--ed:${Math.round(ms(dur) * (0.9 + Math.random() * 0.8))}ms;animation-delay:${Math.round(ms(dur) * 0.25 * Math.random())}ms"></i>`;
    }
    wrap.innerHTML = html;
    later(wrap, ms(dur) + 1600);
  }

  // ─── УДАРНАЯ ВОЛНА ОТ ГЕРОЯ (Дребезги): огромное кольцо по всей сцене ───
  function shockRing(from, st) {
    if (speed === 0 || !from) return Promise.resolve(false);
    const p = pal(st);
    const w = put('fx-shockwrap', from.x, from.y + 10, { '--c2': p.c2, '--rgb': p.rgb });
    w.innerHTML = '<div class="fx-shock s1"></div><div class="fx-shock s2"></div>';
    later(w, Math.max(ms(760) + 200, 880));   // вторая волна живёт до 830 мс (v=aw)
    return wait(430);
  }

  // ─── ВСПЫШКА НА ВСЮ СЦЕНУ (огненный шар) ───
  function flash(st) {
    if (speed === 0) return;
    const p = pal(st);
    const f = put('fx-flash', 0, 0, { '--c2': p.c2, '--rgb': p.rgb });
    later(f, 480);
  }
  // ─── ТРЯСКА СЦЕНЫ (крупный взрыв) ───
  function quake() {
    if (speed === 0) return;
    const sc = document.getElementById('scene');
    if (!sc) return;
    sc.classList.remove('fx-quake');
    void sc.offsetWidth;
    sc.classList.add('fx-quake');
    setTimeout(() => sc.classList.remove('fx-quake'), Math.max(ms(340), 340) + 60);   // тряска 320 мс в CSS (v=aw)
  }

  // ─── АУРА ВОЗНОСЯЩИХ ИСКР (Перегрузка, бафы: Благословение/Щит веры/благодать/Невидимость) ───
  function aura(x, y, st) {
    if (speed === 0) return Promise.resolve(false);
    const p = pal(st);
    const w = put('fx-aurawrap', x, y, { '--c1': p.c1, '--c2': p.c2, '--rgb': p.rgb });
    let html = '';
    for (let i = 0; i < 9; i++) {
      html += `<i class="fx-aura" style="--ax:${((Math.random() - 0.5) * 64).toFixed(1)}px;--ad:${Math.round(ms(760) * (0.7 + Math.random() * 0.6))}ms;animation-delay:${Math.round(i * 55)}ms"></i>`;
    }
    w.innerHTML = html;
    later(w, ms(760) + 1100);
    return wait(ms(500));
  }

  // ─── ЛЕЧЕНИЕ: золотисто-зелёные искры, всплывающие вокруг цели ───
  function healSparkles(x, y) {
    if (speed === 0) return;
    const w = put('fx-healwrap', x, y, {});
    let html = '';
    for (let i = 0; i < 8; i++) {
      html += `<i class="fx-healspark" style="--hx:${((Math.random() - 0.5) * 54).toFixed(1)}px;--hd:${Math.round(ms(950) * (0.75 + Math.random() * 0.5))}ms;animation-delay:${Math.round(i * 70)}ms"></i>`;
    }
    w.innerHTML = html;
    later(w, ms(950) + 1400);
  }

  // ─── БАРЬЕР (Щит): два кольца + мерцание вокруг героя ───
  function barrier(x, y, st) {
    if (speed === 0) return Promise.resolve(false);
    const p = pal(st);
    const w = put('fx-burstwrap fx-barrier-wrap', x, y + 6, { '--c1': p.c1, '--c2': p.c2, '--rgb': p.rgb },
      '<div class="fx-ring r1"></div><div class="fx-ring r2"></div><div class="fx-barrier-glow"></div>');
    later(w, Math.max(ms(820) + 200, 880));   // свечение живёт 760 мс, кольцо r2 — до 810 мс (v=aw)
    return wait(420);
  }

  // ─── ОТРАЖЕНИЯ: три быстрых кольца-мерцания вокруг героя ───
  function veil(x, y, st) {
    if (speed === 0) return Promise.resolve(false);
    const p = pal(st);
    const w = put('fx-burstwrap fx-veil-wrap', x, y + 6, { '--c1': p.c1, '--c2': p.c2, '--rgb': p.rgb },
      '<div class="fx-ring r1"></div><div class="fx-ring r2"></div><div class="fx-ring r3"></div>');
    later(w, Math.max(ms(900) + 200, 940));   // кольцо r3 живёт до 880 мс (v=aw)
    return wait(460);
  }

  // ─── НАКОПЛЕНИЕ ПЕРЕД КАСТОМ: искры сходятся к точке (руки мага) ───
  function chargeGlow(x, y, st) {
    if (speed === 0) return Promise.resolve(false);
    const p = pal(st);
    const w = put('fx-chargewrap', x, y, { '--c1': p.c1, '--c2': p.c2, '--rgb': p.rgb });
    let html = '';
    for (let i = 0; i < 7; i++) {
      const a = (Math.PI * 2 * i) / 7;
      html += `<i class="fx-charge" style="--cx:${(Math.cos(a) * 30).toFixed(1)}px;--cy:${(Math.sin(a) * 30).toFixed(1)}px"></i>`;
    }
    w.innerHTML = html;
    later(w, 620);
    return wait(210);
  }

  function wait(frac) { return new Promise(res => setTimeout(res, ms(frac))); }

  return {
    PAL, STYLES, styleFor, fly, burst, shockRing, flash, quake,
    aura, healSparkles, barrier, veil, chargeGlow,
    set speed(v) { speed = v || 0; }, get speed() { return speed; },
  };
})();
if (typeof window !== 'undefined') window.Fx = Fx;