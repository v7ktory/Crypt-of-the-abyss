import { abilityOptions, spellOptions, spellNote } from './combatOptions'
import { playRest } from '../renderer/rest'
import { revealChest } from '../renderer/treasure'
import {prepareHero} from './Creation'
import {showInventory} from './Inventory'
import {ABIL_RU,ABIL_SHORT,mod,DMG_RU,MAX_LEVEL,MAX_HARD_LEVEL,xpForLevel,CLASSES,SPELLS,FEATS,ENEMIES,ETYPES,TAVERN_INTRO,TAVERN_CONGRATS,VICTORY,THREE_DOORS,TAVERN_PICKER,CURSE,LOOT,EPITAPHS} from '../engine/data'
import { Engine } from '../engine/rules'
import { dispatch, restore } from '../engine/dispatch'
import { odds } from '../engine/odds'
import { vault, configure, useSession, patch, copy } from '../app/session'
import { HeroArt } from '../renderer/heroes'
import { HeroMotion } from '../renderer/hero-motion'
import { Materials } from '../renderer/materials'
import { Sprites } from '../renderer/sprites'
import { TownArt } from '../renderer/townsfolk'
import { Fx } from '../renderer/fx'
import { stage } from '../renderer/stage'
import { playback } from '../renderer/playback'
import { enemyContact } from '../renderer/enemy-motion'
import { createCombatDirector } from '../renderer/presentation'
import { Sound } from '../audio/sound'
import { Music } from '../audio/music'

export function bindGame(){
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));

  // ─── globals ───
  let S = null;                 // состояние движка
  let busy = false;             // идёт проигрывание событий
  // A killing blow can clear the engine's turn queue before its animation starts.
  let finishingCombat = false;
  function showCombatPanel() { return finishingCombat || S?.phase === 'combat'; }
  let visHeroHp = null;         // v=20261215r: промежуточный hp героя во время проигрывания
  const tempo=()=>{
    const {motion,speed}=vault.data.settings
    return motion==='off'||(motion==='system'&&matchMedia('(prefers-reduced-motion: reduce)').matches)?0:speed
  }
  let speed = tempo();                // 1 | 2.2 | 0 (мгновенно)
  let targetUid = null;         // выбранная цель
  let smiteOn = false;          // паладин: кара на выстрел
  let popupFor = null;          // какая панель открыта
  let lvlQueue = [];            // отложенные модалки левелапа
  const lastPos = {};           // последние позиции юнитов (для всплывашек после смерти)
  let tdExitOpen = false;       // зал трёх дверей: центральная дверь открыта после выхода из секции
                                // (визуально, в сейв не пишется — состояние секции не хранится)


  const ROOM_RU = { combat: 'Бой', boss: 'БОСС', sanctuary: 'Святилище', chest: 'Сундук', merchant: 'Торговец', fountain: 'Фонтан', vault: 'Сокровищница', secret: 'Засада', three_doors: 'Три двери', sectioncombat: 'Коридор', miniboss: '⚔ Мини-босс', keychest: 'Тайник', slot: 'Азартный зал' };
  const ITEM_ICO = { weapon: '⚔️', armor: '🥋', shield: '🛡️', potion: '🧪', scroll: '📜', cloak: '🧥', ring: '💍', talisman: '🧿', key: '🗝️' };
  const KIND_RU = { weapon: 'Оружие', armor: 'Доспех', shield: 'Щит', potion: 'Зелье', scroll: 'Свиток', cloak: 'Плащ', ring: 'Кольцо', talisman: 'Талисман', key: 'Ключ' };
  const SLOT_RU = { weapon: 'Оружие', armor: 'Доспех', shield: 'Щит', cloak: 'Плащ', ring: 'Кольцо' };
  const DMG_CLS = { fire: 'fire', cold: 'cold', necrotic: 'necrotic', poison: 'poison', radiant: 'radiant', psychic: 'psychic', thunder: 'thunder', acid: 'acid' };
  // назывательные типы урона для карточек врагов (DMG_RU движка — в творительном падеже, для хроники)
  const DMG_NOM = { slashing: 'рубящий', piercing: 'колющий', bludgeoning: 'дробящий', fire: 'огонь', cold: 'холод', necrotic: 'некротический', psychic: 'психический', poison: 'яд', thunder: 'гром', radiant: 'излучение', acid: 'кислота', force: 'силовой' };
  const ABILS = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
  // покупка очков (point buy 5e): бюджет 27, значения 8–15
  const fmtB = b => (b >= 0 ? '+' + b : '−' + Math.abs(b));
  const sleep = ms => playback.wait(speed ? ms/speed:0);
  const dmgCls = t => DMG_CLS[t] || 'physical';
  const itemIcon = it => ITEM_ICO[it.kind] || '❓';
  const rarCls = it => (it && it.rarity === 'unique') ? 'rar-unique' : (it && it.rarity === 'rare') ? 'rar-rare' : '';


  const saveGame=()=>{if(S&&S.phase!=='dead')void vault.save(S,'save')}
  const loadSlot=id=>vault.data.slots[id] ? structuredClone(vault.data.slots[id]):null
  const clearSlot=id=>vault.clear(id)
  const hasSlot=id=>!!vault.data.slots[id]
  const loadRecords=()=>vault.data.records
  function issue(type,...args){
    if(busy)return []
    visHeroHp=S.hp
    const {events}=dispatch(S,{type,args})
    if(!events.some(ev=>ev.t==='dmg'||ev.t==='heal'))visHeroHp=null
    return events
  }
  const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')

  // ─── экраны / модалки / тост ───
  function showScreen(id) {
    patch({screen:id})
    ;['scr-title', 'scr-create', 'scr-tavern', 'scr-game', 'scr-death'].forEach(s => $('#' + s).classList.toggle('hidden', s !== id));
    // музыка следует за экраном (music.js): этаж/тип комнаты берём из текущего состояния
    Music.screen(id, S && S.floor, S && S.roomType);
  }
  function openModal(id) { $('#' + id).classList.remove('hidden'); }
  function closeModal(id) { $('#' + id).classList.add('hidden'); hideItemTip(); }
  function anyModalOpen() { return $$('.modal').some(m => !m.classList.contains('hidden')); }

  let toastTimer = null;
  function toast(msg, ms) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.add('hidden'), ms || 2200);
  }

  function lootPopup(ev) {
    const host = $('#popups');
    const d = document.createElement('div');
    d.className = 'loot-card';
    d.innerHTML = `<div class="lc-top"><span class="lc-ico">${itemIcon(ev.item)}</span>` +
      `<span class="lc-name ${rarCls(ev.item)}">${Engine.itemName(ev.item)}</span></div>` +
      `<div class="lc-desc">${Engine.itemDesc(ev.item)}</div>` +
      `<div class="lc-from">добыто: ${ev.from || '—'}</div>`;
    host.appendChild(d);
    while (host.children.length > 4) host.firstChild.remove();
    setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 500); }, 3200);
  }

  // ─── выпадающая панель (умения / предметы) ───
  function showPopup(anchor, items, key, below) {
    const p = $('#pop-panel');
    p.innerHTML = '';
    if (!items.length) p.innerHTML = '<div class="inv-empty">— пусто —</div>';
    items.forEach(it => {
      const b = document.createElement('button');
      b.className = 'pp-item';
      b.disabled = !!it.disabled;
      b.innerHTML = `<span class="pp-name">${it.label}${it.tag ? `<span class="pp-tag">${it.tag}</span>` : ''}</span>` +
        (it.desc ? `<div class="pp-desc">${it.desc}</div>` : '');
      b.onclick = () => { if (it.onClick) it.onClick(); };
      p.appendChild(b);
    });
    const r = anchor.getBoundingClientRect();
    // v=20261216o — ширина панели адаптивна (фикс 430px вылезал за телефон 390px),
    // позиция зажата в вьюпорте по обеим осям (owner: надписи не влезали в экран)
    const pw = Math.min(430, Math.round(window.innerWidth * 0.94));
    p.style.width = pw + 'px';
    p.style.left = Math.max(8, Math.min(r.left, window.innerWidth - pw - 8)) + 'px';
    p.classList.remove('hidden');
    const ph = p.offsetHeight;
    if (below) {   // карточка врага — ниже плиты
      let top = r.bottom + 8;
      if (top + ph > window.innerHeight - 8) top = Math.max(8, window.innerHeight - ph - 8);
      p.style.top = top + 'px'; p.style.bottom = 'auto';
    } else {
      let bot = window.innerHeight - r.top + 8;
      bot = Math.min(bot, window.innerHeight - ph - 8);
      p.style.bottom = Math.max(8, bot) + 'px'; p.style.top = 'auto';
    }
    popupFor = key;
  }
  function closePopup() { $('#pop-panel').classList.add('hidden'); popupFor = null; }

  let tipFor = null;
  function showItemTip(sl) {
    const it = findItem(S.eq[sl.dataset.slot]);
    if (!it) { hideItemTip(); return; }
    if (tipFor === sl) return;
    tipFor = sl;
    const t = $('#item-tip');
    t.innerHTML =
      `<div class="it-name ${rarCls(it)}">${itemIcon(it)} ${Engine.itemName(it)}</div>` +
      `<div class="it-kind">${KIND_RU[it.kind] || it.kind}</div>` +
      `<div class="it-desc">${Engine.itemDesc(it)}</div>` +
      (Engine.itemValue(it) ? `<div class="it-val">💰 ${Engine.itemValue(it)} зол.</div>` : '');
    t.classList.remove('hidden');
    const r = sl.getBoundingClientRect();
    const tw = t.offsetWidth, th = t.offsetHeight;
    let x = r.right + 10;                       // справа от слота, если влезает
    if (x + tw > window.innerWidth - 8) x = r.left - tw - 10;
    if (x < 8) x = 8;
    let y = Math.min(r.top, window.innerHeight - th - 8);
    if (y < 8) y = 8;
    t.style.left = x + 'px';
    t.style.top = y + 'px';
  }
  function hideItemTip() {
    if (!tipFor) return;
    tipFor = null;
    $('#item-tip').classList.add('hidden');
  }
  document.addEventListener('mouseover', (e) => {
    const sl = e.target && e.target.closest ? e.target.closest('.doll-slot.filled') : null;
    if (sl) showItemTip(sl); else hideItemTip();
  });
  document.addEventListener('scroll', hideItemTip, true);

  // ═══ СОЗДАНИЕ ГЕРОЯ ═══
  function startRun(creCls,creGender,creAssign) {
    if (!creCls) return;
    const name = ($('#inp-name').value || '').trim() || 'Безымянный';
    if(hasSlot(creCls)&&!confirm(copy('Заменить сохранённый поход этого класса?', 'Replace the saved expedition for this class?')))return
    S = Engine.newGame({
      cls: creCls, name, gender: creGender,
      stats: Object.assign({}, creAssign),
      seed: (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) | 0,
    });
    void vault.save(S,'start')
    tdExitOpen = false;
    showTavern('intro');
  }

  let tavernMode = null;
  let congratsIdx = 0;
  const TAVERN_NPC = {
    'Трактирщик Бран': 'tavernkeeper', 'Кузнец Грум': 'smith', 'Стражник Тихон': 'guard',
    'Травница Марта': 'herbalist', 'Ребёнок Толя': 'child', 'Торговец': 'merchant',
  };
  function showTavern(mode) {
    tavernMode = mode;
    congratsIdx = 0;
    const tbg = document.querySelector('.tavern-bg');        // сцена таверны (v=20261213b) — один раз
    if (tbg && !tbg.querySelector('.tv-scene')) tbg.insertAdjacentHTML('afterbegin', Sprites.tavernScene());
    renderTavern();
    showScreen('scr-tavern');
  }
  function tavernNpcs(speakers, talkWho) {
    return '<div class="tavern-npcs">' + speakers.map(who =>
      `<div class="tavern-npc${who === talkWho ? ' talk' : ''}">` +
      Sprites.svg(TAVERN_NPC[who] || 'tavernkeeper', 'tn-sp') +
      `<div class="tn-name">${who}</div></div>`
    ).join('') + '</div>';
  }
  function renderTavern() {
    const box = $('#tavern-body');
    if (!box) return;
    let h = '';
    if (tavernMode === 'intro') {
      h = '<div class="tv-title">Таверна у ворот подземелья</div>' +
        tavernNpcs(['Трактирщик Бран'], 'Трактирщик Бран') +
        `<div class="tv-speech"><b>${TAVERN_INTRO.who}:</b> «${TAVERN_INTRO.line}»</div>` +
        '<div class="title-btns"><button class="btn gold big" id="tv-go">⚔ Вперёд!</button></div>';
    } else if (tavernMode === 'rest') {
      h = '<div class="tv-title">Таверна · этаж ' + (S ? S.floor : '?') + '</div>' +
        tavernNpcs(['Трактирщик Бран', 'Торговец'], 'Трактирщик Бран') +
        '<div class="tv-speech"><b>Трактирщик Бран:</b> «Отдыхай, искатель. Очаг тёплый, кружка не пустая, торговец при деле всегда. Вернёшься в подземелье — выберешь этаж сам».</div>' +
        '<div class="title-btns">' +
        '<button class="btn gold big" id="tv-back">⚔ Вернуться в подземелье</button>' +
        '<button class="btn" id="tv-shop">🛒 Торговец</button>' +
        '<button class="btn" id="tv-rest">🔥 Привал</button>' +
        '<button class="btn" id="tv-inv">🎒 Инвентарь</button>' +
        '</div>';
    } else if (tavernMode === 'congrats') {
      if (congratsIdx < TAVERN_CONGRATS.length) {
        const line = TAVERN_CONGRATS[congratsIdx];
        const speakers = [];
        TAVERN_CONGRATS.forEach(c => { if (!speakers.includes(c.who)) speakers.push(c.who); });
        h = '<div class="tv-title">Город встречает героя</div>' +
          tavernNpcs(speakers, line.who) +
          `<div class="tv-speech"><b>${line.who}:</b> «${line.line}»</div>` +
          `<div class="title-btns"><button class="btn gold big" id="tv-next">${congratsIdx + 1 < TAVERN_CONGRATS.length ? 'Дальше ▸' : '🏆 Финал'}</button></div>`;
      } else {
        h = '<div class="tv-title tv-win">🏆 ПОБЕДА</div>' +
          tavernNpcs(['Трактирщик Бран', 'Кузнец Грум', 'Стражник Тихон', 'Травница Марта', 'Ребёнок Толя'], '') +
          (S ? '<div class="tv-stats">' +
            `<div class="ds"><b>${S.room}</b><span>комнат пройдено</span></div>` +
            `<div class="ds"><b>${S.kills}</b><span>тварей упокоено</span></div>` +
            `<div class="ds"><b>${S.goldEarned}</b><span>золота добыто</span></div>` +
            `<div class="ds"><b>${S.level}</b><span>уровень героя</span></div>` +
            '</div>' : '') +
          '<div class="tv-final">Дракон Древнего Белого повержен, сокровищница раскрыта, и имя вашего героя ' +
          'вписано в книгу почётных таверны. Поход можно продолжить — склеп всё ещё ждёт — или уйти на славу.</div>' +
          '<div class="title-btns"><button class="btn gold big" id="tv-title">На титульный экран</button></div>';
      }
    }
    box.innerHTML = h;
    const go = $('#tv-go');
    if (go) go.onclick = tavernGo;
    const back = $('#tv-back');
    if (back) back.onclick = () => { renderPicker(); openModal('modal-picker'); };
    const shop = $('#tv-shop');
    if (shop){
       shop.onclick=openShop
       const merchant=box.querySelector('.town-merchant')?.closest('.tavern-npc')
       if(merchant){
        merchant.onclick=openShop
        merchant.setAttribute('role','button')
        merchant.tabIndex=0
        merchant.onkeydown=e=>{if([' ','Enter'].includes(e.key))openShop()}
       }
    }
    const rest = $('#tv-rest');
    if (rest) rest.onclick = () => { renderRest(); openModal('modal-rest'); };
    const inv = $('#tv-inv');
    if (inv) inv.onclick = () => { renderInv(); openModal('modal-inv'); };
    const next = $('#tv-next');
    if (next) next.onclick = () => { congratsIdx++; renderTavern(); };
    const fin = $('#tv-title');
    if (fin) fin.onclick = () => { showScreen('scr-title'); refreshTitle(); };
  }
  // «Вперёд!» в таверне начала — вход в подземелье (этаж 1, комната 1)
  function tavernGo() {
    showScreen('scr-game');
    beginGameplay();
    const evs = issue('enterRoom');
    playAll(evs).then(() => pump()).then(saveGame);
  }

  // ═══ СЦЕНА ═══
  function applySceneTheme() {
    const fd = Engine.floorData(S.floor);
    const sc = $('#scene');
    const cursed = !!S.roomCursed;                 // Кровавое проклятие: мрачная кровавая палитра
    sc.classList.toggle('cursed', cursed);
    if (cursed) {
      sc.style.setProperty('--tint', '#3a0e0a');
      sc.style.setProperty('--accent', '#d04535');
    } else {
      sc.style.setProperty('--tint', fd.tint || '#2a2015');
      sc.style.setProperty('--accent', fd.accent || '#c98f3c');
    }
  }

  // ключ спрайта героя с учётом пола (женские варианты: cls + '-f')
  function heroKey() { return S.cls + (S.gender === 'f' ? '-f' : ''); }
  function heroSpriteKey() {
    return heroKey() + (S && S.goldCloak ? '-cloak' : '') + (S && S.flameBlade ? '-flame' : '');
  }
  function heroGear() {
    return { weapon: findItem(S.eq.weapon)?.id, armor: findItem(S.eq.armor)?.id, shield: !!S.eq.shield };
  }
  let heroSpKey = null;
  function refreshHeroSprite() {
    const host = $('#sc-hero');
    if (!host || !S) return;
    const gear = heroGear();
    const want = [heroSpriteKey(), gear.weapon, gear.armor, gear.shield].join(':');
    host.classList.toggle('ha-veiled', !!(S.fx.hidden || S.fx.invis));
    host.classList.toggle('ha-poisoned', S.fx.poison > 0);
    if (want === heroSpKey && host.querySelector('.hero-sp')) return;
    heroSpKey = want;
    host.innerHTML = Sprites.svg(heroSpriteKey(), 'hero-sp', gear);
  }

  function buildSceneStatic() {
    const torches = $('#sc-torches');
    torches.innerHTML = ['t1', 't2', 't3'].map(c => Sprites.svg('torch', 'torch ' + c)).join('');
    heroSpKey = null;
    refreshHeroSprite();   // модель: класс/пол + золотой плащ (этаж ≥16)
    // декор: паутина в углах + дверь в стене + кости на полу
    const decor = $('#sc-decor');
    decor.innerHTML =
      `<div style="position:absolute;right:0;top:0;width:110px;opacity:.8">${Sprites.svg('web', '')}</div>` +
      `<div style="position:absolute;left:0;top:0;width:110px;transform:scaleX(-1);opacity:.8">${Sprites.svg('web', '')}</div>` +
      `<div id="decor-door" style="position:absolute;right:14%;bottom:22%;height:44%;opacity:.9;z-index:4">${Sprites.svg('door', '')}</div>` +
      `<div style="position:absolute;left:24%;bottom:14%;width:90px;opacity:.85;z-index:5">${Sprites.svg('bones', '')}</div>`;
    applySceneTheme();
  }

  function renderProp() {
    const host = $('#sc-prop');
    const previous = [...host.querySelectorAll('.vc')].map(node => node.classList.contains('opened'));
    host.innerHTML = '';
    const mk = (key, cls, label) => {
      const w = document.createElement('div');
      w.className = 'prop-wrap';
      w.innerHTML = Sprites.svg(key, 'prop-sp ' + (cls || '')) +
        (label ? `<div class="prop-label">${label}</div>` : '');
      if (label) w.title = label;
      host.appendChild(w);
      return w;
    };
    const t = S.roomType;
    // в зале трёх дверей и коридорах секции стандартная дверь на стене — лишняя
    const dd = $('#decor-door');
    if (dd) dd.style.display = (t === 'three_doors' || t === 'sectioncombat' || t === 'miniboss' || t === 'keychest' || t === 'slot') ? 'none' : '';
    if (t === 'chest') {
      const w = mk('chest', S.chestOpened ? 'opened' : '', S.chestOpened ? 'пусто' : 'нажмите, чтобы открыть');
      if (!S.chestOpened) w.style.cursor = 'pointer', w.onclick = () => doOpenChest();
    } else if (t === 'vault') {
      const left = S.vaultLeft || 0;
      for (let i = 0; i < 3; i++) {
        const opened = previous.length === 3 && previous.filter(Boolean).length === 3 - left ? previous[i] : i < 3 - left;
        const w = mk('chest', 'vc' + (opened ? ' opened' : ''), opened ? 'пусто' : 'нажмите, чтобы открыть');
        if (!opened) w.style.cursor = 'pointer', w.onclick = () => doOpenVault(w);
      }
      const wf = mk('fountain', S.fountainUsed ? 'used' : '', S.fountainUsed ? 'вода иссякла' : 'выпить воды');
      if (!S.fountainUsed) wf.style.cursor = 'pointer', wf.onclick = () => doFountain();
    } else if (t === 'three_doors') {
      if (S.inv.some(i => i.kind === 'key')) {
        mk('door_locked', '', 'захлопнулась');
      } else {
        const wIn = mk('door_open', '', 'войти в тёмный коридор');
        wIn.style.cursor = 'pointer'; wIn.onclick = () => doEnterSection();
      }
      mk(tdExitOpen ? 'door_open' : 'door_closed', '', tdExitOpen ? 'открыта' : 'закрыта');
      const wLock = mk('door_locked', '', 'заперта');
      wLock.style.cursor = 'pointer'; wLock.onclick = () => doAdvance();
    } else if (t === 'keychest') {
      // конец секции: сундук с серебряным ключом + открытая дверь обратно в зал
      const w = mk('chest', S.chestOpened ? 'opened' : '', S.chestOpened ? 'пусто' : 'нажмите, чтобы открыть');
      if (!S.chestOpened) w.style.cursor = 'pointer', w.onclick = () => doOpenSectionChest();
      const wd = mk('door_open', '', 'выход в зал');
      wd.style.cursor = 'pointer'; wd.onclick = () => doSectionExit();
    } else if (t === 'slot') {
      // Азартный зал (v=20261215s): вместо реквизита — игровой автомат (кликабельный рычаг)
      renderSlotMachine();
    } else if (t === 'fountain') {
      const w = mk('fountain', S.fountainUsed ? 'used' : '', S.fountainUsed ? 'вода иссякла' : 'выпить воды');
      if (!S.fountainUsed) w.style.cursor = 'pointer', w.onclick = () => doFountain();
    } else if (t === 'merchant' || t === 'sanctuary') {
      const trader = mk('merchant', 'trader-sp', 'торговец');
      trader.style.cursor = 'pointer';
      trader.onclick = openShop;
      if (t === 'sanctuary') {
        const w = mk('fountain', S.fountainUsed ? 'used' : '', S.fountainUsed ? 'вода иссякла' : 'выпить воды');
        if (!S.fountainUsed) w.style.cursor = 'pointer', w.onclick = () => doFountain();
      }
    }
  }

  const REEL_SYMS = ['⚔', '🛡', '💎', '🔮', '🗝', '🪙', '🎲', '☠', '👹', '🔥', '🩸'];
  const REEL_OUT = {
    nothing: ['🎲', '🗝', '☠'],
    refund: ['🪙', '🪙', '🪙'],
    double: ['💰', '💰', '💰'],
    rare: ['🔷', '🔷', '🔷'],
    unique: ['👑', '👑', '👑'],
    common: ['🛡', '🛡', '🛡'],
    healFull: ['💚', '💚', '💚'],
    healHalf: ['🍃', '💚', '🍃'],
    hpLoss: ['💀', '🩸', '💀'],
    combat: ['⚔', '👹', '⚔'],
  };
  // v=20261216j — символы и свечение ПОСЛЕДНЕГО броска: после спина renderProp перерисовывает
  // алтарь (колбэк doSlotSpinGold), без памяти кубики «пустели» бы до ❔❔ и гасло бы свечение;
  // результат держится до следующего броска
  let reelLast = null;
  function renderSlotMachine() {
    const host = $('#sc-prop');
    // v=20261215z — цена ФИКСИРОВАНА при входе в зал (slotPrice): показываем её, а не
    // пересчёт от текущего золота (старая схема «таяла» цену после каждого проигрыша)
    const price = Engine.slotPrice(S);
    const canGold = price >= 1 && S.gold >= price;
    const hasItem = ['weapon', 'armor', 'shield', 'cloak', 'ring'].some(k => S.eq[k]);
    const d = document.createElement('div');
    d.className = 'slot-machine' + (reelLast ? (reelLast.win ? ' sm-win' : ' sm-lose') : '');
    d.innerHTML =
      '<div class="sm-top">АЛТАРЬ ЖАДНОСТИ</div>' +
      '<div class="sm-dice" title="бросить кубы">' +
      [0, 1, 2].map(i => '<div class="sm-die"><span>' + (reelLast ? reelLast.faces[i] : '❔') + '</span></div>').join('') +
      '</div>' +
      '<div class="sm-bet">' + (canGold ? 'цена: ' + price + ' зол.' : (hasItem ? 'цена: предмет' : 'нечем ставиться')) + '</div>';
    d.querySelector('.sm-dice').onclick = () => doSlotPlay();
    host.appendChild(d);
  }
  // клик по кубикам: золото (если хватает на фиксированную цену при входе),
  // иначе — выбор предмета (v=20261215z)
  function doSlotPlay() {
    if (busy || !S || S.phase === 'combat' || S.phase === 'dead') return;
    const price = Engine.slotPrice(S);
    if (price >= 1 && S.gold >= price) doSlotSpinGold();
    else doSlotItemPick();
  }
  function doSlotSpinGold() {
    act(() => issue('slotSpinGold'), () => renderProp());
  }
  function doSlotSpinItem(slot) {
    act(() => issue('slotSpinItem', slot), () => renderProp());
  }
  function doSlotItemPick() {
    const slotRu = { weapon: 'Оружие', armor: 'Броня', shield: 'Щит', cloak: 'Плащ', ring: 'Кольцо' };
    const items = [];
    Object.keys(slotRu).forEach(k => {
      const it = S.eq[k] ? findItem(S.eq[k]) : null;
      if (!it) return;
      items.push({
        label: '🎲 ' + Engine.itemName(it), tag: 'ставка · ' + slotRu[k],
        desc: 'Отдать этот предмет алтарю. Возврат/удвоение — предмет вернётся; приз-снаряжение придёт ВЗАМЕН предмета; в остальных случаях (пусто, лечение, −хиты, враг) предмет потерян.',
        onClick: () => { closePopup(); doSlotSpinItem(k); },
      });
    });
    if (!items.length) { toast('Нечем ставиться.'); return; }
    const anchor = $('#sc-prop .slot-machine') || $('#act-hint');
    showPopup(anchor, items, 'slotbet', true);
  }
  // Бросок кубиков: кувырок с разнесёнными остановками, отскок и символы исхода,
  // баннер результата и всплывающую ставку. Скорость 0 (мгновенно) — как у других анимаций.
  async function playReels(ev) {
    const m = document.querySelector('#sc-prop .slot-machine');
    if (speed !== 0) Sound.dice(speed);
    const out = REEL_OUT[ev.outcome] || REEL_OUT.nothing;
    const rnd = () => REEL_SYMS[Math.floor(Math.random() * REEL_SYMS.length)];
    const dice = m ? Array.from(m.querySelectorAll('.sm-die')) : [];
    // v=20261216i: рычаг заменён броском — кубики кувыркаются со сдвигом и падают
    dice.forEach(el => { el.classList.remove('thrown', 'land'); el.style.animationDelay = ''; void el.offsetWidth; });
    if (speed !== 0) dice.forEach((el, i) => { el.style.animationDelay = (i * .07) + 's'; el.classList.add('thrown'); });
    const dur = speed === 0 ? 0 : 1450;
    const t0 = Date.now();
    await Promise.all(dice.map((el, i) => new Promise(res => {
      const face = el.querySelector('span');
      const stopAt = Math.round(dur * (0.45 + i * 0.275));
      const iv = setInterval(() => {
        if (Date.now() - t0 < stopAt) { if (speed !== 0) face.textContent = rnd(); }
        else { clearInterval(iv); face.textContent = out[i]; el.classList.remove('thrown'); el.classList.add('land'); res(); }
      }, 65);
    })));
    // v=20261215t: «выигрыш» (свечение автомата) — возврат/удвоение/призы/лечение;
    // пусто/−хиты/враг — тускнеет
    const win = ['refund', 'double', 'rare', 'unique', 'common', 'healFull', 'healHalf'].indexOf(ev.outcome) >= 0;
    if (m) {
      m.classList.remove('sm-win', 'sm-lose');
      void m.offsetWidth;
      m.classList.add(win ? 'sm-win' : 'sm-lose');
    }
    reelLast = { faces: out.slice(), win: win };   // v=20261216j — результат держим до следующего броска
    const big = ev.outcome === 'unique' || ev.outcome === 'rare' || ev.outcome === 'double' || ev.outcome === 'healFull';
    const txt = { nothing: 'Пусто. Алтарь забирает ставку.', refund: 'Алтарь возвращает ставку.', double: 'УДВОЕНИЕ СТАВКИ!', rare: 'РЕДКОЕ СНАРЯЖЕНИЕ!', unique: 'ЛЕГЕНДАРНОЕ СНАРЯЖЕНИЕ!', common: 'Обычное снаряжение.', healFull: ev.healed > 0 ? 'ПОЛНОЕ ИСЦЕЛЕНИЕ!' : 'Хиты и так полны.', healHalf: 'Половина хитов восстановлена.', hpLoss: ev.hurt > 0 ? 'Тьма царапает вас: −' + ev.hurt + ' хитов.' : 'Кубы замерли — тьма прошла мимо.', combat: 'Из-под кубов вырвался враг!' }[ev.outcome] || '';
    banner('🎲 ' + txt, big ? '' : 'small', big ? 1800 : 1200);
    if (ev.betKind === 'gold' && ev.amt) {
      if (ev.outcome === 'double' || ev.outcome === 'refund') floatAt('hero', '+' + ev.back + ' зол.', 'goldf');
      else if (ev.outcome === 'nothing') floatAt('hero', '−' + ev.amt + ' зол.', 'note');
    }
    // v=20261215t: потеря хитов — красный флоат (лечение рисует событие 'heal' движка:
    // золотые искры + «+N Азартный зал»)
    if (ev.outcome === 'hpLoss' && ev.hurt > 0) floatAt('hero', '−' + ev.hurt + ' хитов', 'note');
    await sleep(win ? 800 : 500);
  }

  function renderEnemies() {
    const host = $('#sc-enemies');
    host.innerHTML = '';
    if (!S || S.phase !== 'combat') return;
    S.enemies.forEach(e => {
      if (!e.alive) return;
      const base = ENEMIES[e.id];
      const d = document.createElement('div');
      d.className = 'enemy-unit' + (e.boss ? ' boss' : '') + (e.mini ? ' mini' : '') +
        (e.caster ? ' caster' : '') + (e.shadow ? ' shadow' : '') + (base.size >= 1.7 ? ' big' : '') + (e.uid === targetUid ? ' targeted' : '');
      d.dataset.uid = e.uid;
      d.setAttribute('role','button')
      d.tabIndex=0
      d.onkeydown=ev=>{if(ev.target===d&&[' ','Enter'].includes(ev.key)){ev.preventDefault();d.click()}}

      d.style.setProperty('--sc', base.size || 1);
      d.innerHTML =
        `<div class="e-card"><div class="e-name">${e.boss ? '👑 ' : e.mini ? '⚔ ' : ''}${e.caster ? '✦ ' : ''}${e.name}<button class="e-info" title="Информация о враге: вид, КД, атаки, способности">ⓘ</button></div>` +
        `<div class="e-sub">${e.boss ? base.name + ' · ' : ''}${e.mini ? '⚔ Мини-босс · ' : ''}${e.caster ? '✦ Осквернённый · ' : ''}КД ${e.ac}</div>` +
        `<div class="e-hpbar"><i style="width:${Math.max(0, Math.round(e.hp / e.maxHp * 100))}%"></i></div>` +
        `<div class="e-hptxt">${Math.max(0, e.hp)} / ${e.maxHp}</div></div>` +
        `<div class="e-sprite">${Sprites.svg(base.sprite, 'enemy-sp', {id:e.id})}</div>`;
      // ⓘ — карточка врага; stopPropagation, чтобы не срабатывал выбор цели
      d.querySelector('.e-info').onclick = ev => { ev.stopPropagation(); showEnemyInfo(e, ev.currentTarget); };
      d.onclick = () => { if(busy)return;targetUid = e.uid; renderTargeting(); updateActions(); };
      host.appendChild(d);
    });
    // v=20261216ad: в телефонном ландшафте юнит врага — ряд [спрайт | плашка]; при 4+
    // врагах или когда ряд не влезает в поле (scrollWidth шире зоны — например три
    // крупных с длинными именами) вешаем .crowded: CSS откатывается на накладной
    // расклад (плашка ПЕРЕД спрайтом). Класс снимаем ПЕРЕД замером — в .crowded бокс
    // равен контенту и перелив не виден. Пересчёт и в die-кейсе — без пересборки
    host.classList.remove('crowded');
    const rowFits = host.scrollWidth <= host.clientWidth + 2;
    host.classList.toggle('crowded', S.enemies.filter(e => e.alive).length >= 4 || !rowFits);
    // цель по умолчанию — первый живой
    if (targetUid == null || !S.enemies.some(e => e.uid === targetUid && e.alive)) {
      const first = S.enemies.find(e => e.alive);
      targetUid = first ? first.uid : null;
      renderTargeting();
    }
  }

  function updateEnemyBars(ev) {
    S.enemies.forEach(e => {
      const u = document.querySelector(`#sc-enemies .enemy-unit[data-uid="${e.uid}"]`);
      if (!u) return;
      // v=20261215r: бар цели рисуем из hp события (промежуточное значение после этого
      // удара), а не из state — плеер проигрывает события, а state к этому моменту уже
      // финален (двойная атака: после первого удара бар показывал hp минус ОБА удара —
      // «результат обоих ударов сразу», не синхронно с анимацией)
      if(ev && ev.target!==e.uid)return;
      const hp = ev?.hp ?? e.hp;
      u.querySelector('.e-hpbar i').style.width = Math.max(0, Math.round(hp / e.maxHp * 100)) + '%';
      u.querySelector('.e-hptxt').textContent = Math.max(0, hp) + ' / ' + e.maxHp;
      // v=20261216a: toggle, не add-only — зомби, спасшийся «Стойкостью нежити» (остался
      // на 1 хите), терял отметку только с перерисовкой сцены
      u.classList.toggle('dead-u', hp <= 0);
    });
  }

  function showEnemyInfo(e, anchor) {
    const key = 'enemy-' + e.uid;
    if (popupFor === key) { closePopup(); return; }
    const base = ENEMIES[e.id];
    const items = [];
    items.push({
      label: (e.boss ? '👑 ' : e.mini ? '⚔ ' : '') + e.name, tag: 'CR ' + base.cr,
      // v=20261214m: «Тень Бездны» — без опыта и дропа; в карточке «Опыт» не показываем
      desc: (e.shadow ? 'Отражение твари, забредшей слишком глубоко. Вид: ' + base.name :
        e.mini ? 'Хранитель секции — опыт и золото ×2. Вид: ' + base.name : e.boss ? 'Страж этажа. Вид: ' + base.name : 'Вид: ' + base.name) +
        (e.shadow ? '' : ' · Опыт: ' + base.xp) + ' · КД: ' + e.ac + ' · Хиты: ' + Math.max(0, e.hp) + '/' + e.maxHp +
        ' · Инициатива: ' + fmtB(base.init),
    });
    if (e.caster && e.spell) {
      // «Осквернённые Бездной» (v=20261213k): кастер не бьёт физически и не использует
      // карточные спецприёмы — вместо них показываем его заклинание Бездны
      const s = e.spell;
      items.push({
        label: '✦ ' + s.name, tag: s.dice + ' · СЛ ' + s.dc,
        desc: 'Заклинание Бездны (' + (DMG_NOM[s.t] || s.t) + ' урон): спасбросок ' +
          (ABIL_SHORT[s.save] || s.save) + ', игнорирует КД; половина урона при успехе. Творит каждый раунд.',
      });
    } else {
      (base.attacks || []).forEach(a => {
        items.push({
          label: a.name + (a.count > 1 ? ' ×' + a.count : ''),
          tag: '+' + a.bonus + ' · ' + a.dmg,
          desc: 'Урон: ' + (DMG_NOM[a.t] || a.t) + (a.ranged ? ' · дальняя атака' : '') +
            (a.onHit && a.onHit.note ? ' — ' + a.onHit.note : ''),
        });
      });
      (base.special || []).forEach(sp => {
        const bits = [];
        if (sp.recharge) bits.push('перезарядка ' + sp.recharge.join('–'));
        if (sp.cd) bits.push('каждый ' + sp.cd + '-й ход');
        if (sp.once) bits.push('раз за бой');
        if (sp.amt) bits.push(sp.amt + ' хитов/ход');
        items.push({ label: sp.name || 'Регенерация', tag: bits.join(' · '), desc: sp.note || '' });
      });
    }
    if (e.curse) {
      items.push({
        label: '☠ Кровавое проклятие', tag: 'комната проклята',
        desc: '+' + e.curse.atk + ' к атаке, +' + e.curse.dmg +
          ' урона каждым попаданием, макс. хиты увеличены на ' + Math.round(CURSE.hpPct * 100) + '%.',
      });
    }
    if (base.vuln && base.vuln.length) {
      items.push({ label: 'Уязвимость', desc: 'Получает увеличенный урон: ' + base.vuln.map(t => DMG_NOM[t] || t).join(', ') });
    }
    showPopup(anchor, items, key, true);
  }

  function renderTargeting() {
    $$('#sc-enemies .enemy-unit').forEach(u =>
      u.classList.toggle('targeted', parseInt(u.dataset.uid, 10) === targetUid));
  }

  function renderInit() {
    if (finishingCombat) return;
    const strip = $('#init-strip');
    strip.innerHTML = '';
    const cleared = S?.phase === 'explore' && S.roomCleared && ['combat','boss','secret','miniboss','sectioncombat'].includes(S.roomType);
    $('#scr-game').classList.toggle('cleared', !!cleared);
    $('#scr-game').classList.toggle('caster-cleared', !!cleared && Engine.featUnlocked(S, 'recover'));
    if (cleared) {
      const result = document.createElement('span');
      result.className = 'run-totals';
      result.textContent = copy('За поход · Побеждено врагов ', 'Expedition · Enemies defeated ') + S.kills +
        copy(' · Опыт ', ' · XP ') + S.xp;
      strip.append(result);
    }
    if (!S || S.phase !== 'combat') return;
    S.turnQueue.forEach((q, i) => {
      const en = q.who === 'hero' ? null : S.enemies.find(e => e.uid === q.who);
      const name = q.who === 'hero' ? S.name : (en ? en.name : '—');
      const chip = document.createElement('span');
      chip.className = 'init-chip' + (q.who === 'hero' ? ' hero' : '') +
        (i === S.turnIdx ? ' cur' : '') + (en && !en.alive ? ' dead' : '');
      chip.textContent = (i === S.turnIdx ? '▸ ' : '') + name + ' (' + q.init + ')';
      strip.appendChild(chip);
    });
  }

  // ═══ ПАНЕЛИ ═══
  function statusChips() {
    const fx = S.fx, out = [];
    if (fx.bless > 0) out.push(['Благословение', 'good']);
    if (fx.concSpell) out.push(['Конц.: ' + (SPELLS[fx.concSpell] ? SPELLS[fx.concSpell].name : ''), 'good']);
    if (fx.favor > 0) out.push(['Благодать +1d4', 'good']);
    if (fx.acSof > 0) out.push(['Щит веры +2 КД', 'good']);
    if (fx.shieldBuff) out.push(['Щит +2 КД', 'good']);
    if (fx.invis > 0) out.push(['Невидимость', 'good']);
    if (fx.images > 0) out.push(['Отражения ×' + fx.images, 'good']);
    if (fx.advNext) out.push(['Преимущество', 'good']);
    if (fx.hidden) out.push(['Скрыт', 'good']);
    if (fx.biHeld) out.push(['Вдохновение ' + fx.biHeld, 'good']);
    if (fx.quickenReady) out.push(['Ускор. заклинание', 'good']);
    if (S.cls === 'fighter' && S.flameBlade && S.phase === 'combat') out.push(['🔥 Пламенный клинок', 'good']);   // v=20261215ab
    if (S.cast2Offered && S.cast2On !== false) out.push(['⚡ 2-е заклинание (−1 очко колдовства)', 'good']);
    if (fx.paralysis > 0) out.push(['Паралич', 'bad']);
    if (fx.charm > 0) out.push(['Очарован', 'bad']);
    if (fx.poison > 0) out.push(['Яд −2 к атаке', 'bad']);
    if (fx.curse > 0) out.push(['Проклятие −2 к спасам', 'bad']);
    if (S.bonusUsed && S.phase === 'combat') out.push(['бонус истрат.', '']);
    return out;
  }

  function refresh() {
    if (!S) return;
    refreshHeroSprite();   // v=20261215ab: модель «Пламенного клинка» (смена при активации/гашении; ключ не сменился = no-op)
    const cls = CLASSES[S.cls];
    const fd = Engine.floorData(S.floor);
    // верхняя панель
    $('#tb-hero').textContent = cls.ico + ' ' + S.name + ' · ' + cls.name + ' ' + S.level + ' ур.';
    $('#tb-floor').textContent = fd.name;
    const clearedRoom = !finishingCombat && (S.roomType === 'combat' || S.roomType === 'boss' || S.roomType === 'secret') && S.roomCleared && S.phase !== 'combat';
    const inSection = !!(S.section && S.section.active);
    $('#tb-room').innerHTML = inSection
      ? 'Этаж <b>' + S.floor + '</b> · <b class="tb-section">' + THREE_DOORS.section + ' ' + S.section.idx + '/' + S.section.len + '</b>' +
      (S.roomCursed ? ' · <b class="tb-curse">☠ Проклята</b>' : '')
      : 'Этаж <b>' + S.floor + '</b> · комната <b>' + Engine.roomInFloor(S.room) + '</b> · ' +
      (clearedRoom ? 'Очищено' : (ROOM_RU[S.roomType] || '…')) + (S.roomCursed ? ' · <b class="tb-curse">☠ Проклята</b>' : '');
    $('#tb-gold').textContent = '💰 ' + S.gold;
    // панель героя
    // v=20261215r: во время проигрывания 'dmg'-событий герой рисуется из промежуточного
    // visHeroHp (state.hp финален уже до плеера — несколько атак врага подряд)
    const hpShown = visHeroHp != null ? visHeroHp : S.hp;
    const hpPct = Math.max(0, Math.round(hpShown / S.maxHp * 100));
    // v=20261216f: «ранен» — красный пульсирующий виньет при хите ≤30% (порт 2.0 #scene.wounded);
    // порог как у .hpbar.low, гаснет на полном хите и после смерти (S.hp > 0)
    $('#scene').classList.toggle('wounded', S.hp > 0 && hpPct <= 30);
    const tPrev = S.level > 1 ? xpForLevel(S.level - 1) : 0;
    const tNext = S.level < MAX_HARD_LEVEL ? xpForLevel(S.level) : null;
    const xpPct = tNext ? Math.min(100, Math.round((S.xp - tPrev) / (tNext - tPrev) * 100)) : 100;
    let slotsHtml = '';
    if (Object.keys(cls.spells).length) {
      const maxC = Engine.maxSlotCircle(S);
      const left = Engine.slotsLeft(S);
      const slotArr = cls.slots[Math.min(S.level, MAX_LEVEL)] || [0, 0, 0];
      for (let c = 0; c < maxC; c++) {
        const mx = slotArr[c] || 0;
        let dots = '';
        for (let i = 0; i < mx; i++) dots += i < left[c] ? '<span class="slot-dot"></span>' : '<span class="slot-dot used"></span>';
        const label = copy('Ячейки ' + (c + 1) + '-го круга', 'Level ' + (c + 1) + ' slots');
        slotsHtml += `<div class="res-line" title="${label} · ${left[c]}/${mx}"><span class="slot-label">${label}: </span><span class="slot-tier">${'I'.repeat(c+1)}</span><span class="slot-dots">${dots}</span></div>`;
      }
    }
    let resExtra = '';
    // «Очки колдовства» — единственный ресурс чародея (со 2-го уровня, «Источник магии»);
    // на 1-м уровне строка 0/0 только путала бы игрока
    if (S.cls === 'sorcerer' && S.sorcPtsMax > 0) {
      const c2on = S.cast2On !== false;
      resExtra = `<div class="res-line">Очки колдовства: <b>${S.sorcPts}/${S.sorcPtsMax}</b> ` +
        `<button class="btn tiny cast2-tog${c2on ? ' on' : ''}" id="cast2-tog" title="Второе заклинание за очко колдовства: после первого заклинания 1-го круга и выше в бою ход не заканчивается — можно сотворить второе за 1 очко. Заговоры (например, Огненный снаряд) — не заклинания: ход они не удерживают. Выключите, если хотите заканчивать ход сразу после первого заклинания.">⚡ ${isNarrow() ? copy('2-е','2nd') : copy('2-е заклинание','Second spell')}: ${c2on ? copy('вкл','on') : copy('выкл','off')}</button></div>`;
    }
    if (S.cls === 'paladin') resExtra = `<div class="res-line skill-count">Возложение рук: <b>${S.lolLeft}</b></div>`;
    if (S.cls === 'bard') resExtra = `<div class="res-line skill-count">Вдохновение: <b>${S.biLeft}/${S.biMax}</b></div>`;
    if (Engine.featUnlocked(S, 'recover')) resExtra += `<div class="res-line skill-count">Медитация: <b>${S.recoverLeft}</b></div>`;
    if (S.feats && S.feats.length) {
      resExtra += `<div class="res-line">Черты: <b>${S.feats.map(id => FEATS[id] ? FEATS[id].name : id).join(', ')}</b></div>`;
    }
    const usesBits = [];
    if (S.cls === 'fighter') {
      if (Engine.featUnlocked(S, 'secondwind')) usesBits.push('2-е дыхание: ' + (S.uses.secondwind ? '✔' : '—'));
      if (Engine.featUnlocked(S, 'actionsurge')) usesBits.push('всплеск: ' + (S.uses.actionsurge ? '✔' : '—'));
      if (Engine.featUnlocked(S, 'flameblade')) usesBits.push('клинок: ' + (S.flameBlade ? '🔥' : (S.uses.flameblade || 0) + '/2'));   // v=20261215ab
    }
    if (S.cls === 'sorcerer' && Engine.featUnlocked(S, 'quicken')) usesBits.push('ускор.: ' + (S.uses.quicken ? '✔' : '—'));
    const chips = statusChips().map(c => `<span class="st-chip ${c[1]}">${c[0]}</span>`).join('');
    const portrait = $('#hero-portrait');
    if (portrait.dataset.key !== heroKey()) {
      portrait.dataset.key = heroKey();
      portrait.style.setProperty('--tone', HeroArt.accent(S.cls));
      portrait.innerHTML = HeroArt.portrait(S.cls, S.gender === 'f');
    }
    portrait.classList.toggle('ha-injured', hpPct <= 30);
    $('#hero-values').innerHTML =
      `<div class="hp-line"><div class="hpbar${hpPct <= 30 ? ' low' : ''}"><i style="width:${hpPct}%"></i></div>` +
      `<span class="hp-txt">${Math.max(0, hpShown)}/${S.maxHp}</span></div>` +
      `<div class="xp-line"><span>Опыт</span><div class="xpbar"><i style="width:${xpPct}%"></i></div>` +
      `<span>${tNext ? S.xp + ' → ' + tNext : S.xp + ' (макс. ур.)'}</span></div>` +
      `<div class="stat-line"><span>КД <b>${Engine.heroAC(S)}</b></span>` +
      `<span>Атака <b>${fmtB(Engine.heroAttackBonus(S))}</b></span>` +
      `<span>Урон <b>${Engine.heroDmgExpr(S).d}${(() => { const m = Engine.heroMod(S, Engine.heroAtkAbility(S)); return m > 0 ? '+' + m : m < 0 ? '−' + Math.abs(m) : ''; })()}</b></span>` +
      (Object.keys(cls.spells).length ? `<span>ЯС <b>${Engine.spellDC(S)}</b></span>` : '') +
      `</div>` +
      `<div class="save-line">${ABILS.map(a => {
        const prof = cls.saves.includes(a);
        const m = Engine.heroSaveBonus(S, a);
        return `<span class="${prof ? 'sv-prof' : ''}">${ABIL_SHORT[a]} ${fmtB(m)}${prof ? '★' : ''}</span>`;
      }).join('')}</div>` +
      (chips ? `<div class="chips">${chips}</div>` : '') +
      (slotsHtml ? `<div class="hero-slots">${slotsHtml}</div>` : '') + resExtra +
      (usesBits.length ? `<div class="res-line skill-count">${usesBits.join(' · ')}</div>` : '');
    const t2 = $('#cast2-tog');
    if (t2) {
      t2.disabled = busy;
      t2.setAttribute('aria-pressed', String(S.cast2On !== false));
      t2.onclick = cast2Toggle;
    }
    // инициатива, контекст, действия, лог
    renderInit();
    renderCtx();
    updateActions();
    renderLog();
  }

  function findItem(uid) { return S.inv.find(i => i.uid === uid) || null; }

  function renderLog(){
    if(!busy){const {name,level,cls,stats,hp,maxHp,kills,xp}=S;patch({log:S.log.slice(-160),sheet:{name,level,cls,stats:{...stats},hp,maxHp,kills,xp}})}
  }

  function renderCtx() {
    const row = $('#ctx-row');
    row.innerHTML = '';
    if (!S || S.phase === 'dead' || finishingCombat) return;
    const mk = (label, fn) => {
      const b = document.createElement('button');
      b.className = 'btn ctx-btn';
      b.textContent = label;
      b.disabled = busy;
      b.onclick = fn;
      row.appendChild(b);
    };
    if (S.roomType === 'chest' && !S.chestOpened) mk('📦 Открыть сундук', doOpenChest);
    if (S.roomType === 'vault' && (S.vaultLeft || 0) > 0) mk('📦 Открыть сундук (осталось ' + S.vaultLeft + ')', doOpenVault);
    if ((S.roomType === 'fountain' || S.roomType === 'sanctuary' || S.roomType === 'vault') && !S.fountainUsed) mk('💧 Выпить воды фонтана', doFountain);
    if (S.roomType === 'merchant' || S.roomType === 'sanctuary') mk('🛒 Торговец', openShop);
    if (S.roomType === 'three_doors' && !S.inv.some(i => i.kind === 'key')) mk('🚪 Войти в открытую дверь', doEnterSection);   // v-o: с ключом дверь уже захлопнута
    if (S.roomType === 'keychest') {
      if (!S.chestOpened) mk('📦 Открыть сундук', doOpenSectionChest);
      mk('🚪 Выйти в зал', doSectionExit);
    }
    // Азартный зал (v=20261215s): рычаг — фиксированная цена 25% золота при входе в зал
    // (v=20261215z); золота не хватает — ставка предметом
    if (S.roomType === 'slot') {
      const price = Engine.slotPrice(S);
    if (price >= 1 && S.gold >= price) mk('🎲 Бросить кубы (' + price + ' зол.)', doSlotSpinGold);
    else if (['weapon', 'armor', 'shield', 'cloak', 'ring'].some(k => S.eq[k])) mk('🎲 Ставка предметом', doSlotItemPick);
    }
    // таверна на этажах 20, 30, … — кнопка на всём этаже, вне боя
    if (S.floor >= 20 && S.floor % 10 === 0 && S.phase !== 'combat' && !(S.section && S.section.active)) mk('🍺 В таверну', doTavern);
  }

  const MOBILE_MQ = window.matchMedia ? window.matchMedia('(max-width: 600px)') : null;
  const TINY_MQ = window.matchMedia ? window.matchMedia('(max-width: 400px)') : null;
  // v=20261216m — телефон в ландшафте (ширина 601+, низкий вьюпорт): короткие подписи
  // нужны и здесь — ряд кнопок в один ряд, длинные «⚔ Атака (Длинный меч +4)» /
  // «⏭ Завершить ход» на 740-844px обрезались бы многоточием
  const LAND_MQ = window.matchMedia ? window.matchMedia('(max-height: 480px) and (orientation: landscape) and (min-width: 601px)') : null;
  function isNarrow() { return !!(MOBILE_MQ && MOBILE_MQ.matches) || !!(LAND_MQ && LAND_MQ.matches); }
  function isTiny() { return !!(TINY_MQ && TINY_MQ.matches); }
  function applyShortActLabels() {
    $('#btn-spells').textContent = isNarrow() ? 'Закл.' : 'Заклинания';
    $('#btn-endturn').textContent = isNarrow() ? '⏭ Ход' : '⏭ Завершить ход';
    // v=20261216e: ≤400px ячейка ~53px и «🏃 Бежать» обрезалось на ~3px — эмодзи
    // убрано; красный цвет и позиция в конце ряда несут смысл кнопки
    $('#btn-flee').textContent = isTiny() ? 'Бежать' : '🏃 Бежать';
  }

  function updateActions() {
    if (!S) return;
    $('#btn-inv').disabled=busy
    $('#btn-menu').disabled=busy
    const combat = showCombatPanel();
    const dead = !finishingCombat && S.phase === 'dead';
    $('#act-combat').classList.toggle('hidden', !combat || dead);
    $('#act-explore').classList.toggle('hidden', combat || dead);
    const heroTurn = combat && Engine.isHeroTurn(S) && !busy && !dead;
    const offerLock = combat && !!S.cast2Offered;
    // боевые кнопки
    const w = findItem(S.eq.weapon);
    $('#btn-attack').textContent = isNarrow() ? 'Атака' : '⚔ Атака' + (w ? ' (' + Engine.itemName(w) + ' ' + fmtB(Engine.heroAttackBonus(S)) + ')' : '');
    $('#btn-attack').disabled = !heroTurn || offerLock;
    const canSmite = S.cls === 'paladin' && Engine.slotsLeft(S).some(x => x > 0);
    $('#btn-smite').classList.toggle('hidden', !canSmite);
    $('#btn-smite').disabled = !heroTurn || offerLock;
    $('#btn-smite').classList.toggle('on', smiteOn);
    $('#btn-abilities').disabled = !heroTurn || offerLock;
    $('#btn-spells').disabled = !heroTurn || !Object.keys(CLASSES[S.cls].spells).length;
    $('#btn-item').disabled = !heroTurn || offerLock;
    // «Завершить ход» видна, только когда чародею предложено второе заклинание за очко
    $('#btn-endturn').classList.toggle('hidden', !(combat && S.cls === 'sorcerer' && !!S.cast2Offered));
    $('#btn-endturn').disabled = !heroTurn;
    $('#btn-flee').disabled = !heroTurn || offerLock || S.room <= 1;   // из первой комнаты отступать некуда
    // исследовательские кнопки
    $$('#act-explore .btn').forEach(b => b.disabled = busy || dead);
    // подсказка
    let hint = '';
    if (!dead) {
      if (combat) {
        if (heroTurn) {
          const tgt = S.enemies.find(e => e.uid === targetUid);
          hint = 'Ваш ход' + (tgt ? ' · цель: ' + tgt.name : '') + (smiteOn ? ' · кара ✦ на выстрел' : '');
          if (offerLock) hint = S.cast2On !== false
            ? copy('⚡ Второе заклинание за 1 очко или завершите ход без траты', '⚡ Cast again for 1 point or end your turn for free')
            : copy('Второе заклинание отключено — завершите ход', 'Second cast disabled — end your turn');
        } else hint = finishingCombat ? copy('Конец боя', 'End of combat') : 'Ход противника…';
      } else if (S.section && S.section.active) {
        hint = 'Тёмный коридор: ' + S.section.idx + '/' + S.section.len +
          (S.roomType === 'keychest' ? ' — сундук с ключом и выход.'
            : S.roomType === 'slot' ? ' — игровой автомат: ' + (Engine.slotPrice(S) >= 1 && S.gold >= Engine.slotPrice(S) ? 'цена ' + Engine.slotPrice(S) + ' зол. (фикс при входе)' : 'ставка предметом (золота не хватает)') + '.'
            : ' — идите глубже.');
      } else if (S.roomType === 'three_doors') {
        hint = S.inv.some(i => i.kind === 'key')
          ? 'Зал трёх дверей: левая дверь захлопнулась — ключ у вас, проходите вперёд через запертую дверь.'
          : 'Зал трёх дверей: правая заперта, левая ведёт в тёмный коридор.';
      } else {
        hint = S.roomType === 'combat' || S.roomType === 'boss' || S.roomType === 'secret' ? 'Комната очищена — дверь впереди открыта.' : 'Здесь спокойно. Отдыхайте и идите дальше.';
      }
    }
    const enemy=S.enemies.find(e=>e.uid===targetUid)
    if(heroTurn&&enemy&&!offerLock)hint+=' · '+copy('Попадание','Hit')+' '+Math.round(odds(S,enemy)*100)+'%'
    $('#act-hint').textContent = hint;
    $('#btn-flee').title=S.room===1?copy('Из первой комнаты нет выхода','Cannot flee the first room'):''
    $('#btn-spells').title=!Object.keys(CLASSES[S.cls].spells).length?copy('Нет заклинаний','No known spells'):''

    patch({ actions: combat ? {
      ready: heroTurn, secondCast: offerLock,
      abilities: abilityOptions(S, smiteOn), spells: spellOptions(S),
      showAbilities, showSpells,
      useAbility(id) { if (id === 'smite') $('#btn-smite').click(); else doAbility(id); },
      cast(id) { doCastSpell(id, false); },
    } : undefined });
    renderQuickBar();
  }

  function cast2Toggle() {
    const nextOn = !(S.cast2On !== false);
    if(busy)return
    issue('toggleCast',nextOn)
    if(!nextOn&&S.cast2Offered)act(()=>issue('endHeroTurn'))
    saveGame();
    refresh();
    toast('Второе заклинание за очко колдовства: ' +
      (S.cast2On ? 'включено — после первого заклинания в бою можно сотворить второе за 1 очко'
        : 'выключено — ход заканчивается сразу после заклинания'));
  }

  // панель быстрых скиллов в бою: фокусы (cantrips) и Медитация — в один клик,
  // без копания в меню «Умения» / «Заклинания». Фокусы бесконечны, поэтому именно
  // они чаще всего нужны вместо атаки оружием.
  function renderQuickBar() {
    const host = $('#act-quick');
    if (!showCombatPanel()) { host.classList.add('hidden'); host.innerHTML = ''; return; }
    const cantrips = (CLASSES[S.cls].spells[0] || []).filter(id => SPELLS[id] && SPELLS[id].lvl === 0);
    const hasRec = Engine.featUnlocked(S, 'recover');
    if (!cantrips.length && !hasRec) { host.classList.add('hidden'); host.innerHTML = ''; return; }
    const heroTurn = Engine.isHeroTurn(S) && !busy;
    // оффер «второго заклинания» висит (v=20261215c): фокусы — не заклинания, Медитация —
    // умение; весь хотбар блокируется, остались кнопка «Заклинания» и «Завершить ход».
    const offerLock = !!S.cast2Offered;
    const QI = { firebolt: '🔥', viciousmockery: '💢', recover: '🧘' };
    let h = '<span class="q-label">Скиллы</span>';
    cantrips.forEach(id => {
      const sp = SPELLS[id];
      h += `<button class="btn quick" data-qcast="${id}" ${heroTurn && !offerLock ? '' : 'disabled'}>${QI[id] || '✦'} ${sp.name}</button>`;
    });
    if (hasRec) {
      const off = S.recoverLeft <= 0;
      h += `<button class="btn quick" data-qrec="1" ${heroTurn && !off && !offerLock ? '' : 'disabled'}>🧘 Медитация${off ? ' · истрат.' : ' · ' + S.recoverLeft}</button>`;
    }
    if (S.cls === 'sorcerer' && S.sorcPtsMax > 0) {
      const c2on = S.cast2On !== false;
      h += `<button class="btn quick cast2-tog${c2on ? ' on' : ''}" id="cast2-quick" title="Второе заклинание за очко колдовства: после первого заклинания 1-го круга и выше в бою ход не заканчивается — можно сотворить второе за 1 очко. Заговоры (например, Огненный снаряд) — не заклинания: ход они не удерживают. Выключите, если хотите заканчивать ход сразу после первого заклинания.">⚡ ${isNarrow() ? copy('2-е','2nd') : copy('2-е заклинание','Second spell')}: ${c2on ? copy('вкл','on') : copy('выкл','off')}</button>`;
    }
    host.innerHTML = h;
    host.classList.remove('hidden');
    $$('#act-quick [data-qcast]').forEach(b => { b.onclick = () => doCastSpell(b.dataset.qcast, false); });
    const rb = $('#act-quick [data-qrec]');
    if (rb) rb.onclick = () => doAbility('recover');
    const q2 = $('#act-quick #cast2-quick');
    if (q2) {
      q2.disabled = busy;
      q2.setAttribute('aria-pressed',String(S.cast2On !== false));
      q2.setAttribute('aria-label',copy('Второе заклинание','Second spell'));
      q2.onclick = cast2Toggle;
    }
  }

  // ═══ АНИМАЦИИ ЮНИТОВ ═══
  function unitEl(uid) {
    if (uid === 'hero') return $('#sc-hero .dd-sp');
    return document.querySelector(`#sc-enemies .enemy-unit[data-uid="${uid}"] .dd-sp`);
  }
  function unitCenter(uid) {
    const sc = $('#scene');
    const s = sc.getBoundingClientRect();
    const el = unitEl(uid);
    if (el) {
      const r = el.getBoundingClientRect();
      lastPos[uid] = { x: r.left + r.width / 2 - s.left, y: r.top - s.top };
      return lastPos[uid];
    }
    if (lastPos[uid]) return lastPos[uid];
    return { x: s.width / 2, y: s.height / 2 };
  }
  // центр юнита (не верхушка, как unitCenter) — якорь снарядов и взрывов (fx.js)
  function unitMid(uid) {
    const sc = $('#scene').getBoundingClientRect();
    const el = unitEl(uid);
    if (el) {
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2 - sc.left, y: r.top + r.height / 2 - sc.top };
    }
    const p = unitCenter(uid);
    return p ? { x: p.x, y: p.y + 26 } : { x: sc.width / 2, y: sc.height / 2 };
  }
  // v=20261216f: режиссёр боя (порт 2.0): лоток d20, дуги клинков, формы смерти.
  // Темп = кнопка «Темп»: 0 («мгновенно») — director молчит (tempo())
  const Dir = createCombatDirector({ scene: $('#scene'), unit: unitEl, point: unitMid, tempo: () => speed });
  // Instant mode can resolve many turns in one frame. Keep one readable
  // result per target and retain every event in the journal.
  const instantLabels = new Map()
  function floatAt(uid, text, cls) {
    const p = unitCenter(uid);
    const d = document.createElement('div');
    d.className = 'float ' + (cls || '');
    d.textContent = text;
    d.style.left = p.x + 'px';
    d.style.top = (p.y - 8) + 'px';
    // v=20261216a: время жизни цифры — под темп (floatUp имел фикс. 1.05 с: на быстром
    // темпе цифры висели в воздухе и накладывались на цифры следующей атаки)
    const life = speed ? Math.round(1150 / speed) : 1150;
    d.style.animationDuration = life + 'ms';
    if (!speed) {
      const prior = instantLabels.get(uid)
      if (prior) {
        clearTimeout(prior.timer)
        prior.node.remove()
      }
      const timer = setTimeout(() => {
        d.remove()
        instantLabels.delete(uid)
      }, life)
      instantLabels.set(uid, { node: d, timer })
    } else setTimeout(() => d.remove(), life + 100)
    $('#sc-fx').appendChild(d);
  }
  function badgeAt(uid, html) {
    const p = unitCenter(uid);
    const d = document.createElement('div');
    d.className = 'roll-badge';
    d.innerHTML = html;
    d.style.left = p.x + 'px';
    d.style.top = (p.y - 4) + 'px';
    $('#sc-fx').appendChild(d);
    return d;
  }
  function animClass(uid, cls, ms) {
    const el = unitEl(uid);
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;   // перезапуск анимации
    const dur = speed ? Math.round(ms / speed) : ms;
    el.dataset.animDur = String(dur);
    el.style.animationDuration = dur + 'ms';
    el.classList.add(cls);
    setTimeout(() => {
      el.classList.remove(cls);
      // длительность не стираем, если элемент уже занял другая анимация (dying/fleeing)
      // или её выставил другой вызов
      if (!el.classList.contains('dying') && !el.classList.contains('fleeing') &&
          el.dataset.animDur === String(dur)) el.style.animationDuration = '';
    }, dur + 30);
  }
  function moveToward(uid,target){
    return stage.approach(unitEl(uid),unitEl(target),uid==='hero',speed)
  }
  function moveBack(){return stage.back(speed)}

  // герой входит в новую комнату (сброс после побега/смертельной анимации)
  function resetHero() {
    const el = $('#sc-hero .dd-sp');
    if (!el) return;
    el.classList.remove('fleeing', 'dying', 'hit', 'lunge-r', 'lunge-l', 'pulse', 'ha-closing');
    el.style.transition = '';
    el.style.transform = '';
    el.style.animationDuration = '';
    el.classList.remove('hero-in');
    void el.offsetWidth;
    el.style.animationDuration = (speed ? 0.55 / speed : 0.55) + 's';   // v=20261216a: вход под темп
    el.classList.add('hero-in');
  }
  function banner(html, cls, ms) {
    const host = $('#sc-banner-host');
    const d = document.createElement('div');
    d.className = 'sc-banner ' + (cls || '');
    d.innerHTML = html;
    // bannerIn имеет фиксированную длительность в CSS (2.4 с; .small — 1.3 с): анимация
    // следует за темпом, а удаление — после завершения затухания (v=aw аудит: на быстром
    // темпе баннер исчезал, будучи ещё полностью видимым)
    const base = cls === 'small' ? 1.3 : 2.4;
    d.style.animationDuration = (speed ? base / speed : base) + 's';
    host.appendChild(d);
    setTimeout(() => d.remove(), speed ? Math.max(ms || 2450, base * 1000 + 60) / speed : 350);
  }

  // ═══ ПЛЕЕР СОБЫТИЙ ═══
  async function playAll(evs) {
    if (!evs || !evs.length) { refresh(); return; }
    finishingCombat = S?.phase !== 'combat' && !!useSession.getState().actions &&
      evs.some(ev => ['victory', 'boss9slain', 'dead', 'fled'].includes(ev.t));
    busy = true;
    updateActions();
    try{
       await playback.play(evs,async ev=>{
          speed=playback.instant?0:tempo()
          await playOne(ev)
          refresh()
       })
    }finally{
       speed=tempo()
       busy=false
       finishingCombat=false
    }
    visHeroHp = null;   // v=20261215r: промежуточный hp героя больше не держим — финальный refresh
    // полный refresh, не только updateActions: контекстные кнопки (Торговец/сундук/
    // вода) создаются в renderCtx() с disabled=busy и оживают только при новом
    // renderCtx — иначе после проигрывания входа в комнату они остаются серыми
    refresh();
    // модалку левелапа открываем только если она ещё закрыта (E2E 2026-12-13): pump()
    // проигрывает ходы врагов тем же playAll, и его вызовы перезаменяли бы уже открытую
    // модалку следующим событием очереди — игрок видел бы не первую награду, а последнюю
    if (lvlQueue.length && $('#modal-level').classList.contains('hidden')) showLevelModal();
  }

  async function playOne(ev) {
    // эффекты заклинаний (fx.js) масштабируются темпом; 0 — «мгновенно», без эффектов
    Fx.speed = speed;
    // процедурный звук (sound.js): диспетчер для всех событий, кроме атак —
    // их озвучивает анимация (взмах в начале + исход броска); при темпе «мгновенно» тишина
    if (speed !== 0 && ev.t !== 'atk' && ev.t !== 'eatk') Sound.forEvent(ev);
    // музыка (music.js): сцену ведём всегда (и при темпе «мгновенно»), а интенсивность
    // боя и фанфары — только при слышимом темпе
    Music.event(ev, speed !== 0);
    switch (ev.t) {
      case 'spring': {
        const source = $('#sc-prop .prop-sp:has(.spring)');
        if (source) await playRest($('#scene'), { kind: 'spring', source }, speed);
        break;
      }
      case 'camp': {
        const host = $('#scr-tavern:not(.hidden)') || $('#scene');
        const hero = Sprites.svg(heroSpriteKey(), 'camp-model', heroGear());
        await playRest(host, { kind: 'camp', hero, skipLabel: copy('Пропустить', 'Skip') }, speed);
        break;
      }
      case 'treasure':
        await revealChest(ev.anchor, ev.item, ev.title, speed);
        break;
      case 'room': {
        const tname = ROOM_RU[ev.type] || '';
        banner((ev.cursed ? '☠ КОМНАТА ПОРАЖЕНА КРОВАВЫМ ПРОКЛЯТИЕМ' : (ev.type === 'boss' ? '⚠ СТРАЖ ЭТАЖА ⚠' : ev.name)) +
          `<small>Этаж ${Engine.floorOf(ev.room)} · комната ${Engine.roomInFloor(ev.room)} · ${tname}</small>`,
          (ev.type === 'boss' || ev.cursed) ? 'boss' : '');
        applySceneTheme();
        if (ev.type === 'three_doors') tdExitOpen = false;   // новый зал — центральная дверь снова закрыта
        refreshHeroSprite();                                 // модель с золотым плащом с 16-го этажа
        resetHero();
        renderProp();
        renderEnemies();
        renderInit();
        await sleep(700);
        break;
      }
      case 'bossTaunt': {
        if (speed !== 0) {
          const en = S.enemies.find(x => x.uid === ev.uid);
          const eb = en && ENEMIES[en.id];
          if (eb && eb.etype === 'dragon') Sound.roar();
        }
        const p = unitCenter(ev.uid);
        const scW = $('#scene').getBoundingClientRect().width;
        const d = document.createElement('div');
        d.className = 'boss-taunt';
        d.textContent = ev.text;
        d.style.left = Math.max(126, Math.min(scW - 126, p.x)) + 'px';
        d.style.top = Math.max(80, p.y - 78) + 'px';
        $('#sc-fx').appendChild(d);
        await sleep(2500);
        d.remove();
        break;
      }
      case 'merchantTalk': {
        // Реплика торговца: то же комикс-облачко, что и у босса, но над лавкой
        const wrap = document.querySelector('#sc-prop .prop-wrap');
        const sr = $('#scene').getBoundingClientRect();
        let x = sr.width / 2, y = 150;
        if (wrap) {
          const r = wrap.getBoundingClientRect();
          x = r.left + r.width / 2 - sr.left;
          y = r.top - sr.top;
        }
        const d = document.createElement('div');
        d.className = 'boss-taunt';
        d.textContent = ev.text;
        d.style.left = Math.max(126, Math.min(sr.width - 126, x)) + 'px';
        d.style.top = Math.max(80, y - 78) + 'px';
        $('#sc-fx').appendChild(d);
        await sleep(2500);
        d.remove();
        break;
      }
      case 'held': {
        // v=20261216j — вещь придержана торговцем: короткое подтверждение
        banner('🔒 Торговец придержит вашу вещь до следующей встречи.', 'small', 1400);
        break;
      }
      case 'combatStart':
        renderEnemies();
        renderInit();
        await sleep(420);
        break;
      case 'turn':
        renderInit();
        updateActions();
        await sleep(190);
        break;
      case 'round':
        banner('Раунд ' + ev.n, 'small', 1400);
        await sleep(300);
        break;
      case 'atk': {
        const spell = !!ev.spell;
        let st = null;
        if (speed !== 0) Sound.swing();
        // v=20261216f: лоток d20 сверху сцены + замах руки/болт дальнего боя (порт 2.0)
        Dir.dice({ dice:ev.dice, roll: ev.roll, res: ev.res }); if (speed !== 0) Sound.dice(speed);
        Dir.prepare({ t: 'atk', target: ev.target, ranged: ev.ranged, spell }, S.cls);
        if (spell && speed !== 0) {
          st = Fx.styleFor(ev.sid);
          const hm = unitMid('hero');
          animClass('hero', 'fx-castglow', 480);        // герой вспыхивает при касте
          await Fx.chargeGlow(hm.x, hm.y, st);          // искры сходятся в ладони
        }
        const moved = (!spell && !ev.ranged) ? await moveToward('hero', ev.target) : false;
        if (!spell && !ev.ranged && speed) {
          const hero = unitEl('hero');
          const drop = (unitMid(ev.target).y - unitMid('hero').y) / Math.max(1, hero.clientHeight);
          HeroMotion.attack(hero, S.cls, speed, { aim: Math.max(-.4, Math.min(1, drop * 3)) });
        }

        const b = badgeAt('hero',
          `<div class="rb-main">d20: ${ev.roll}</div>` +
          `<div class="rb-sub">${ev.spell || ev.weapon || 'Атака'} · ${fmtB(ev.bonus)}` +
          (ev.parts && ev.parts.length ? ' (' + ev.parts.join(', ') + ')' : '') + '</div>');
        // снаряд летит, пока показывается d20; при промахе рассеивается, при попадании — взрыв
        let flight = null;
        if (spell && speed !== 0) flight = Fx.fly(unitMid('hero'), unitMid(ev.target), st, {});
        await sleep(430);
        if (flight) await flight;
        const rc = ev.res === 'crit' ? 'crit' : ev.res === 'hit' ? 'ok' : 'bad';
        const rt = ev.res === 'crit' ? 'КРИТ!' : ev.res === 'hit' ? 'попадание' : 'мимо';
        b.insertAdjacentHTML('beforeend', `<div class="rb-res ${rc}">= ${ev.total} vs КД ${ev.ac} — ${rt}</div>`);
        // v=20261216f: исход — дуга клинка/свечение/искры; промах — откат или scatter о щит;
        // крит — золотая вспышка на цели
        Dir.strike({ t: 'atk', target: ev.target, res: ev.res, spell: !!ev.spell, ranged: !!ev.ranged },
          S.cls, !!(S.eq && S.eq.shield));
        if (speed !== 0) Sound.result(ev, true);
        if (spell && speed !== 0) {
          const tp = unitMid(ev.target);
          if (ev.res === 'miss') await Fx.burst(tp.x, tp.y, st, { kind: 'fizzle' });
          else await Fx.burst(tp.x, tp.y, st, { size: ev.res === 'crit' ? 1.3 : 1 });
        } else if (ev.res === 'miss') floatAt(ev.target, 'мимо', 'miss');
        await sleep(115);
        b.remove();
        if (moved) await moveBack('hero');
        break;
      }
      case 'eatk': {
        const en = S.enemies.find(x => x.uid === ev.uid);
        const eb = en && ENEMIES[en.id];
        const attackIndex = eb?.attacks.findIndex(a=>a.name===ev.attack) ?? 0;
        const cue = { ...ev, attackIndex };
        if (speed !== 0) {
          Sound.enemyVoice((eb && (eb.etype || ETYPES[en.id])) || 'beast', en ? en.id : null, eb ? eb.size : null);
          Sound.swing();
        }
        Dir.dice({ dice:ev.dice, roll: ev.roll, res: ev.res, foe: 1 }); if (speed !== 0) Sound.dice(speed);

        const moved = !ev.ranged && eb?.sprite !== 'sirena' ? await moveToward(ev.uid, 'hero') : false;

        Dir.prepare(cue, S.cls);
        const b = badgeAt(ev.uid,
          `<div class="rb-main">${ev.name}: d20 ${ev.roll}</div>` +
          `<div class="rb-sub">${ev.attack} · ${fmtB(ev.bonus)}` + (ev.cw ? ` · колкое слово −${ev.cw}` : '') + '</div>');
        await sleep(enemyContact);
        const rt = ev.res === 'crit' ? 'КРИТ!' : ev.res === 'hit' ? 'попадание' : 'мимо';
        const rc = ev.res === 'crit' ? 'crit' : ev.res === 'hit' ? 'ok' : 'bad';
        b.insertAdjacentHTML('beforeend', `<div class="rb-res ${rc}">= ${ev.total} vs КД ${ev.ac} — ${rt}</div>`);
        // v=20261216f: исход по герою; промах при щите — рассеивание «блок» (порт 2.0)
        Dir.strike(cue, S.cls, !!(S.eq && S.eq.shield));
        if (speed !== 0) Sound.result(ev, false);
        if (ev.res === 'miss') floatAt('hero', S.eq.shield ? 'блок' : 'мимо', 'miss');
        await sleep(115);
        b.remove();
        if (moved) await moveBack(ev.uid);
        break;
      }
      case 'dmg': {
        if (ev.note === 'иммунитет') {
          floatAt(ev.target, 'иммунитет', 'note');
          await sleep(420);
          break;
        }
        // v=20261216f: свечение стихии + вспышка + отдача (порт 2.0); при темпе
        // WAAPI перекрывает наш hitShake — остаётся один «чистый» удар без двойника
        Dir.damage(ev);

        floatAt(ev.target, (ev.saved ? '½ ' : '') + '−' + ev.amt, ev.crit ? 'crit' : 'd-' + dmgCls(ev.dtype));

        // v=20261215r: бары — из hp события (промежуточное значение); для героя —
        // visHeroHp (refresh() рисует панель героя из него, пока проигрывание идёт)
        if (ev.target !== 'hero') updateEnemyBars(ev);
        else if (ev.hp != null) visHeroHp = ev.hp;
        await sleep(360);
        break;
      }
      case 'heal': {
        // лечение — золотые искры всплывают вокруг цели (кроме регенерации тролля)
        if (speed !== 0 && ev.note !== 'регенерация') {
          const p = unitMid(ev.target || 'hero');
          Fx.healSparkles(p.x, p.y);
        }
        floatAt(ev.target || 'hero', '+' + ev.amt + (ev.note ? ' ' + ev.note : ''), 'heal');
        if (ev.hp != null) {
          if ((ev.target || 'hero') === 'hero') visHeroHp = ev.hp;
          else updateEnemyBars(ev);
        }
        await sleep(340);
        break;
      }
      case 'revive':
        // ☥ Талисман бессмертия сгорел — герой восстал (баннер + золотая пульсация)
        banner('☥ ТАЛИСМАН БЕССМЕРТИЯ<br><small>' + (ev.room <= 1 ? 'герой восстаёт прямо посреди боя' : 'герой восстаёт в предыдущем зале') + '</small>', 'boss', 2600);
        animClass('hero', 'pulse', 1200);
        await sleep(1000);
        break;
      case 'santa': {
        // 🎅 дружественный Дед Мороз на привале — дарит предмет под класс (лучше текущего на +1)
        const nm = Engine.itemName ? Engine.itemName(ev.item) : 'подарок';
        banner('🎅 ДЕД МОРОЗ<br><small>дарит: ' + nm + '</small>', 'boss', 2800);
        animClass('hero', 'pulse', 900);
        await sleep(700);
        break;
      }
      case 'save': {
        if (speed !== 0) { Dir.dice({ dice:ev.dice, roll: ev.roll, res: ev.ok ? 'hit' : 'miss', save: 1 }); Sound.dice(speed); }
        const b = badgeAt('hero',
          `<div class="rb-main">Спасбросок ${ABIL_SHORT[ev.ab]}</div>` +
          `<div class="rb-sub">d20 ${ev.roll} ${fmtB(ev.bonus)} = ${ev.total} vs СЛ ${ev.dc}${ev.label ? ' · ' + ev.label : ''}</div>` +
          `<div class="rb-res ${ev.ok ? 'ok' : 'bad'}">${ev.ok ? 'успех' : 'провал'}</div>`);
        await sleep(640);
        b.remove();
        break;
      }
      case 'esave': {
        // v=20261216o — спасбросок ВРАГА: тот же красный лоток (foe: 1)
        if (speed !== 0) { Dir.dice({ dice:ev.dice, roll: ev.roll, res: ev.ok ? 'hit' : 'miss', save: 1, foe: 1 }); Sound.dice(speed); }
        const b = badgeAt(ev.uid,
          `<div class="rb-main">${ABIL_SHORT[ev.ab]} ${ev.total} vs СЛ ${ev.dc}</div>` +
          `<div class="rb-res ${ev.ok ? 'bad' : 'ok'}">${ev.ok ? 'сопротивился' : 'не справился'}</div>`);
        await sleep(540);
        // v=20261216a: «Стойкость нежити» — бар возвращается на 1 хит (смертельный 'dmg'-событие
        // приносило hp<=0, и бар зависал на 0% до следующего попадания по зомби)
        if (ev.fort && ev.ok) updateEnemyBars({ target: ev.uid, hp: 1 });
        b.remove();
        break;
      }
      case 'spellDmg': {
        // v=20261216f: свечение стихии + вспышка по цели (порт 2.0) — поверх детонации fx.js
        Dir.damage({ target: ev.uid, amt: ev.amt, dtype: ev.dtype });
        // заклинания на спасбросок: детонация по цели. По всем врагам —
        // Огненный шар (снаряд + вспышка + тряска), Дребезги (ударная волна от
        // героя), Огненные ладони (огонь на каждом); одиночные — рябь/волна шёпота
        if (speed !== 0 && ev.sid) {
          const st = Fx.styleFor(ev.sid, ev.dtype);
          if (!ev.from && ev.first !== false) HeroMotion.attack(unitEl('hero'), S.cls, speed, {spell:true});
          const p = unitMid(ev.uid);
          const aoe = !!(st.aoe || (SPELLS[ev.sid] && SPELLS[ev.sid].target === 'allEnemies'));
          if (aoe && ev.first !== false) {
            const hm = unitMid('hero');
            if (st.fly) await Fx.fly(hm, p, st, { big: true });
            if (st.shock) await Fx.shockRing(hm, st);
            await Fx.burst(p.x, p.y, st, { size: (st.size || 1) * 1.15 });
            if (st.flash) Fx.flash(st);
            if (st.impactRing) void Fx.shockRing(p, st);
            await sleep(180);
          } else if (aoe) {
            await Fx.burst(p.x, p.y, st, { size: (st.size || 1) * 0.85 });
          } else if (!st.fly) {
            await Fx.burst(p.x, p.y, st, {});            // Злая насмешка — рябь прямо на враге
          } else {
            // Диссонантный шёпот — волна летит в цель; заклинание Бездны (v-k) — снаряд от кастера
            await Fx.fly(ev.from ? unitMid(ev.from) : unitMid('hero'), p, st, {});
            await Fx.burst(p.x, p.y, st, {});
          }
        }
        await sleep(430);
        break;
      }
      case 'fxnote':
        if (speed && typeof ev.target === 'number') {
          const enemy = S.enemies.find(e=>e.uid===ev.target)
          const ability = enemy && ENEMIES[enemy.id].special?.find(s=>s.name && s.name===ev.text)
          if (ability || enemy?.caster) Dir.special(ev.target, ability?.type || 'abyss', ability?.t)
        }
        if (speed !== 0 && ev.sid === 'shield') {         // Щит — барьер вокруг героя
          const p = unitMid('hero');
          await Fx.barrier(p.x, p.y, Fx.styleFor('shield'));
        }
        if (speed !== 0 && ev.sid === 'mirrorimage') {    // Отражения — кольца-мерцания + двойники
          const p = unitMid('hero');
          animClass('hero', 'fx-veil', 920);
          await Fx.veil(p.x, p.y, Fx.styleFor('mirrorimage'));
        }
        floatAt(ev.target || 'hero', ev.text, 'note');
        await sleep(360);
        break;
      case 'status':
        floatAt(ev.target || 'hero', ev.name + '!', 'note');
        await sleep(330);
        break;
      case 'react':
        floatAt('hero', '✦ ' + ev.name + (ev.amt ? ' ' + ev.amt : ''), 'note');
        animClass('hero', 'pulse', 620);
        await sleep(400);
        break;
      case 'smite': {
        // v=20261216a: цель — из события (движок пишет target); прежняя цепочка
        // S.target → targetUid → 'hero' могла уронить всплеск и цифру не на ту цель
        const t = ev.target || S.target || targetUid || 'hero';
        if (speed !== 0) {   // божественная кара — столб излучения и искры
          const p = unitMid(t);
          Fx.burst(p.x, p.y, Fx.styleFor('smite'), {});
        }
        // v=20261216a: цифру не дублируем — урон показывает соседнее 'dmg'-событие (−N);
        // «✦ Кара +N» с плюсом читалась как лечение (урок v=20261214f про двойные цифры)
        floatAt(t, '✦ Кара' + (ev.slot ? ' · ячейка ' + ev.slot : ''), 'd-radiant');
        animClass(t, 'pulse', 620);
        await sleep(540);
        break;
      }
      case 'die': {
        // v=20261216f: форма смерти по облику (порт 2.0): дракон/великан падает, нежить
        // всплывает и тает, тень рассыпается, элементаль гаснет; босс — взрыв искр
        const en = S.enemies.find(x => x.uid === ev.uid);
        const eb = en && ENEMIES[en.id];
        Dir.death({ uid: ev.uid, shadow: !!(en && en.shadow), boss: !!(en && en.boss), id: en ? en.id : null },
          (eb && eb.etype) || (en && ETYPES[en.id]) || 'beast');
        const u = document.querySelector(`#sc-enemies .enemy-unit[data-uid="${ev.uid}"]`);
        if (u) {
          unitCenter(ev.uid);
          // deathFade идёт под темп (v=aw аудит): иначе на быстром темпе плита удалялась
          // во время затухания — враг визуально «исчезал» на полупрозрачности
          const sp = u.querySelector('.dd-sp');
          if (sp) {
            sp.style.animationDuration = (speed ? 0.75 / speed : 0.75) + 's';
            sp.classList.add('dying');
          }
          const card = u.querySelector('.e-card');
          card.style.transition = 'opacity ' + (speed ? 0.5 / speed : 0.5) + 's';
          card.style.opacity = '0';
        }
        // v=20261216a: 790 вместо 640 — deathFade (0.75 с) успевает доиграть до
        // удаления плиты на обычном темпе (640 обрезало затухание)
        await sleep(790);
        if (u) u.remove();
        // v=20261216ad: .crowded обновляем на месте (без ожидания пересборки сцены):
        // после смерти четвёртого врага остаток сразу получает рядовой расклад;
        // класс снимаем ДО замера — в .crowded бокс равен контенту и перелив не виден
        const hE = $('#sc-enemies');
        hE.classList.remove('crowded');
        const rowFitsE = hE.scrollWidth <= hE.clientWidth + 2;
        hE.classList.toggle('crowded', S.enemies.filter(e => e.alive).length >= 4 || !rowFitsE);
        if (targetUid == null || !S.enemies.some(e => e.uid === targetUid && e.alive)) {
          const first = S.enemies.find(e => e.alive);
          targetUid = first ? first.uid : null;
          renderTargeting();
        }
        break;
      }
      case 'xp':
        floatAt('hero', '+' + ev.amt + ' опыта', 'xp');
        await sleep(260);
        break;
      case 'gold':
        floatAt('hero', '+' + ev.amt + ' зол.' + (ev.note ? ' (' + ev.note + ')' : ''), 'goldf');
        await sleep(240);
        break;
      case 'loot':
        lootPopup(ev);
        await sleep(560);
        break;
      case 'levelup':
        lvlQueue.push(ev);
        banner('⭑ НОВЫЙ УРОВЕНЬ ⭑', '', 1500);
        await sleep(300);
        break;
      case 'victory':
        banner('Комната очищена', '');
        renderEnemies();
        renderProp();
        renderInit();
        await sleep(720);
        break;
      case 'boss9slain':
        banner('Могучий враг повержен,<br>но охота продолжается', '', 3200);
        renderEnemies();
        renderProp();
        renderInit();
        await sleep(2800);
        break;
      case 'dead':
        await deathSeq();
        break;
      case 'fled': {
        banner('Отступление', 'small', 1400);
        // герой отбегает влево за край сцены, затем появляется в предыдущем зале
        const el = $('#sc-hero .dd-sp');
        if (el && speed !== 0) {
          el.style.animationDuration = (1.05 / speed) + 's';
          el.classList.remove('fleeing');
          void el.offsetWidth;
          el.classList.add('fleeing');
        }
        await sleep(1150);
        resetHero();
        applySceneTheme();
        renderProp();
        renderEnemies();
        renderInit();
        break;
      }
      case 'fleeRoll': {
        const b = badgeAt('hero',
          `<div class="rb-main">Побег: d20 ${ev.roll} ${fmtB(ev.bonus)} = ${ev.total}</div>` +
          `<div class="rb-res ${ev.ok ? 'ok' : 'bad'}">${ev.ok ? 'удалось!' : 'провал — ход потерян (СЛ ' + ev.dc + ')'}</div>`);
        await sleep(640);
        b.remove();
        break;
      }
      case 'err':
        toast(ev.msg);
        await sleep(240);
        break;
      case 'skip':
        floatAt('hero', (ev.name || '') + ': ход пропущен', 'note');
        await sleep(430);
        break;
      case 'enemyAct':
        animClass(ev.uid, 'pulse', 620);
        await sleep(210);
        break;
      case 'slot':
        await sleep(130);
        break;
      case 'overchannel':
        if (speed !== 0) {   // Перегрузка: силовая аура восходит вокруг героя
          const p = unitMid('hero');
          Fx.aura(p.x, p.y, Fx.styleFor('overchannel'));
        }
        floatAt('hero', 'Перегрузка +' + ev.amt + ' (−' + ev.pts + ' очк.)', 'd-psychic');
        await sleep(420);
        break;
      case 'extraTurn':
        banner('Дополнительное действие!', 'small', 1400);
        updateActions();
        await sleep(420);
        break;
      case 'castOffer':
        banner('⚡ Второе заклинание<br>за очко колдовства — или завершите ход', 'small', 1900);
        updateActions();
        await sleep(480);
        break;
      case 'cast2':
        floatAt('hero', '⚡ Второе заклинание (−1 очко)', 'd-psychic');
        await sleep(300);
        break;
      case 'bought':
        toast('Куплено: ' + Engine.itemName(ev.item));
        await sleep(200);
        break;
      case 'sold':
        toast('Продано: ' + Engine.itemName(ev.item) + ' за ' + ev.price + ' зол.');
        await sleep(200);
        break;
      case 'back':
        // v=20261216k — выкуп проданного: то же подтверждение, что и у покупки
        toast('Выкуплено: ' + Engine.itemName(ev.item) + ' за ' + ev.price + ' зол.');
        await sleep(200);
        break;
      case 'equip':
        await sleep(160);
        break;
      case 'longrest':
        floatAt('hero', '✦ полное восстановление ✦', 'heal');
        if (speed) animClass('hero', 'pulse', 900);
        await sleep(880);
        break;
      // ── таверна / три двери / секция / победа (v=20261213a) ──
      case 'tavernInvite':
        banner('🍺 На этом этаже есть таверна', 'small', 1900);
        await sleep(500);
        break;
      case 'tavern':
        // отдых в таверне каждые 10 этажей: экран таверны покажет doTavern после плеера
        await sleep(240);
        break;
      case 'sectionEnter':
        banner('🚪 Тёмный коридор', 'small', 1500);
        await sleep(450);
        break;
      case 'sectionRoom': {
        const tname = ev.type === 'keychest' ? 'Тайник в конце коридора'
          : ev.type === 'miniboss' ? '⚔ ЗАЛ ХРАНИТЕЛЯ ⚔'
            : ev.type === 'slot' ? '🎰 АЗАРТНЫЙ ЗАЛ 🎰' : 'Тёмный коридор';   // v=20261215s
        banner(tname + `<small>${THREE_DOORS.section} ${ev.idx}/${ev.len}</small>`,
          ev.type === 'miniboss' ? 'boss' : ev.type === 'slot' ? '' : 'small');
        resetHero();
        renderProp();
        renderEnemies();
        renderInit();
        await sleep(650);
        break;
      }
      case 'reels': {
        // Азартный зал (v=20261215s): барабаны автомата крутятся и останавливаются на
        // символах исхода, затем баннер результата и всплывающая ставка
        await playReels(ev);
        break;
      }
      case 'sectionExit':
        tdExitOpen = true;   // центральная дверь зала становится открытой (визуал, не сейв)
        banner('Выход в зал трёх дверей', 'small', 1500);
        renderProp();
        await sleep(500);
        break;
      case 'doorLocked':
        banner('🔒 Дверь заперта', 'small', 1400);
        floatAt('hero', THREE_DOORS.locked, 'note');
        await sleep(700);
        break;
      case 'doorPass':
        banner('🔓 Запертая дверь отперта', 'small', 1600);
        animClass('hero', 'pulse', 900);
        await sleep(600);
        break;
      case 'victoryModal':
        renderVictory();
        openModal('modal-victory');
        await sleep(400);
        break;
      case 'toCity':
        saveGame();
        showTavern('congrats');
        await sleep(400);
        break;
      case 'jump':
        banner('Этаж ' + ev.floor, 'small', 1500);
        await sleep(400);
        break;
      case 'featOverflow':
        banner('Все черты взяты — +2 к характеристике', 'small', 1800);
        await sleep(500);
        break;
      default:
        break;
    }
  }

  // цепочка ходов врагов после действия героя
  async function pump() {
    try {
    let guard = 0;
    while (S && S.phase === 'combat' && !Engine.isHeroTurn(S) && guard++ < 400) {
      const evs = issue('enemyTurn');
      if (!evs || !evs.length) break;
      await playAll(evs);
      if (S.phase !== 'combat') break;
    }
    } finally { playback.finishTurn() }
  }

  async function act(fn, after) {
    if (busy || !S || S.phase === 'dead') return;
    playback.finishTurn();
    closePopup();
    const evs = fn();
    await playAll(evs);
    await pump();
    if (after) after();
    saveGame();
    refresh();
  }

  // ═══ СМЕРТЬ ═══
  async function deathSeq() {
    void vault.save(S,'death')
    banner('ВЫ ПАЛИ', 'boss', 2600);
    const h = $('#sc-hero .dd-sp');
    if (h) {
      h.style.animationDuration = (speed ? 0.75 / speed : 0.75) + 's';   // deathFade под темп (v=aw)
      h.classList.add('dying');
    }
    await sleep(1300);
    fillDeath();
    showScreen('scr-death');
  }
  function fillDeath() {
    const cls = CLASSES[S.cls];
    $('#death-who').textContent = S.name + ' · ' + cls.name + ' · ' + S.level + ' уровень';
    $('#death-epitaph').textContent = EPITAPHS[(S.room * 7 + S.kills * 3 + S.level) % EPITAPHS.length];
    $('#death-stats').innerHTML =
      `<div class="ds"><b>${S.room}</b><span>комнат пройдено</span></div>` +
      `<div class="ds"><b>${S.floor}</b><span>этаж в последний путь</span></div>` +
      `<div class="ds"><b>${S.kills}</b><span>тварей упокоено</span></div>` +
      `<div class="ds"><b>${S.goldEarned}</b><span>золота добыто</span></div>` +
      `<div class="ds"><b>${S.dmgDealt}</b><span>урона нанесено</span></div>` +
      `<div class="ds"><b>${S.level}</b><span>достигнутый уровень</span></div>`;
  }

  // ═══ ДЕЙСТВИЯ В БОЮ ═══
  function doAttack() {
    act(() => {
      const evs = issue('playerAttack', { target: targetUid, smite: smiteOn });
      smiteOn = false;
      return evs;
    });
  }
  function doAbility(id) {
    act(() => issue('useAbility', id));
    if (id === 'quicken') toast('Ускоренное заклинание: сотворите заклинание 1-го круга бонусным действием');
  }
  function doPotion(uid) {
    act(() => issue('usePotion', uid));
  }
  function doScroll(uid) {
    act(() => issue('useScroll', uid));
  }
  function doFlee() {
    act(() => issue('flee'));
  }
  function doEndTurn() {
    act(() => issue('endHeroTurn'));
  }
  // само-бафы без событий в движке (Благословение, Щит веры, Благодать, Невидимость):
  // аура вспыхивает при успешном касте — «и другим заклинаниям» не должно остаться без визуала
  const BUFF_AURA = { bless: 1, shieldoffaith: 1, divinefavor: 1, invisibility: 1 };
  function doCastSpell(id, overchannel) {
    closeModal('modal-spells');
    act(() => {
      const evs = issue('castSpell', id, { target: targetUid, overchannel });
      if (speed !== 0 && BUFF_AURA[id] && !(evs || []).some(e => e.t === 'err')) {
        const p = unitMid('hero');
        Fx.aura(p.x, p.y, Fx.styleFor(id));
      }
      return evs;
    });
  }
  function doAdvance() {
    act(() => issue('advance'));
  }
  function openTreasure(command, wrapper) {
    act(() => {
      const events = issue(command);
      const anchor = (wrapper instanceof HTMLElement ? wrapper : $('#sc-prop')).querySelector('.prop-sp:not(.opened)');
      const items = events.filter(e => e.t === 'loot').map(e => e.item);
      const item = items.find(it => it.kind === 'key') || items.find(it => it.rarity === 'unique') ||
        items.find(it => it.rarity === 'rare') || items[0];
      const gold = events.reduce((sum, e) => sum + (e.t === 'gold' ? e.amt : 0), 0);
      if (!anchor || (!item && !gold)) return events;
      const title = item ? Engine.itemName(item) : '+' + gold + ' 🪙';
      return [{ t: 'treasure', anchor, item, title }, ...events];
    }, () => { renderProp(); renderCtx(); });
  }
  function doOpenChest() {
    openTreasure('openChest');
  }
  function doOpenVault(wrapper) {
    openTreasure('openVaultChest', wrapper);
  }
  function doFountain() {
    act(() => {
      const events = issue('useFountain');
      return events.some(e => e.t === 'longrest') ? [{ t: 'spring' }, ...events] : events;
    }, () => { renderProp(); renderCtx(); });
  }
  function doEnterSection() {
    act(() => issue('enterSection'));
  }
  function doOpenSectionChest() {
    openTreasure('openSectionChest');
  }
  function doSectionExit() {
    act(() => issue('sectionExit'), () => { renderProp(); renderCtx(); });
  }
  function doTavern() {
    if (busy || !S || S.phase === 'combat' || S.phase === 'dead') return;
    const evs = issue('tavernEnter');
    playAll(evs).then(() => { saveGame(); showTavern('rest'); });
  }
  function doToCity() {
    closeModal('modal-victory');
    const evs = issue('toCity');
    playAll(evs).then(saveGame);
  }
  function doVictoryToKeep() {
    closeModal('modal-victory');
    refresh();
  }
  function doJumpFloor(n) {
    closeModal('modal-picker');
    showScreen('scr-game');
    beginGameplay();
    const evs = issue('jumpToFloor', n);
    playAll(evs).then(() => pump()).then(saveGame);
  }
  function renderVictory() {
    $('#victory-body').innerHTML =
      '<p class="victory-msg">' + VICTORY.msg + '</p>' +
      '<div class="modal-btns">' +
      '<button class="btn gold" id="vic-city">' + VICTORY.toCity + '</button>' +
      '<button class="btn" id="vic-keep">' + VICTORY.toKeep + '</button>' +
      '</div>';
    $('#vic-city').onclick = doToCity;
    $('#vic-keep').onclick = doVictoryToKeep;
  }
  function renderPicker() {
    const opts = Engine.floorPickerOptions(S);
    let h = '<p class="asi-hint">Пикер этажей таверны: кратные ' + TAVERN_PICKER.step + ' от ' + TAVERN_PICKER.from +
      ', не глубже самого посещённого этажа (<b>' + (S.deepestFloor || S.floor) + '</b>). Прыжок перезапускает этаж: твари свежие, секции сбрасываются.</p>';
    h += '<div class="picker-grid">';
    opts.forEach(n => { h += '<button class="btn gold pick-floor" data-floor="' + n + '">Этаж ' + n + '</button>'; });
    if (!opts.length) h += '<div class="inv-empty">пока некуда прыгать</div>';
    h += '</div><div class="modal-btns"><button class="btn" id="picker-back">🍺 Ещё в таверну</button></div>';
    $('#picker-body').innerHTML = h;
    $$('#picker-body .pick-floor').forEach(b => { b.onclick = () => doJumpFloor(parseInt(b.dataset.floor, 10)); });
    $('#picker-back').onclick = () => { closeModal('modal-picker'); showTavern('rest'); };
  }

  function invSig(it) {
    return [it.kind, it.id, it.plus || 0, it.rarity || '', (it.props || []).slice().sort().join(',')].join('|');
  }

  function eqSlotHtml(slot) {
    const it = findItem(S.eq[slot]);
    return `<div class="doll-slot ds-${slot} ${it ? 'filled' : ''}" data-slot="${slot}">` +
      `<div class="ds-label">${SLOT_RU[slot]}</div>` +
      `<div class="ds-item ${rarCls(it)}">${it ? itemIcon(it) + ' ' + Engine.itemName(it) : '— пусто —'}</div></div>`;
  }
  function invStatsHtml() {
    return `<div class="inv-stats">КД <b>${Engine.heroAC(S)}</b> · Атака <b>${fmtB(Engine.heroAttackBonus(S))}</b> · ` +
      `Урон <b>${Engine.heroDmgExpr(S).d}</b>` +
      (Object.keys(CLASSES[S.cls].spells).length ? ` · ЯС <b>${Engine.spellDC(S)}</b>` : '') + `</div>`;
  }

  function renderInv(){
    showInventory({
      state:S,
      drink(uid){closeModal('modal-inv');doPotion(uid)},
      read(uid){closeModal('modal-inv');doScroll(uid)},
      equip(uid){
        if(busy)return
        const slot=Object.keys(S.eq).find(k=>S.eq[k]===uid)
        const events=slot?issue('unequipItem',slot):issue('equipItem',uid)
        const error=events.find(e=>e.t==='err')
        if(error)return toast(error.msg)
        saveGame()
        renderInv()
        refresh()
      }
    })
  }
  // Перегрузка: выбранное −/+ количество очков (v=20261215f — переживает перерисовки
  // окна «Заклинания»; клампится до текущего пула при рендере)
  let ocSel = 5;

  // ═══ ЗАКЛИНАНИЯ ═══
  function showAbilities(anchor) {
    if (popupFor === 'abilities') { closePopup(); return; }
    const items = abilityOptions(S, smiteOn).filter(f => f.id !== 'smite').map(f => ({
      label: f.name + (f.note ? ' · ' + f.note : ''),
      tag: f.act === 'bonus' ? 'БОНУС' : f.act === 'free' ? 'БЕСПЛАТНО' : f.act === 'reaction' ? 'РЕАКЦИЯ' : 'ДЕЙСТВИЕ',
      desc: f.desc,
      disabled: !!f.note,
      onClick: () => doAbility(f.id),
    }));
    showPopup(anchor, items, 'abilities');
  }
  function showSpells() {
    closePopup();
    renderSpells();
    openModal('modal-spells');
  }
  function renderSpells() {
    const body = $('#spells-body');
    const known = Engine.knownSpells(S);
    const maxC = Engine.maxSlotCircle(S);
    const left = Engine.slotsLeft(S);
    const slotArr = CLASSES[S.cls].slots[Math.min(S.level, MAX_LEVEL)] || [0, 0, 0];
    let h = '';
    if (S.fx.quickenReady) {
      h += '<div class="oc-row" style="color:var(--gold2)">✦ Ускоренное заклинание готово: следующее заклинание 1-го круга — бонусным действием, ход не заканчивается.</div>';
    }
    if (S.cls === 'sorcerer' && S.sorcPts > 0) {
      ocSel = Math.max(1, Math.min(ocSel, S.sorcPts));
      h += `<div class="oc-row"><label><input type="checkbox" id="oc-chk"> Перегрузка:</label>` +
        `<button class="btn tiny" id="oc-minus">−</button><b id="oc-n">${ocSel}</b>` +
        `<button class="btn tiny" id="oc-plus">+</button>` +
        `<span>очк. — +1d6 силового урона за очко (пул: ${S.sorcPts})</span></div>`;
    }
    const circles = [[0, 'Заговоры'], [1, '1-й круг'], [2, '2-й круг'], [3, '3-й круг']];
    circles.forEach(([c, label]) => {
      const list = known.filter(id => SPELLS[id].lvl === c);
      if (!list.length) return;
      h += `<div class="sp-circle"><h4>${label}${c > 0 ? ' · ячейки: ' + left[c - 1] + '/' + (slotArr[c - 1] || 0) : ''}</h4>`;
      list.forEach(id => {
        const sp = SPELLS[id];
        const locked = c > 0 && c > maxC;
        const isReact = sp.act === 'reaction';
        let dots = '';
        if (c > 0) {
          const mx = slotArr[c - 1] || 0;
          for (let i = 0; i < mx; i++) dots += i < left[c - 1] ? '<span class="slot-dot"></span>' : '<span class="slot-dot used"></span>';
        }
        const tag = isReact ? 'реакция — автоматически'
          : sp.act === 'bonus' ? 'бонусное действие'
            : sp.conc ? 'действие · концентрация' : 'действие';
        const castable = Engine.isHeroTurn(S) && !busy && !spellNote(S, id);
        const hpv = sp.heal ? Engine.healPreview(S, sp) : null;
        const descNow = hpv ? `<br><span style="color:var(--gold2)">Сейчас (${S.level} ур.): ${hpv.dice}${hpv.ab ? ' + мод. ' + hpv.ab : ''}</span>` : '';
        h += `<div class="sp-row ${locked ? 'locked' : ''}">` +
          `<span class="sp-main"><span class="sp-name">${sp.name}<span class="sp-tag">${tag}</span></span>` +
          `<div class="sp-desc">${sp.desc}${descNow}</div></span>` +
          (c > 0 ? `<span class="sp-slots">${dots}</span>` : '') +
          (isReact ? '' : `<button class="btn tiny" data-cast="${id}" ${castable ? '' : 'disabled'}>сотворить</button>`) +
          `</div>`;
      });
      h += '</div>';
    });
    if (!known.length) h = '<div class="inv-empty">Ваш класс не знает заклинаний.</div>';
    body.innerHTML = h;
    $$('#spells-body [data-cast]').forEach(b => {
      b.onclick = () => {
        // v=20261215f: число из ±селектора (движок: Math.min(число, пул очков))
        const oc = ($('#oc-chk') && $('#oc-chk').checked) ? ocSel : 0;
        doCastSpell(b.dataset.cast, oc);
      };
    });
    // v=20261215f: ±селектор количества Перегрузки (от 1 до всего пула)
    const ocM = $('#oc-minus'), ocP = $('#oc-plus');
    if (ocM && ocP) {
      const ocUpd = () => {
        ocSel = Math.max(1, Math.min(ocSel, S.sorcPts));
        $('#oc-n').textContent = String(ocSel);
        ocM.disabled = ocSel <= 1;
        ocP.disabled = ocSel >= S.sorcPts;
      };
      ocM.onclick = () => { ocSel -= 1; ocUpd(); };
      ocP.onclick = () => { ocSel += 1; ocUpd(); };
      ocUpd();
    }
  }

  // ═══ ЛАВКА ═══
  function openShop() {
    if (busy || !S?.merchant) return;
    renderShop();
    openModal('modal-shop');
  }
  function renderShop() {
    const body = $('#shop-body');
    const st = S.merchant;
    let h = `<div class="shop-prices">${TownArt.portrait}<div class="gold-line">💰 Ваше золото: <b>${S.gold}</b> · торговец скупает за 40% цены</div></div>`;
    h += '<div class="shop-grid"><div class="shop-doll"><h4>Ваше снаряжение</h4>';
    h += `<div class="doll">${Sprites.svg(heroSpriteKey(), '', heroGear())}` +
      eqSlotHtml('weapon') + eqSlotHtml('armor') + eqSlotHtml('shield') + eqSlotHtml('cloak') + eqSlotHtml('ring') +
      `</div>${invStatsHtml()}` +
      '<div class="inv-empty">клик по надетой вещи — снять её; кнопка «Надеть» в списке «Продать» вернёт её обратно</div></div>';
    h += '<div class="shop-list"><div class="shop-sec"><h4>Товар</h4>';
    if (!st || !st.stock.length) h += '<div class="inv-empty">товар кончился</div>';
    else st.stock.forEach((s, i) => {
      const fake = { kind: s.kind, id: s.id, plus: s.plus || 0, rarity: s.rarity, props: s.props };
      const canBuy = S.gold >= s.price && !busy;
      h += `<div class="inv-item"><span class="ii-ico">${itemIcon(fake)}</span>` +
        `<span class="ii-main"><span class="ii-name ${rarCls(fake)}">${Engine.itemName(fake)}${s.held ? ' <b class="held-tag">🔒 держим для вас</b>' : ''}</span>` +
        `<span class="ii-desc"> · ${Engine.itemDesc(fake)}</span></span>` +
        `<span class="price">💰 ${s.price}</span>` +
        `<button class="btn tiny" data-buy="${i}" ${canBuy ? '' : 'disabled'}>Купить</button>` +
        (s.held ? '' : `<button class="btn tiny" data-hold="${i}" ${S.held || busy ? 'disabled' : ''} title="Торговец придержит вещь до следующей встречи">🔒 Придержать</button>`) +
        `</div>`;
    });
    // v=20261216j — резерв-строка: вещь, придержанная в этом же визите (уже убрана из стока,
    // ждёт следующей встречи торговца по той же цене)
    if (S.held && !st.stock.some(x => x.held)) {
      const hf = { kind: S.held.kind, id: S.held.id, plus: S.held.plus };
      h += `<div class="inv-item held-line"><span class="ii-ico">${itemIcon(hf)}</span>` +
        `<span class="ii-main"><span class="ii-name">🔒 Придержано у торговца:</span>` +
        `<span class="ii-desc"> ${Engine.itemName(hf)}</span></span>` +
        `<span class="price">💰 ${S.held.price}</span>` +
        `<span class="ii-desc"> — ждёт вас у следующей встречи.</span></div>`;
    }
    h += '</div><div class="shop-sec"><h4>Продать</h4>';
    const sellable = S.inv.filter(it => it.kind !== 'talisman' && it.kind !== 'key' && !Object.values(S.eq).includes(it.uid));
    const sgroups = [], smap = {};
    sellable.forEach(it => {
      const k = invSig(it);
      if (!smap[k]) { smap[k] = { first: it, items: [] }; sgroups.push(smap[k]); }
      smap[k].items.push(it);
    });
    if (!sgroups.length) h += '<div class="inv-empty">нечего продавать (надетое не продаётся)</div>';
    sgroups.forEach(g => {
      const it = g.first;
      const cnt = g.items.length > 1 ? ` ×${g.items.length}` : '';
      const price = Math.max(1, Math.floor(Engine.itemValue(it) * LOOT.sellRate));
      const canEquip = ['weapon', 'armor', 'shield', 'cloak', 'ring'].includes(it.kind);
      h += `<div class="inv-item"><span class="ii-ico">${itemIcon(it)}</span>` +
        `<span class="ii-main"><span class="ii-name ${rarCls(it)}">${Engine.itemName(it)}${cnt}</span>` +
        `<span class="ii-desc"> · ${Engine.itemDesc(it)}</span></span>` +
        `<span class="price">💰 ${price}</span>` +
        `<span class="ii-btns">` +
        (canEquip ? `<button class="btn tiny" data-eq="${it.uid}" ${busy || S.phase === 'combat' ? 'disabled' : ''}${S.phase === 'combat' ? ' title="В бою переодевание запрещено"' : ''}>Надеть</button>` : '') +
        `<button class="btn tiny" data-sell="${it.uid}" ${busy ? 'disabled' : ''}>Продать</button></span></div>`;
    });
    if (S.soldBack && S.soldBack.length) {
      h += '<div class="shop-sec"><h4>Выкупить</h4>';
      h += '<div class="held-line back-line">Выкуп действителен, пока вы у торговца: на следующей встрече вещь останется проданной.</div>';
      S.soldBack.forEach((b, i) => {
        const canBack = S.gold >= b.price && !busy;
        h += `<div class="inv-item"><span class="ii-ico">${itemIcon(b.item)}</span>` +
          `<span class="ii-main"><span class="ii-name ${rarCls(b.item)}">${Engine.itemName(b.item)}</span>` +
          `<span class="ii-desc"> · ${Engine.itemDesc(b.item)}</span></span>` +
          `<span class="price">💰 ${b.price}</span>` +
          `<button class="btn tiny" data-back="${i}" ${canBack ? '' : 'disabled'}>Выкупить</button></div>`;
      });
      h += '</div>';
    }
    h += '</div></div></div>';
    body.innerHTML = h;
    // v=20261215j: клик по надетому слоту куклы в лавке — снять вещь для продажи.
    // Проверки как в инвентаре (v=20261215i): busy + запрет переодевания в бою
    $$('#shop-body .doll-slot').forEach(sl => {
      sl.onclick = () => {
        if (busy) return;
        if (S.phase === 'combat') { toast('Нельзя переодеваться в бою — вещи меняются вне боя.'); return; }
        const slot = sl.dataset.slot;
        if (S.eq[slot]) {
          issue('unequipItem', slot);
          saveGame();
          renderShop();
        }
      };
    });
    $$('#shop-body [data-buy]').forEach(b => {
      b.onclick = () => act(() => issue('merchantBuy', parseInt(b.dataset.buy, 10)), renderShop);
    });
    $$('#shop-body [data-hold]').forEach(b => {
      b.onclick = () => act(() => issue('merchantHold', parseInt(b.dataset.hold, 10)), renderShop);
    });
    $$('#shop-body [data-back]').forEach(b => {
      b.onclick = () => act(() => issue('merchantBack', parseInt(b.dataset.back, 10)), renderShop);
    });
    $$('#shop-body [data-sell]').forEach(b => {
      b.onclick = () => act(() => issue('merchantSell', parseInt(b.dataset.sell, 10)), renderShop);
    });
    // v=20261215aa — «Надеть» из «Продать»: вернуть снятую вещь обратно на куклу.
    // Проверки как в инвентаре (v=20261215i): busy + запрет переодевания в бою;
    // движковый гейт equipItem — вторая линия защиты (профиции брони, двуручная
    // секира + щит — err приходит сюда и показывается toast'ом)
    $$('#shop-body [data-eq]').forEach(b => {
      b.onclick = () => {
        if (busy) return;
        if (S.phase === 'combat') { toast('Нельзя переодеваться в бою — вещи меняются вне боя.'); return; }
        const evs = issue('equipItem', parseInt(b.dataset.eq, 10));
        const err = (evs || []).find(e => e.t === 'err');
        if (err) toast(err.msg);
        saveGame();
        renderShop();
        refresh();
      };
    });
  }

  function renderRest() {
    const missing = S.maxHp - S.hp;
    const lr = S.lastRestRoom == null ? -99 : S.lastRestRoom;
    const cdLeft = Math.max(0, Engine.REST_CD - (S.room - lr));
    const onCd = cdLeft > 0;
    const body = $('#rest-body');
    let html =
      `<p class="rest-est">${missing > 0 ? 'Не хватает <b>' + missing + '</b> хитов.' : 'Хиты полные.'}` +
      ` Привал восстанавливает всё на максимум: хиты, кости хитов, ячейки заклинаний и одноразовые способности. Раз в ${Engine.REST_CD} комнаты, вне боя.</p>`;
    if (onCd) {
      html += `<p class="asi-hint">⏳ Привал на перезарядке — доступен через <b>${cdLeft}</b> ${cdLeft === 1 ? 'комнату' : 'комнаты'}. Полное восстановление в любой момент даёт фонтан — он ещё и сбрасывает перезарядку привала.</p>`;
    }
    html += `<div class="modal-btns"><button class="btn gold" id="rest-go" ${onCd || busy ? 'disabled' : ''}>Разбить лагерь</button></div>`;
    body.innerHTML = html;
    $('#rest-go').onclick = () => {
      closeModal('modal-rest');
      act(() => {
        // Successful rests can have no engine events or a bonus gift.
        const events = issue('shortRest');
        return events.some(e => e.t === 'err') ? events : [{ t: 'camp' }, ...events];
      });
    };
  }

  // ═══ УРОВЕНЬ / ASI / ЧЕРТА ═══
  // ASI-модалка: очки распределяются плюсиками по характеристикам (как point-buy на создании)
  let asiPick = Object.create(null), asiSpent = 0, featSel = null;
  function showLevelModal() {
    if (!lvlQueue.length) return;
    const ev = lvlQueue.shift();
    asiPick = Object.create(null); asiSpent = 0; featSel = null;
    const needASI = (S.asiLeft || 0) > 0;
    const needFeat = !!S.pendingFeat;
    const evFeat = ev.gains.indexOf('выбор черты') >= 0;
    const evASI = ev.gains.some(g => g.indexOf('улучшение характеристик') === 0);
    // секция показывается только когда событие САМО даёт эту награду; у «пустого» события
    // пачки (нечётный уровень между наградами) секция не нужна — очередь дойдёт до своей;
    // исключение — остаточная модалка (очередь пуста, награда висит): тогда секция показывается
    const showFeat = needFeat && (evFeat || (!evASI && !lvlQueue.length));
    const showASI = needASI && !showFeat;
    const hasReward = showASI || showFeat;
    let h = `<h2>⭑ Уровень ${ev.level}! </h2><ul class="lvl-gains">` +
      ev.gains.map(g => `<li>${g}</li>`).join('') + '</ul>';
    if (showASI) {
      h += '<h3 style="color:var(--gold);margin:10px 0 4px">Улучшение характеристик · 2 очка</h3>' +
        '<p class="asi-hint" id="asi-left">Плюсиками, как на экране создания, распределите 2 очка: +2 в одну характеристику или +1 в две. Кап 20 — излишек уходит в +2 макс. хитов за очко.</p>' +
        '<div id="asi-rows"></div>';
    }
    if (showFeat) {
      h += '<h3 style="color:var(--gold);margin:10px 0 4px">Выбор черты</h3>' +
        '<p class="asi-hint">Выберите одну черту — она действует постоянно.</p>' +
        '<div class="feat-grid" id="feat-grid"></div>';
    }
    h += '<div class="modal-btns">' +
      (hasReward ? '<button class="btn" id="lvl-reset">Сбросить</button>' : '') +
      '<button class="btn gold" id="lvl-ok2"' + (hasReward ? ' disabled' : '') + '>' +
      (hasReward ? 'Применить' : 'Продолжить') + '</button></div>';
    $('#level-body').innerHTML = h;
    openModal('modal-level');
    const renderAsi = () => {
      const box = $('#asi-rows');
      if (!box) return;
      asiSpent = 0;
      ABILS.forEach(ab => { asiSpent += asiPick[ab] || 0; });
      const left = 2 - asiSpent;
      box.innerHTML = '';
      ABILS.forEach(ab => {
        const inc = asiPick[ab] || 0;
        const cur = S.stats[ab], target = cur + inc;
        const mNew = mod(Math.min(20, target));
        const statGain = Math.min(20, target) - cur;
        const wasted = inc - statGain;
        let gainTxt = '';
        if (inc) {
          gainTxt = '→ ' + Math.min(20, target);
          gainTxt += wasted > 0
            ? ' (+' + (wasted * 2) + ' хитов' + (statGain > 0 ? ', +' + statGain + ' к стату' : '') + ')'
            : ' (+' + inc + ')';
        }
        const row = document.createElement('div');
        row.className = 'abil-row asi-row';
        row.innerHTML =
          `<span class="ab-name">${ABIL_RU[ab]}</span>` +
          `<button class="ab-step" data-ab="${ab}" data-dir="-1"${inc > 0 ? '' : ' disabled'}>−</button>` +
          `<b class="ab-val">${cur}</b>` +
          `<button class="ab-step" data-ab="${ab}" data-dir="1"${(left > 0 && target < 22) ? '' : ' disabled'}>+</button>` +
          `<span class="ab-save${inc ? ' spent' : ''}">${gainTxt}</span>` +
          `<span class="ab-mod ${mNew > 0 ? 'pos' : mNew < 0 ? 'neg' : 'zero'}">${fmtB(mNew)}</span>`;
        box.appendChild(row);
      });
      $$('#asi-rows .ab-step').forEach(btn => {
        btn.onclick = () => {
          const ab = btn.dataset.ab, dir = parseInt(btn.dataset.dir, 10);
          asiSpent = 0; ABILS.forEach(a => { asiSpent += asiPick[a] || 0; });
          if (dir > 0) {
            if (asiSpent >= 2 || S.stats[ab] + (asiPick[ab] || 0) >= 22) return;
            asiPick[ab] = (asiPick[ab] || 0) + 1;
          } else {
            if (!(asiPick[ab] > 0)) return;
            asiPick[ab] -= 1;
            if (!asiPick[ab]) delete asiPick[ab];
          }
          renderAsi(); syncOk();
        };
      });
      const leftEl = $('#asi-left');
      if (leftEl) leftEl.textContent = left > 0
        ? 'Осталось очков: ' + left + '. Кап 20 — излишек уходит в хиты.'
        : 'Очки распределены — можно применять. Кап 20 — излишек уходит в хиты.';
    };
    const renderFeat = () => {
      const grid = $('#feat-grid');
      if (!grid) return;
      grid.innerHTML = '';
      // уже взятые черты не предлагаются (повторный выбор блокирует и движок);
      // если взяты все — показываем полный список (модалка не блокируется)
      const notTaken = Object.keys(FEATS).filter(id => !(S.feats || []).includes(id));
      (notTaken.length ? notTaken : Object.keys(FEATS)).forEach(id => {
        const f = FEATS[id];
        const chainLocked = Engine.armorFeatLocked(S, id);
        const banCls = Engine.featClassLock(S, id);
        const locked = chainLocked || !!banCls;
        const card = document.createElement('div');
        card.className = 'feat-card' + (featSel === id ? ' sel' : '') + (locked ? ' locked' : '');
        card.innerHTML = `<div class="feat-card-name">${f.name}</div><div class="feat-card-desc">${f.desc}</div>` +
          (banCls ? `<div class="feat-card-lock">🔒 Недоступно классу «${banCls}»</div>`
            : chainLocked ? `<div class="feat-card-lock">🔒 Сначала возьмите черту «${Engine.armorFeatPrevName(id)}»</div>` : '');
        if (!locked) card.onclick = () => { featSel = id; renderFeat(); syncOk(); };
        grid.appendChild(card);
      });
    };
    const syncOk = () => {
      const btn = $('#lvl-ok2');
      if (btn) btn.disabled = ! ((!showASI || asiSpent === 2) && (!showFeat || !!featSel));
    };
    if (showASI) renderAsi();
    if (showFeat) renderFeat();
    syncOk();
    if (hasReward) {
      $('#lvl-reset').onclick = () => {
        asiPick = Object.create(null); asiSpent = 0; featSel = null;
        if (showASI) renderAsi();
        if (showFeat) renderFeat();
        syncOk();
      };
    }
    $('#lvl-ok2').onclick = () => {
      if (showASI) issue('applyASI', asiPick);
      if (showFeat) {
        const fevs = issue('applyFeat', featSel) || [];
        const ferr = fevs.find(e => e.t === 'err');
        if (ferr) { toast(ferr.msg); return; }   // черта заблокирована — модалка остаётся
        if (fevs.some(e => e.t === 'featOverflow')) {
          lvlQueue.push({ level: S.level, gains: ['Все черты взяты — награда за уровень конвертирована в улучшение характеристик (+2)'] });
        }
      }
      saveGame();
      refresh();
      // «либо то, либо то»: если второй вид награды ещё не израсходован (пачковый левелап),
      // для него откроется следующая модалка — два выбора в одном окне не показываем никогда
      if ((S.asiLeft || 0) > 0 || S.pendingFeat) {
        if (!lvlQueue.length) lvlQueue.push({ level: S.level, gains: ['Остаток награды за уровень'] });
        showLevelModal();
        return;
      }
      closeModal('modal-level');
      refresh();
      if (lvlQueue.length) showLevelModal();
    };
  }

  // ═══ МЕНЮ ═══
  let menuResetArmed = false;
  function renderMenu() {
    menuResetArmed = false;
    $('#menu-body').innerHTML =
      '<div class="menu-btns">' +
      '<button class="btn gold" id="menu-resume">Продолжить</button>' +
      '<button class="btn" id="menu-stats">Статистика</button>' +
      '<button class="btn" id="menu-rules">Правила</button>' +
      '<button class="btn" id="menu-save-exit">Сохранить и выйти в меню</button>' +
      '<button class="btn red" id="menu-reset">Начать заново…</button>' +
      '</div>';
    $('#menu-resume').onclick = () => closeModal('modal-menu');
    $('#menu-stats').onclick = () => { closeModal('modal-menu'); renderStats(); openModal('modal-stats'); };
    $('#menu-rules').onclick = () => { closeModal('modal-menu'); openModal('modal-rules'); };
    $('#menu-save-exit').onclick = () => {
      saveGame();
      closeModal('modal-menu');
      showScreen('scr-title');
      refreshTitle();
    };
    $('#menu-reset').onclick = () => {
      if (!menuResetArmed) {
        menuResetArmed = true;
        $('#menu-reset').textContent = 'Точно? Текущий поход будет потерян';
        return;
      }
      const cls=S?.cls||'fighter'
      if (S) clearSlot(S.cls);      // «начать заново» чистит слот текущего класса
      S = null;
      closeModal('modal-menu');
      choose(cls,true)
    };
  }

  // ═══ Титул: слоты классов ═══

  function choose(id,replace=false){
    const run=loadSlot(id)
    targetUid=null
    lvlQueue=[]
    smiteOn=false
    if(!replace && run){
      S=restore(run)
      beginGameplay()
      if(S.asiLeft||S.pendingFeat){lvlQueue=[{level:S.level,gains:[]}];showLevelModal()}
      void pump().then(saveGame)
      return
    }
    prepareHero(id,startRun)
    showScreen('scr-create')
  }
  function refreshTitle(){patch({slots:{...vault.data.slots},choose})}

  function renderStats() {
    const host = $('#stats-body');
    const recs = loadRecords();
    const ids = Object.keys(CLASSES).filter(id => recs[id] || loadSlot(id));
    if (!ids.length) {
      host.innerHTML = '<div class="st-sum">Книга рекордов пуста — склеп пока не никого не забрал.</div>';
      return;
    }
    // лучший герой: наибольший уровень; при равенстве — глубже комната
    let best = null;
    ids.forEach(id => {
      const r = recs[id] || {};
      const lvl = r.bestLevel || 0, room = r.bestRoom || 0;
      if (!best || lvl > best.lvl || (lvl === best.lvl && room > best.room)) best = { id, lvl, room };
    });
    let totRuns = 0, totDeaths = 0, totRoom = 0;
    const rows = ids.map(id => {
      const c = CLASSES[id];
      const r = recs[id] || {};
      totRuns += r.runs || 0; totDeaths += r.deaths || 0; totRoom = Math.max(totRoom, r.bestRoom || 0);
      const live = loadSlot(id);
      const depth = (r.bestRoom || 0) > 0
        ? 'комната ' + Engine.roomInFloor(r.bestRoom) + ' (' + Engine.floorData(Engine.floorOf(r.bestRoom)).name + ', этаж ' + Engine.floorOf(r.bestRoom) + ')'
        : '—';
      return '<div class="st-row' + (best && best.id === id ? ' st-best' : '') + '">' +
        '<div class="st-top"><span class="st-ico">' + c.ico + '</span><b>' + c.name + '</b>' +
        (best && best.id === id ? '<span class="st-crown">👑 лучший герой</span>' : '') +
        '<span class="st-runs">походов: ' + (r.runs || 0) + ' · смертей: ' + (r.deaths || 0) + '</span></div>' +
        '<div class="st-meta">Лучший: ' + esc(r.bestHero || r.lastHero || '—') + ', уровень ' + (r.bestLevel || 0) +
        ' · глубина: ' + depth + ' · золота: ' + (r.bestGold || 0) + ' · убито: ' + (r.bestKills || 0) + '</div>' +
        '<div class="st-live">Слот: ' + (live ? esc(live.name) + ', уровень ' + live.level + ', этаж ' + Engine.floorOf(live.room) + ', комната ' + Engine.roomInFloor(live.room) : '— пуст —') + '</div>' +
        '</div>';
    }).join('');
    host.innerHTML =
      '<div class="st-sum">Экспедиций: ' + totRuns + ' · смертей: ' + totDeaths +
      ' · глубже всего: ' + (totRoom ? 'этаж ' + Engine.floorOf(totRoom) + ', комната ' + Engine.roomInFloor(totRoom) : '—') + '</div>' + rows;
  }

  // ═══ СТАРТ ИГРЫ ═══
  function beginGameplay() {
    showScreen('scr-game');
    buildSceneStatic();
    renderProp();
    renderEnemies();
    refresh();
  }

  function initLogResize() {
    const rz = $('#log-resizer'), lp = $('#log-panel');
    if (!rz || !lp) return;
    const MIN = 90;
    let saved = 0;
    try { saved = vault.data.settings.logHeight || 0; } catch (e) { /* приватный режим */ }
    if (saved) { lp.style.flex = 'none'; lp.style.height = saved + 'px'; }
    let drag = null;
    rz.addEventListener('pointerdown', (e) => {
      drag = { y: e.clientY, h: lp.getBoundingClientRect().height };
      try { rz.setPointerCapture(e.pointerId); } catch (err) { /* старый браузер */ }
      e.preventDefault();
    });
    rz.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const maxH = Math.max(MIN, Math.round(window.innerHeight * 0.7));
      const h = Math.min(maxH, Math.max(MIN, drag.h + (e.clientY - drag.y)));
      lp.style.flex = 'none';
      lp.style.height = h + 'px';
    });
    const end = () => {
      if (!drag) return;
      drag = null;
      try { configure({logHeight:Math.round(lp.getBoundingClientRect().height)}); } catch (e) { /* приватный режим */ }
    };
    rz.addEventListener('pointerup', end);
    rz.addEventListener('pointercancel', end);
  }

  function init() {
   // старый одиночный сейв → слот своего класса
    initLogResize();    // ползунок размера хроники (v=20261215k)
    applyShortActLabels();   // короткие подписи кнопок действий на мобильном (v=20261216d)
    if (MOBILE_MQ || TINY_MQ || LAND_MQ) {
      // поворот/resize телефона: подписи и хвост атаки пересчитываются сразу
      const onMq = () => { applyShortActLabels(); updateActions(); };
      for (const mq of [MOBILE_MQ, TINY_MQ, LAND_MQ]) {
        if (!mq) continue;
        if (mq.addEventListener) mq.addEventListener('change', onMq);
        else if (mq.addListener) mq.addListener(onMq);
      }
    }
    $('#svg-defs').innerHTML = Sprites.defs();
    for (const plane of document.querySelectorAll('#scene .sc-wall, #scene .sc-floor')) {
      plane.innerHTML = Materials.stonework;
    }
    // титул
    refreshTitle();
    $('#btn-stats-title').onclick = () => { renderStats(); openModal('modal-stats'); };
    $('#btn-rules-title').onclick = () => openModal('modal-rules');
    // создание
    $('#btn-create-back').onclick = () => { showScreen('scr-title'); refreshTitle(); };
    // звук: кнопка 🔊/🔇 + тик на все кнопки + разблокировка AudioContext первым тапом
    const syncSoundBtn = () => { $('#btn-sound').textContent = Sound.muted() ? '🔇' : '🔊'; };
    syncSoundBtn();
    $('#btn-sound').onclick = () => { Sound.toggle(); syncSoundBtn(); };
    // музыка: кнопка 🎵/🚫 — независимо от звуков (music.js)
    const syncMusicBtn = () => { $('#btn-music').textContent = Music.enabled() ? '🎵' : '🚫'; };
    syncMusicBtn();
    $('#btn-music').onclick = () => { Music.toggle(); syncMusicBtn(); };
    Music.screen('scr-title');   // стартовый экран виден сразу, но контекст — после первого тапа
    document.addEventListener('pointerdown', () => { Sound.unlock(); Music.unlock(); }, { once: true });
    document.addEventListener('click', e => {
      if (e.target && e.target.closest && e.target.closest('button')) Sound.click();
    });
    // верхняя панель
    const media=matchMedia('(prefers-reduced-motion: reduce)')
    function applyMotion(){
      speed=tempo()
      document.documentElement.dataset.motion=speed?'on':'off'
      $('#scene').classList.toggle('no-anim', !speed)
      $('#btn-speed').textContent= speed===1?'1×':speed===2.2?'2.2×':copy('Миг','Instant')
      stage.stop()
      stage.visibility()
      if(!speed)for(const a of $('#cre-figure').getAnimations({subtree:true}))a.cancel()
    }
    useSession.subscribe((s,prev)=>{
      const a=s.settings,b=prev.settings
      if(a.motion!==b.motion||a.speed!==b.speed||a.lang!==b.lang)applyMotion()
      syncMusicBtn()
      syncSoundBtn()
    })
    media.addEventListener('change',applyMotion)
    applyMotion()
    $('#btn-speed').onclick=()=>{
      const v=vault.data.settings.speed
      configure({speed:v===1?2.2:v===2.2?0:1})
    }

    $('#btn-inv').onclick = () => {if(busy)return; renderInv(); openModal('modal-inv'); };
    $('#btn-inv2').onclick = () => { renderInv(); openModal('modal-inv'); };
    $('#btn-rules').onclick = () => openModal('modal-rules');
    $('#btn-menu').onclick = () => { if(busy)return; renderMenu(); openModal('modal-menu'); };
    // боевые кнопки
    $('#btn-attack').onclick = doAttack;
    $('#btn-endturn').onclick = doEndTurn;
    $('#btn-smite').onclick = () => {
      if (!Engine.slotsLeft(S).some(x => x > 0)) { toast('Ячеек заклинаний нет'); return; }
      smiteOn = !smiteOn;
      updateActions();
      if (smiteOn) toast('Божественная кара: первое попадание этим ходом потратит ячейку');
    };
    $('#btn-abilities').onclick = e => {
      e.stopPropagation();
      showAbilities(e.currentTarget);
    };
    $('#btn-spells').onclick = showSpells;
    $('#btn-item').onclick = e => {
      e.stopPropagation();
      if (popupFor === 'item') { closePopup(); return; }
      const pots = S.inv.filter(i => i.kind === 'potion');
      const scrolls = S.inv.filter(i => i.kind === 'scroll');
      const items = pots.map(it => ({
        label: Engine.itemName(it),
        tag: 'БОНУС',
        desc: Engine.itemDesc(it),
        disabled: S.bonusUsed,
        onClick: () => doPotion(it.uid),
      })).concat(scrolls.map(it => ({
        label: Engine.itemName(it),
        tag: 'ДЕЙСТВИЕ',
        desc: Engine.itemDesc(it),
        disabled: false,
        onClick: () => doScroll(it.uid),
      })));
      if (!items.length) items.push({ label: 'Зелий и свитков нет', desc: 'Зелья и свитки падают с врагов и продаются у торговца.', disabled: true });
      showPopup($('#btn-item'), items, 'item');
    };
    $('#btn-flee').onclick = doFlee;
    // исследовательские кнопки
    $('#btn-advance').onclick = doAdvance;
    $('#btn-shortrest').onclick = () => { renderRest(); openModal('modal-rest'); };
    // смерть
    $('#btn-death-new').onclick = () => choose(S?.cls||'fighter',true);
    $('#btn-death-menu').onclick = () => { showScreen('scr-title'); refreshTitle(); };
    // закрытие модалок
    $$('.modal-close[data-close]').forEach(b => b.onclick = () => closeModal(b.dataset.close));
    $$('.modal').forEach(m => {
      m.addEventListener('click', e => {
        if (e.target !== m) return;
        if (m.id === 'modal-victory') return;                                                   // победа требует явного выбора
        if (m.id === 'modal-level' && S && ((S.asiLeft || 0) > 0 || S.pendingFeat)) return;   // ASI обязателен
        m.classList.add('hidden');
      });
    });
    // панель умений/предметов: клик вне — закрыть
    document.addEventListener('click', e => {
      const p = $('#pop-panel');
      if (p.classList.contains('hidden')) return;
      if (!p.contains(e.target) && e.target.id !== 'btn-abilities' && e.target.id !== 'btn-item') closePopup();
    });
    // клик по своему персонажу (герой в сцене / кукла в инвентаре) — весёлый подскок (v=au)
    document.addEventListener('click', e => {
      const host = e.target && e.target.closest ? e.target.closest('#sc-hero, .doll') : null;
      if (!host) return;
      const sp = host.id === 'sc-hero' ? host : host.querySelector('.dd-sp');
      if (!sp) return;
      sp.classList.remove('dd-hop');
      getComputedStyle(sp).animationName;          // сброс анимации при быстрых кликах подряд
      sp.classList.add('dd-hop');
      const off = () => sp.classList.remove('dd-hop');
      sp.addEventListener('animationend', off, { once: true });
      setTimeout(off, 1300);                       // страховка: темп «мгновенно» не даёт animationend
    });
    // горячие клавиши
    document.addEventListener('keydown', e => {
      if (document.querySelector('dialog[open]')) return;
      if(e.key!=='Escape' && e.target.closest('button,[role=button]')&&e.target.matches(':focus-visible'))return;
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
      if (e.key === 'Escape') {
        if (!$('#pop-panel').classList.contains('hidden')) { closePopup(); return; }
        const open = $$('.modal').filter(m => !m.classList.contains('hidden'));
        if (open.length) {
          const m = open[open.length - 1];
          if (m.id === 'modal-victory') return;                                                 // победа требует явного выбора
          if (m.id === 'modal-level' && S && ((S.asiLeft || 0) > 0 || S.pendingFeat)) return;
          m.classList.add('hidden');
        }
        return;
      }
      if (!S || $('#scr-game').classList.contains('hidden') || anyModalOpen() || busy) return;
      if (e.key === 'i' || e.key === 'I' || e.key === 'ш' || e.key === 'Ш') { renderInv(); openModal('modal-inv'); return; }
      if (S.phase === 'combat' && Engine.isHeroTurn(S)) {
        if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); doAttack(); }
      }
    });
  }

  init()
}
