'use strict';
// ═══ Склеп Бездны — engine.js ═══
// Чистая логика данжнроллера по мотивам D&D 5e. Без DOM: состояние —
// сериализуемый объект (сохраняется в localStorage), все действия возвращают
// массив событий {t:...}, которые анимирует ui.js. Броски — через сидированный
// ГПСЧ, поэтому партии и тесты детерминированы.

// ─── ГПСЧ (mulberry32) и кости ───
function rseed(state) {
  state.seed = (state.seed + 0x6D2B79F5) | 0;
  let t = state.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function ri(state, a, b) { return a + Math.floor(rseed(state) * (b - a + 1)); }
function rfloat(state) { return rseed(state); }
// бросок выражения вида '2d6+3'
function rollDice(state, expr) {
  const m = /^(\d*)d(\d+)([+-]\d+)?$/.exec(expr);
  const n = m[1] ? +m[1] : 1, s = +m[2], add = m[3] ? +m[3] : 0;
  let total = add; const parts = [];
  for (let i = 0; i < n; i++) { const r = ri(state, 1, s); parts.push(r); total += r; }
  return { total, parts, nat: s === 20 && n === 1 ? parts[0] : null };
}
function dieStr(exprD, parts) { const m = /d(\d+)/.exec(exprD); return parts.length + 'd' + (m ? m[1] : '?') + '=' + parts.join('+'); }
function modStr(v, label) { return (v < 0 ? '− ' + Math.abs(v) : '+ ' + v) + ' (' + label + ')'; }

const SOLO_HP_EARLY = 0.5, SOLO_DMG_EARLY = 0.42;
const SOLO_HP = 0.6, SOLO_DMG = 0.5, BOSS_HP = 0.7;
// Боссы ВСЕГДА на старой паре 0.5/0.42: их карточки индивидуально настроены (бенчмарк
// дракона L20, тюнинг глубины забестиария) — аудит 2026-12-13 трогает только обычных врагов.
// Урон по этажам (v-g-3): этажи 4–15 — аудиторские 0.5 (отпор в зоне «герой-бог»;
// до v=20261214c граница была 10); с 16-го — старые 0.42: глубина возвращается к
// настроенному урону v-f (симуляции 2026-12-13: 0.5 вместе с atkAdd/dmgAdd добили
// чародеев и бардов — пит-файэнд 4/15 побед)
function soloHpFor(state, isBoss) { return isBoss ? SOLO_HP_EARLY : (state.floor < 4 ? SOLO_HP_EARLY : SOLO_HP); }
function soloDmgFor(state, isBoss) { return isBoss || state.floor < 4 || state.floor > 15 ? SOLO_DMG_EARLY : (state.floor >= 6 && state.floor <= 13 ? 1.0 : SOLO_DMG); }
const HERO_GRIT = 4; // «крутость» героя: +4 макс. хитов на каждом уровне (включая 1-й); с замедленной кривой опыта — доп. живучесть
function soloDmg(amt, state, isBoss) { return Math.max(1, Math.round(amt * soloDmgFor(state, isBoss))); }
// уровней свыше базового 5-го: каждый усиливает способности героя на +1 кубик
const overLv = state => Math.max(0, state.level - MAX_LEVEL);
function scaleDie(expr, extra) {   // «8d6» +extra костей → «(8+extra)d6»; работает и для «1d8+»
  if (!extra) return expr;
  return expr.replace(/(\d+)d(\d+)/, (s, n, d) => (parseInt(n, 10) + extra) + 'd' + d);
}
function healPreview(state, sp) {
  if (!sp || !sp.heal) return null;
  const base = sp.heal.replace(/[+-]?@\w+/, '');   // отбрасываем «+@cha» → «1d4»
  const dice = scaleDie(base, overLv(state));       // «2d4» на 6-м уровне
  const m = /@(\w+)/.exec(sp.heal);
  return { dice: dice, ab: m ? ABIL_SHORT[m[1]] : null };
}
function slotTable(state) { return CLASSES[state.cls].slots[Math.min(state.level, MAX_LEVEL)] || []; }
const RECOVER_CFG = {
  fighter:  { uses: 0, cha: false, slot: false, resetUses: true },
  paladin:  { uses: 0, cha: false, slot: false, resetUses: false },
  rogue:    { uses: 0, cha: false, slot: false, resetUses: false },
  bard:     { uses: 2, cha: true,  slot: true,  resetUses: false },
  sorcerer: { uses: 2, cha: true,  slot: true,  resetUses: false },
};

// Привал (короткий отдых) не может разбиваться чаще, чем раз в REST_CD комнат —
// иначе герой «на шару» сбрасывает Second Wind / Всплеск действий / Медитацию между боями.
// Длинный отдых (фонтан) сбрасывает этот таймер.
const REST_CD = 4;

const SANTA_WEAPONS = {
  fighter: ['battleaxe', 'longsword', 'warhammer', 'greataxe'],
  paladin: ['longsword', 'warhammer', 'battleaxe'],
  rogue: ['rapier', 'shortbow', 'dagger'],
  bard: ['rapier', 'shortbow', 'dagger'],
  sorcerer: ['dagger', 'rapier', 'shortbow'],
};
const SANTA_ARMORS = {
  fighter: ['scale', 'chainmail', 'plate'],
  paladin: ['scale', 'chainmail', 'plate'],
  rogue: ['leather', 'studded', 'scale'],
  bard: ['leather', 'studded', 'scale'],
  sorcerer: ['leather', 'studded'],
};
function santaGift(state) {
  if (ri(state, 1, 100) > 3) return null;              // 3% шанс появления (не менялся)
  const wantWeapon = ri(state, 1, 2) === 1;            // оружие или броня
  const curW = weaponOf(state), curA = armorOf(state);
  const curPlus = wantWeapon ? (curW ? curW.plus || 0 : 0) : (curA ? curA.plus || 0 : 0);
  let kind, id;
  if (wantWeapon) {
    kind = 'weapon';
    const list = SANTA_WEAPONS[state.cls] || SANTA_WEAPONS.fighter;
    id = list.slice().sort((a, b) => (WEAPONS[b].tier - WEAPONS[a].tier) || (WEAPONS[b].price - WEAPONS[a].price))[0];
  } else {
    kind = 'armor';
    // Дед Мороз не дарит то, что класс носить не умеет (canWearArmor)
    const list = (SANTA_ARMORS[state.cls] || SANTA_ARMORS.fighter).filter(k => canWearArmor(state, k));
    if (!list.length) return null;
    id = list.slice().sort((a, b) => ARMORS[b].base - ARMORS[a].base)[0];
  }
  const rr = ri(state, 1, 100);
  const rar = rr <= 60 ? 'rare' : rr <= 90 ? null : 'unique';
  const plus = curPlus + 1 + (rar ? (LOOT.rarityBonus[rar] || 0) : 0);
  const it = newItem(state, kind, id, plus);
  it.rarity = rar;
  if (rar) attachProps(state, it);
  state.inv.push(it);
  lg(state, '🎅 Из метели входит дружественный Дед Мороз и дарит: ' + itemName(it) + '! «С Новым годом, искатель!»', 'sys');
  return it;
}

// ─── производные параметры героя ───
function heroMod(state, ab) { return mod(state.stats[ab]); }
function heroSaveBonus(state, ab) {
  return heroMod(state, ab) + (CLASSES[state.cls].saves.includes(ab) ? profBonus(state.level) : 0);
}
function invFind(state, uid) { return state.inv.find(i => i.uid === uid) || null; }
function weaponOf(state) { return state.eq.weapon ? invFind(state, state.eq.weapon) : null; }
function armorOf(state) { return state.eq.armor ? invFind(state, state.eq.armor) : null; }
function oddOf(state, slot) { return state.eq[slot] ? invFind(state, state.eq[slot]) : null; }

function hasProp(state, p) {
  const w = weaponOf(state);
  if (w && (w.props || []).includes(p)) return true;
  for (const slot of ['armor', 'shield', 'cloak', 'ring']) {
    const it = oddOf(state, slot);
    if (it && (it.props || []).includes(p)) return true;
  }
  return false;
}
// «Крепость» (свойство брони/аксессуара): +4 макс. хитов — дельта при экипировке/снятии/продаже
function fortressDelta(state, it, dir) {
  if (!it || it.kind === 'weapon' || !(it.props || []).includes('fortress')) return;
  state.maxHp = Math.max(1, state.maxHp + dir * 4);
  if (dir > 0) state.hp = Math.min(state.maxHp, state.hp + 4);
  else state.hp = Math.min(state.hp, state.maxHp);
}

const ARMOR_FEATS = { light: 'armor_light', medium: 'armor_medium', heavy: 'armor_heavy' };
const ARMOR_CHAIN = ['light', 'medium', 'heavy'];
function knowsArmorCat(state, cat) {
  return ((CLASSES[state.cls] || {}).armors || []).includes(cat) || hasFeat(state, ARMOR_FEATS[cat]);
}
function canWearArmor(state, id) {
  const a = ARMORS[id];
  if (!a || !a.cat) return true;
  return knowsArmorCat(state, a.cat);
}
// Категория брони для id черты брони (null — для прочих черт)
function armorCatOfFeat(id) { return Object.keys(ARMOR_FEATS).find(c => ARMOR_FEATS[c] === id) || null; }
// Название черты предыдущего шага цепочки — чего ждёт заблокированная черта (null — первый шаг)
function armorFeatPrevName(id) {
  const i = ARMOR_CHAIN.indexOf(armorCatOfFeat(id));
  return i > 0 ? FEATS[ARMOR_FEATS[ARMOR_CHAIN[i - 1]]].name : null;
}
// Заблокирована ли черта брони: герой не знает ни её категорию, ни предыдущую
function armorFeatLocked(state, id) {
  const cat = armorCatOfFeat(id);
  if (!cat) return false;
  const i = ARMOR_CHAIN.indexOf(cat);
  return i > 0 && !knowsArmorCat(state, cat) && !knowsArmorCat(state, ARMOR_CHAIN[i - 1]);
}
function featClassLock(state, id) {
  const ban = FEAT_CLASS_BAN[id];
  return ban && ban.includes(state.cls) ? (CLASSES[state.cls] || {}).name || state.cls : null;
}
// Сколько черт доступно классу (переполнение наград): все минус классовые баны
// (с v=20261213m: воин/паладин/плут 6, бард 8, чародей 8 — вместо прежних 10 у всех)
function featPoolFor(state) {
  return Object.keys(FEATS).filter(id => !featClassLock(state, id)).length;
}
// Есть ли ещё черта, доступная для награды (не запрещена классом, не взята, не закрыта цепочкой)
function featChoiceAvailable(state) {
  return Object.keys(FEATS).some(id => !featClassLock(state, id) &&
    !(state.feats || []).includes(id) && !armorFeatLocked(state, id));
}

// КД: броня (+ЛОВ, если позволяет), плюс щит/плащ/кольцо/стиль и активный «Щит» чародея
function heroAC(state) {
  const dexM = heroMod(state, 'dex');
  let base;
  const ar = armorOf(state);
  if (ar) {
    const a = ARMORS[ar.id];
    base = a.base + (a.dex ? Math.min(dexM, a.dexmax || 9) : 0) + (ar.plus || 0);
  } else {
    base = 10 + dexM;
  }
  let ac = base;
  if (state.eq.shield) ac += SHIELDS.shield.ac + (state.eq.shield.plus || 0);   // щит +N чар даёт +N КД (часть B 2026-12-14: плюс щита был мёртв)
  const cl = oddOf(state, 'cloak');
  if (cl) ac += (ODDMENTS[cl.id].ac || 0) + (cl.plus || 0);
  const rg = oddOf(state, 'ring');
  if (rg) ac += (ODDMENTS[rg.id].ac || 0) + (rg.plus || 0);
  if (CLASSES[state.cls].style && CLASSES[state.cls].style.ac) ac += CLASSES[state.cls].style.ac;
  if (state.fx.acSof > 0) ac += 2;
  if (state.fx.shieldBuff) ac += 2;   // активный «Щит»: +2 КД до конца боя
  if (hasFeat(state, 'master_armor')) ac += 1;   // черта «Мастер брони»
  // избыточные броневые черты: если класс уже владеет категорией, черта даёт +1 КД
  for (const cat of Object.keys(ARMOR_FEATS)) {
    if (hasFeat(state, ARMOR_FEATS[cat]) && ((CLASSES[state.cls] || {}).armors || []).includes(cat)) ac += 1;
  }
  return ac;
}
function adaptACBase(state) {
  let ac = heroAC(state);
  if (state.eq.shield) {
    const sh = invFind(state, state.eq.shield);
    if (sh) ac -= SHIELDS.shield.ac + (sh.plus || 0);
  }
  return ac;
}
// бонус атаки оружием (финес/дальний — лучший из СИЛ/ЛОВ; + мастерство; + чары)
function heroAtkAbility(state) {
  const w = weaponOf(state);
  if (!w) return 'str';
  const wd = WEAPONS[w.id];
  if (wd.finesse || wd.ranged) return heroMod(state, 'dex') > heroMod(state, 'str') ? 'dex' : 'str';
  return 'str';
}
function heroAttackBonus(state) {
  const w = weaponOf(state);
  const ab = heroAtkAbility(state);
  return heroMod(state, ab) + profBonus(state.level) + (w && w.plus ? w.plus : 0);
}
// кубик урона оружия (versatile: двумя руками, если нет щита)
function heroDmgExpr(state) {
  const w = weaponOf(state);
  if (!w) return { d: '1d4', t: 'bludgeoning' };
  const wd = WEAPONS[w.id];
  let d = wd.dmg;
  if (wd.versatile && !state.eq.shield) d = wd.versatile;
  d = scaleDie(d, overLv(state));   // свыше 5-го уровня оружие растёт вместе с героем
  return { d, t: wd.t };
}
function sneakDice(state) {
  if (state.cls !== 'rogue') return null;
  // свыше 5-го уровня засада растёт: +1d6 за каждый уровень (5 ур. → 3d6, 8 ур. → 6d6)
  return state.level >= 5 ? (state.level - 2) + 'd6' : state.level >= 3 ? '2d6' : '1d6';
}
// заклинательная способность класса (5e: паладин/бард/чародей — ХАР); хранится в CLASSES.castAb
function castAbOf(state) { return (CLASSES[state.cls] || {}).castAb || 'cha'; }
function spellWeaponBonus(state) {
  const w = weaponOf(state);
  return (w && WEAPONS[w.id] && WEAPONS[w.id].spell) ? (w.plus || 0) : 0;
}
// бонус атаки заклинаниями (+ «Меткий заклинатель»: +2 — действует и на свитки;
// + классовое оружие; + свойство «Арканы»)
function spellAtkBonus(state) {
  return heroMod(state, castAbOf(state)) + profBonus(state.level) +
    (hasFeat(state, 'keen_caster') ? 2 : 0) + spellWeaponBonus(state) + (hasProp(state, 'arcana') ? 1 : 0);
}
// ЯС заклинаний (+ «Меткий заклинатель»: +1 — работает и на свитки: та же castAbOf;
// + классовое оружие; + свойство «Арканы»)
function spellDC(state) {
  return 8 + profBonus(state.level) + heroMod(state, castAbOf(state)) +
    (hasFeat(state, 'keen_caster') ? 1 : 0) + spellWeaponBonus(state) + (hasProp(state, 'arcana') ? 1 : 0);
}
function maxSlotCircle(state) {
  const slots = slotTable(state);
  for (let i = slots.length - 1; i >= 0; i--) if (slots[i] > 0) return i + 1;
  return 0;
}
function slotsLeft(state) {
  const max = slotTable(state);
  return max.map((m, i) => Math.max(0, m - (state.slotsUsed[i] || 0)));
}
function featUnlocked(state, id) {
  const f = CLASSES[state.cls].features.find(x => x.id === id);
  return !!f && state.level >= f.lvl;
}
// выбранная черта (через выбор каждые 4 уровня), храним в state.feats
function hasFeat(state, id) { return (state.feats || []).includes(id); }
function knownSpells(state) {
  const list = [];
  const sp = CLASSES[state.cls].spells || {};
  for (const k of Object.keys(sp)) for (const id of sp[k]) if (!list.includes(id)) list.push(id);
  return list;
}

// ─── журнал ───
function lg(state, text, c) {
  state.log.push({ text, c: c || 'info' });
  if (state.log.length > 220) state.log.splice(0, state.log.length - 220);
}

// ─── предметы ───
function newItem(state, kind, id, plus) {
  return { uid: ++state.uidSeq, kind, id, plus: plus || 0 };
}
function itemDef(it) {
  if (!it) return null;
  if (it.kind === 'weapon') return WEAPONS[it.id];
  if (it.kind === 'armor') return ARMORS[it.id];
  if (it.kind === 'shield') return SHIELDS[it.id];
  if (it.kind === 'potion') return POTIONS[it.id];
  if (it.kind === 'talisman') return TALISMANS[it.id] || null;
  if (it.kind === 'scroll') return SCROLLS[it.id] || null;
  if (it.kind === 'key') return { name: THREE_DOORS.keyName, price: 0 };   // ключ трёх дверей
  return ODDMENTS[it.id] || null;   // cloak / ring
}
function itemName(it) {
  const d = itemDef(it);
  if (!d) return '?';
  return d.name + (it.plus ? ' +' + it.plus : '');
}
function itemValue(it) {
  const d = itemDef(it);
  if (!d) return 0;
  // редкость влияет и на цену продажи (лавка 2026-12-13): редкое +80, уникальное +200
  const rb = it.rarity === 'unique' ? 200 : it.rarity === 'rare' ? 80 : 0;
  return d.price + (it.plus || 0) * 40 + rb;
}

function potionCount(state) { return state.inv.reduce((a, i) => a + (i.kind === 'potion' ? 1 : 0), 0); }
function gainLootItem(state, it) {
  if (it.kind === 'potion' && potionCount(state) >= LOOT.potMax) {
    const g = Math.max(1, Math.round(itemValue(it) * LOOT.potConvertPct));
    state.gold += g; state.goldEarned += g;
    lg(state, 'Сумка полна зельями (' + LOOT.potMax + ') — «' + itemName(it) + '» продано за ' +
      Math.round(LOOT.potConvertPct * 100) + '% цены: +' + g + ' золота.', 'loot');
    return { item: it, gold: g, converted: true };
  }
  state.inv.push(it);
  return { item: it, gold: 0, converted: false };
}
function itemDesc(it) {
  const d = itemDef(it);
  if (!d) return '';
  if (it.kind === 'key') return THREE_DOORS.keyDesc;
  let s = '';
  if (it.kind === 'weapon') {
    const p = [];
    p.push('Урон: ' + d.dmg + ' ' + (DMG_RU[d.t] || d.t));
    if (d.finesse) p.push('бьёшь от ЛОВ, если она выше СИЛ');
    if (d.ranged) p.push('стреляешь от ЛОВ, если она выше СИЛ');
    if (d.twohand) p.push('двуручное — со щитом не сочетается');
    if (d.versatile) p.push('универсальное (' + d.versatile + ' двумя руками)');
    if (d.spell) p.push('классовое оружие заклинателя: +' + (it.plus || 0) + ' к атаке и СЛ заклинаний');
    else if (it.plus) p.push('+' + it.plus + ' к атаке и урону');   // плюс оружия виден (часть B 2026-12-14: «+2 = +1, просто дороже» — плюс не показывался)
    s = p.join(' · ');
  } else if (it.kind === 'armor') {
    s = 'КД: ' + (d.base + (it.plus || 0)) + (d.dex ? ' + ЛОВ' + (d.dexmax ? ' (макс ' + d.dexmax + ')' : '') : '');
  } else if (it.kind === 'shield') {
    s = 'КД: +' + (d.ac + (it.plus || 0));
  } else if (it.kind === 'potion') {
    s = 'Восстанавливает ' + d.heal + ' хитов' +
      (d.perLv ? ', + ' + d.perLv + ' за уровень' : '') +
      ' + мод. ИНТ (в бою — бонусное действие: ход сохраняется — можно атаковать)';
  } else if (it.kind === 'talisman') {
    s = 'При гибели сгорает, воскрешая героя с полными хитами: в предыдущем зале (в первой комнате — прямо посреди боя). Не более одного в сумке.';
  } else if (it.kind === 'scroll') {
    const sp = SPELLS[SCROLLS[it.id] && SCROLLS[it.id].spell];
    s = sp ? 'Читает заклинание «' + sp.name + '» без ячеек и знания класса; к эффекту добавляется модификатор заклинательной способности.'
      : 'Нечитаемый свиток.';
  } else {
    const p = [];
    if (d.ac) p.push('КД: +' + (d.ac + (it.plus || 0)));
    else if (it.plus) p.push('КД: +' + it.plus);
    if (d.saves) p.push('спасброски: +' + d.saves);
    s = p.join(' · ') || '—';
  }
  const tail = [];
  if (it.rarity === 'unique') tail.push('УНИКАЛЬНОЕ');
  else if (it.rarity === 'rare') tail.push('Редкое');
  if (it.props && it.props.length) {
    const pool = it.kind === 'weapon' ? ITEM_PROPS.weapon : ITEM_PROPS.gear;
    tail.push(it.props.map(pid => {
      const pd = pool.find(x => x.id === pid);
      return pd ? pd.name + ': ' + pd.desc : pid;
    }).join('; '));
  }
  if (tail.length) s += (s && s !== '—' ? ' · ' : '') + tail.join(' · ');
  return s;
}

// ─── создание игры ───
function newGame(opts) {
  const cls = CLASSES[opts.cls] ? opts.cls : 'fighter';
  const state = {
    ver: 1,
    seed: (opts.seed != null ? opts.seed : (Date.now() & 0x7fffffff)) | 0,
    uidSeq: 0,
    phase: 'explore',
    name: String(opts.name || 'Герой').slice(0, 24),
    cls,
    gender: opts.gender === 'f' ? 'f' : 'm',
    level: 1, xp: 0,
    stats: Object.assign({}, opts.stats),
    hp: 0, maxHp: 0,
    slotsUsed: [0, 0, 0],
    hdSpent: 0,
    lolLeft: 0,
    biLeft: 0, biMax: 0,
    sorcPts: 0, sorcPtsMax: 0,
    gold: 0,
    inv: [], eq: { weapon: null, armor: null, shield: null, cloak: null, ring: null },
    uses: { secondwind: true, actionsurge: true, flameblade: 2, quicken: true },   // flameblade — ЧИСЛО зарядов (v=20261215ab: 2 за привал)
    fx: {},
    floor: 1, room: 0, roomType: null,
    enemies: [], turnQueue: [], turnIdx: 0, round: 0, target: null,
    merchant: null, held: null,                                // v=20261216j — вещь, придержанная торговцем («придержи вещь»); слот один
    soldBack: [],
    chestOpened: false, fountainUsed: false, roomCleared: false,
    roomCursed: false, curseDmg: 0, curseHist: [], curse: { streak: 0, pending: false },
    section: null,
    vaultChests: 0, dragonSlain: false, won: false,      // победа: дракон убит И все 3 сундука (2026-12-13)
    deepestFloor: 1,                                     // самый глубокий этаж (пикер этажей таверны)
    goldCloak: false,                                    // золотой плащ: этаж ≥16 (визуал, не предмет; v=20261214c: сдвинут с 11-го)
    kills: 0, goldEarned: 0, dmgDealt: 0, asiLeft: 0, pendingFeat: false, feats: [],
    bonusUsed: false, extraAction: false, sneakUsed: false, smitedThisTurn: false,
    flameBlade: false,                                 // «Пламенный клинок» (v=20261215ab): оружие пылает до конца боя (гаснет в beginCombat/endCombatVictory/fleeSuccess)
    cast2Offered: false, cast2Spent: false, cast2On: true,
    ericRoom: null, ericDone: false, ericStolen: 0,       // секретный босс Эрик Пенисов
    log: [],
  };
  // стартовое снаряжение
  const start = CLASSES[cls].start;
  const w = newItem(state, 'weapon', start.weapon, 0);
  state.inv.push(w); state.eq.weapon = w.uid;
  if (start.armor) { const a = newItem(state, 'armor', start.armor, 0); state.inv.push(a); state.eq.armor = a.uid; }
  if (start.shield) { const s = newItem(state, 'shield', start.shield, 0); state.inv.push(s); state.eq.shield = s.uid; }
  (start.extra || []).forEach(id => state.inv.push(newItem(state, POTIONS[id] ? 'potion' : 'weapon', id, 0)));
  state.gold = start.gold;
  // производные
  state.maxHp = CLASSES[cls].hd + heroMod(state, 'con') + HERO_GRIT;
  state.hp = state.maxHp;
  state.biMax = Math.max(1, heroMod(state, 'cha'));
  state.biLeft = state.biMax;
  if (cls === 'paladin') state.lolLeft = 5 * state.level;
  state.recoverLeft = RECOVER_CFG[cls].uses;   // «Медитация» (v-p: только маги 2/привал)
  state.lastRestRoom = -99;                     // таймер привала: первый доступен сразу
  const ericPool = [];
  for (let f = 16; f <= 34; f++) {
    for (let inF = 1; inF <= 8; inF++) ericPool.push((f - 1) * ROOMS_PER_FLOOR + inF);
  }
  state.ericRoom = ri(state, 1, 100) <= 1 ? ericPool[ri(state, 0, ericPool.length - 1)] : null;
  state.fx = {
    bless: 0, favor: 0, acSof: 0, invis: 0, fireShield: 0, shieldBuff: 0, images: 0,
    advNext: false, hidden: false, paralysis: 0, charm: 0, poison: 0, curse: 0,
    biHeld: null, concSpell: null, concLeft: 0, ccLock: false,
    cwUsed: false, ucUsed: false, reactor: null, quickenReady: false, luckUsed: false,
  };
  state.fleeStash = null;
  lg(state, state.name + ' — ' + CLASSES[cls].name + ', 1-й уровень. Спуск в подземелье начинается…', 'sys');
  return state;
}

// ─── комнаты и этажи ───
function floorOf(n) { return Math.ceil(n / ROOMS_PER_FLOOR); }
function floorData(floor) {
  if (floor <= FLOORS.length) return FLOORS[floor - 1];
  const band = abyssBandFor(floor);
  return {
    name: 'Бездный разлом ' + floor, tint: '#1a1214', accent: '#a05a8a',
    roster: band.roster, boss: null, n: ABYSS.n, desc: 'Бесконечная тьма.',
  };
}
function bossForFloor(floor) {
  if (floor <= FLOORS.length) return floorData(floor).boss;
  const bosses = abyssBandFor(floor).bosses;
  return bosses[(floor - FLOORS.length - 1) % bosses.length];
}
function miniBossForFloor(floor) {
  const fd = floorData(floor);
  const bosses = floor <= FLOORS.length ? [fd.boss] : abyssBandFor(floor).bosses;
  const pool = fd.roster.filter(id => !bosses.includes(id) && !ENEMIES[id].boss);
  if (!pool.length) return fd.roster[0];
  return pool.slice().sort((a, b) => ENEMIES[b].xp - ENEMIES[a].xp)[0];
}
function bossNameFor(state, base) {
  const sex = rfloat(state) < 0.5 ? 'm' : 'f';
  const firsts = BOSS_NAMES.first[sex];
  const kinds = BOSS_NAMES.epithets[base.nameKind] || BOSS_NAMES.epithets.giant;
  const epl = kinds[ri(state, 0, kinds.length - 1)];
  return firsts[ri(state, 0, firsts.length - 1)] + ' ' + epl[sex === 'm' ? 0 : 1];
}
const HUMP_F6_13 = [0, 0, 0, 0, 0, 0, 0.30, 0.65, 1, 1.3, 1.4, 1.05, 0.7, 0.35];
function scaleFor(state) {
  const f = state.floor;
  if (f < 4) return { mult: 1, multBoss: 1, dmgAdd: 0, atkAdd: 0 };
  const dmgAdd = f <= 10 ? 2 * (f - 3) : f - 3;   // аудит F4–10 ×2; с 11-го — старая кривая (урок v-b)
  const mult = f <= 10 ? 1 + 0.30 * (f - 3) : 3.10 + 0.08 * (f - 10);
  const hump = f >= 6 && f <= 13 ? HUMP_F6_13[f] : 0;
  return { mult: mult + hump, multBoss: 1 + 0.15 * (f - 3), dmgAdd, atkAdd: f <= 10 ? (f <= 5 ? Math.min(f - 3, 2) : 3) : f <= 13 ? 4 : Math.min(14, 5 + Math.floor((f - 13) / 2)) };
}
// ─── Кровавое проклятие (2026-12-12) ───
// «Легко» = за последние windowRooms комнат потеряно < maxLostPct макс. хитов
// и сейчас hp > minHpPct макс. хитов. Первая запись истории служебная (до первой комнаты),
// поэтому требуем windowRooms+1 записей — с 4-й комнаты, как «прошёл 3 комнаты».
function curseEasy(state) {
  const hist = state.curseHist || [];
  if (hist.length < CURSE.windowRooms + 1) return false;
  const lost = hist.slice(-CURSE.windowRooms).reduce((a, b) => a + b, 0);
  return lost < CURSE.maxLostPct * state.maxHp && state.hp > CURSE.minHpPct * state.maxHp;
}
function curseProtected(state) {
  if (state.cls !== 'bard' && state.cls !== 'sorcerer') return false;
  return slotsLeft(state).reduce((a, b) => a + b, 0) <= 1;
}
// вызывается при входе в комнату: боль за ушедшую комнату — в историю, обновление «давления»
function curseOnEnter(state) {
  state.curseHist = (state.curseHist || []).concat([state.curseDmg || 0]).slice(-8);
  state.curseDmg = 0;
  state.curse = state.curse || { streak: 0, pending: false };
  if (curseEasy(state) && !curseProtected(state)) state.curse.pending = true;
  else { state.curse.pending = false; state.curse.streak = 0; }
  return state.curse.pending;
}
function curseDmgFor(state) { return CURSE.dmg + Math.min(8, Math.floor(Math.max(0, state.floor - 3) / 2)); }
// усиление врагов проклятой комнаты (+атака, +урон по глубине, +40% макс. хитов)
function curseBuffEnemy(state, e) {
  e.curse = { atk: CURSE.atk, dmg: curseDmgFor(state) };
  const extra = Math.max(1, Math.round(e.maxHp * CURSE.hpPct));
  e.maxHp += extra; e.hp += extra;
}

function roomInFloor(n) { return ((n - 1) % ROOMS_PER_FLOOR) + 1; }
function roomDef(state, n) {
  const inFloor = roomInFloor(n);
  if (inFloor === ROOM_BOSS_IN_FLOOR) return { type: 'boss' };
  if (inFloor === ROOM_SANCTUARY_IN_FLOOR) return { type: floorOf(n) === VAULT_FLOOR ? 'vault' : 'sanctuary' };
  if (inFloor <= 8 && rfloat(state) < THREE_DOORS.chance) return { type: 'three_doors' };
  if (rfloat(state) < ROOM_SPECIAL_CHANCE) {
    const r = rfloat(state);
    let type = r < 0.34 ? 'chest' : r < 0.67 ? 'merchant' : 'fountain';
    // Кровавое проклятие: под давлением торговец и фонтан не появляются (сундук остаётся)
    if (type !== 'chest' && state.curse && state.curse.pending) type = 'combat';
    return { type };
  }
  return { type: 'combat' };
}
const rosterMaxCache = {};
function rosterMaxEff(floor) {
  if (rosterMaxCache[floor] != null) return rosterMaxCache[floor];
  const fd = floorData(floor);
  const sc = scaleFor({ floor });
  const st = { floor };
  let mx = 0;
  for (const id of fd.roster) {
    const b = ENEMIES[id];
    const ib = !!b.boss;   // твари с карточкой boss:1 в обычных залах спавнятся по боссовой формуле
    const e = Math.max(4, Math.round(b.hp * (ib ? sc.multBoss : sc.mult) * soloHpFor(st, ib) * (ib ? BOSS_HP : 1)));
    if (e > mx) mx = e;
  }
  return (rosterMaxCache[floor] = mx);
}
function bossClampMin(floor) { return Math.round(rosterMaxEff(floor) * 1.2); }

const CLASS_ENEMY_IDS = {};
for (const k in CLASS_ENEMIES) CLASS_ENEMY_IDS[CLASS_ENEMIES[k].id] = 1;
function classEnemySwap(state, rosterId) {
  const roll = ri(state, 1, 100);
  const ce = CLASS_ENEMIES[state.cls];
  if (roll > CLASS_ENEMY_PCT || !ce) return rosterId;
  if (state.floor < ce.from || state.floor > ce.to) return rosterId;
  return ce.id;
}

const LEVEL_ANCHORS = [[5, 5], [15, 20], [85, 99]];   // [этаж, уровень]
function expectLevel(floor) {
  if (floor <= LEVEL_ANCHORS[0][0]) return floor;
  for (let i = 0; i < LEVEL_ANCHORS.length - 1; i++) {
    const a = LEVEL_ANCHORS[i], b = LEVEL_ANCHORS[i + 1];
    if (floor <= b[0]) return a[1] + (b[1] - a[1]) * (floor - a[0]) / (b[0] - a[0]);
  }
  return LEVEL_ANCHORS[LEVEL_ANCHORS.length - 1][1];
}
function shouldSummonShadow(state) {
  if (state.floor < SHADOW_MIN_FLOOR) return false;
  const ex = state.level - expectLevel(state.floor);
  if (ex < SHADOW_EXCESS_MIN) return false;
  return ri(state, 1, 100) <= Math.min(SHADOW_MAX_PCT, (ex - 1) * SHADOW_PCT_PER);
}
function spawnShadow(state) {
  const ros = floorData(state.floor).roster;
  const e = spawnEnemy(state, ros[ri(state, 0, ros.length - 1)]);
  e.shadow = 1;
  e.name = 'Тень Бездны';
  e.hp = Math.max(4, Math.round(e.hp * SHADOW_HP_K));
  e.maxHp = e.hp;
  e.dmgAdd += SHADOW_DMG_ADD;
  e.atkAdd += SHADOW_ATK_ADD;
  // тень — физическая копия: кастер-конверсия spawnEnemy откатывается (ри уже потрачен —
  // поток не сдвигается дополнительно; второе заклинание F6-13 тени не касается)
  if (e.caster) { delete e.caster; delete e.spell; }
  return e;
}

function spawnEnemy(state, id, asBoss, asMini) {
  const base = ENEMIES[id];
  const sc = scaleFor(state);
  const isBoss = !!(asBoss || base.boss);
  let hp0 = Math.max(4, Math.round(base.hp * (isBoss ? sc.multBoss : sc.mult) * soloHpFor(state, isBoss) *
    (asMini ? 1.2 : 1) * (isBoss ? BOSS_HP : 1)));
  if (asBoss) hp0 = Math.max(hp0, bossClampMin(state.floor));
  const ac = Math.min(base.ac + Math.floor(state.floor / 5) + (!isBoss && state.floor >= 6 ? 4 : 0), 20);
  const e = {
    uid: ++state.uidSeq, id, name: asBoss ? bossNameFor(state, base) : base.name,
    maxHp: hp0, hp: hp0,
    ac, init: base.init, alive: true, boss: !!(base.boss || asBoss), mini: !!asMini,
    disadNext: 0, advOn: 0, songUsed: false, breathCd: 0, gazeCd: 0, regenHit: false,
    dmgAdd: isBoss ? (state.floor >= 4 ? state.floor - 3 : 0) : sc.dmgAdd,
    atkAdd: isBoss ? 0 : sc.atkAdd, ocBonus: 0,
  };
  if (id !== 'eric_pinsow' && ri(state, 1, 100) <= (state.floor <= 3 ? MAGIC_EARLY_PCT : MAGIC_ENEMIES_PCT) && !CLASS_ENEMY_IDS[id]) {
    const asp = ABYSS_SPELLS[ri(state, 0, ABYSS_SPELLS.length - 1)];
    const f = state.floor;
    e.caster = 1;
    e.spell = {
      name: asp.name, t: asp.t, save: asp.save,
      dc: Math.min(19, 11 + Math.floor(f / 5)),           // СЛ: эт.1→11 … эт.40+→19
      dice: (f <= 1 ? 1 : f === 2 ? 2 : Math.min(20, 2 + 2 * Math.floor(f / 3))) + 'd6',
    };
  }
  if (CLASS_ENEMY_IDS[id]) {
    const ros = floorData(state.floor).roster;
    e.xp = Math.round(ros.reduce((a, r) => a + ENEMIES[r].xp, 0) / ros.length);
  }
  return e;
}

// ─── вход в комнату ───
function enterRoom(state) {
  state.room += 1;
  const backStash = !!(state.fleeStash && state.fleeStash.room === state.room);
  const pressed = curseOnEnter(state);
  const def = roomDef(state, state.room);
  // Возврат в зал побега (фикс v=20261213k): roomDef каждый вход бросает тип комнаты заново,
  // и при выпадении сундук/торговец/фонтан/три двери ветка восстановления fleeStash (внутри
  // combat/boss/secret) пропускалась — «твари ждут вас снова» нарушалось, stash сиротел.
  // Возвращаемся в ту же комнату — тип форсируется в бой, ниже ветка восстановит ровно тех же тварей.
  if (backStash) def.type = 'combat';
  def.cursed = false;
  const ericPos = roomInFloor(state.room);
  if (state.ericRoom === state.room && !state.ericDone &&
      ericPos !== ROOM_BOSS_IN_FLOOR && ericPos !== ROOM_SANCTUARY_IN_FLOOR) {
    def.type = 'secret';
    state.ericDone = true;
    state.ericRoom = null;
  }
  // Кровавое проклятие: бросок на усиление — только в обычных залах (босс/святилище/
  // сокровищница/засада проклясть нельзя; возврат в stash — твари уже усилены или нет)
  if (pressed && !backStash && def.type !== 'boss' && def.type !== 'sanctuary' && def.type !== 'vault' && def.type !== 'secret') {
    const chance = Math.min(100, CURSE.basePct + CURSE.stepPct * (state.curse.streak || 0));
    if (def.type === 'combat' && ri(state, 1, 100) <= chance) {
      def.cursed = true;
      state.curse.pending = false;
      state.curse.streak = 0;
    } else {
      state.curse.streak = (state.curse.streak || 0) + 1;   // комната не усилилась — шанс растёт
    }
  }
  state.roomType = def.type;
  state.roomCursed = !!def.cursed;
  state.chestOpened = false; state.fountainUsed = false; state.merchant = null; state.vaultLeft = 0;
  state.roomCleared = !(def.type === 'combat' || def.type === 'boss' || def.type === 'secret');
  state.floor = floorOf(state.room);
  state.deepestFloor = Math.max(state.deepestFloor || state.floor, state.floor);   // пикер этажей таверны
  if (state.floor >= 16) state.goldCloak = true;
  state.fx.paralysis = 0; state.fx.charm = 0; state.fx.ccLock = false;   // боевые ограничения уходят с комнатой
  const fd = floorData(state.floor);
  const evs = [];
  evs.push({ t: 'room', type: def.type, floor: state.floor, room: state.room, name: fd.name, cursed: !!def.cursed });
  if (def.type === 'combat' || def.type === 'boss' || def.type === 'secret') {
    if (state.fleeStash && state.fleeStash.room === state.room) {
      // возвращение в зал, из которого отступили: те же твари, раны не зажили
      state.enemies = state.fleeStash.enemies;
      state.fleeStash = null;
      state.roomCursed = state.enemies.some(x => x.curse);   // проклятая комната возвращается проклятой
      lg(state, 'Твари из этого зала ждут вас снова — их раны не зажили.', 'sys');
    } else if (def.type === 'secret') {
      // Засада Эрика Пенисова: одиночный босс, таунт-облачко и карманник
      const eric = spawnEnemy(state, 'eric_pinsow');
      state.enemies = [eric];
      lg(state, 'ЗАСАДА! Из тени выходит тощий полурослик с двумя изодранными клинками — Эрик Пенисов!', 'bad');
      evs.push({ t: 'bossTaunt', uid: eric.uid, name: eric.name,
        text: ERIC_TAUNTS[ri(state, 0, ERIC_TAUNTS.length - 1)] });
      if (state.gold > 0) {
        const steal = Math.min(state.gold, ri(state, 10, 40));
        state.gold -= steal;
        state.ericStolen = steal;
        lg(state, 'Ловкие пальцы Эрика опорожняют ваш кошель: −' + steal + ' золота! С него снятое вернётся вдвое — если переживёте.', 'bad');
      }
    } else if (def.type === 'boss') {
      state.enemies = [spawnEnemy(state, bossForFloor(state.floor), true)];
      const minions = state.floor >= 4 ? 2 : state.floor >= 2 ? 1 : 0;
      for (let i = 0; i < minions; i++) {
        state.enemies.push(spawnEnemy(state, classEnemySwap(state, fd.roster[ri(state, 0, fd.roster.length - 1)])));
      }
      lg(state, 'БОСС: ' + state.enemies[0].name + ' преграждает путь!', 'bad');
    } else {
      const n = fd.n;
      const count = ri(state, n[0], n[1]);
      state.enemies = [];
      for (let i = 0; i < count; i++) {
        state.enemies.push(spawnEnemy(state, classEnemySwap(state, fd.roster[ri(state, 0, fd.roster.length - 1)])));
      }
      if (def.cursed) {
        state.enemies.forEach(e => curseBuffEnemy(state, e));
        lg(state, '☠ Комната поражена кровавым проклятием! Враги усилены: +' + CURSE.atk +
          ' к атаке, +' + curseDmgFor(state) + ' урона, +' + Math.round(CURSE.hpPct * 100) + '% хитов.', 'bad');
      }
      // v=20261214m «Тень Бездны»: герой тащит этаж → к бою добавляется усиленная копия
      // врага этажа (без опыта/дропа). ПОСЛЕ проклятия — тень его модификаторов не получает
      if (shouldSummonShadow(state)) state.enemies.push(spawnShadow(state));
    }
    if (def.type === 'boss') {
      const b = state.enemies[0];
      const text = b.id === 'ancient_white_dragon' ? DRAGON_LAIR_TAUNT
        : BOSS_TAUNTS[ri(state, 0, BOSS_TAUNTS.length - 1)];
      const eb = ENEMIES[b.id];
      const et = eb.etype || ETYPES[b.id] || 'beast';
      if (SILENT_ETY[et]) evs.push({ t: 'bossVoice', uid: b.uid, etype: et, id: b.id, size: eb.size });
      else evs.push({ t: 'bossTaunt', uid: b.uid, name: b.name, text: text });
    }
    beginCombat(state, evs);
  } else {
    state.enemies = [];
    if (def.type === 'merchant' || def.type === 'sanctuary') {
      makeMerchant(state);
      evs.push({ t: 'merchantTalk', text: MERCHANT_LINES[ri(state, 0, MERCHANT_LINES.length - 1)] });
      lg(state, def.type === 'sanctuary'
        ? 'Святилище: торговец и фонтан полной мощи. Здесь можно передохнуть.'
        : 'Заброшенный торговец ждёт клиентов в нише.', 'sys');
    } else if (def.type === 'vault') {
      state.vaultLeft = 3;
      lg(state, 'Сокровищница стража: три сундука с добычей и фонтан с бледной водой в углу. Открой все три сундука — впереди путь опаснее.', 'sys');
    } else if (def.type === 'three_doors') {
      state.section = null;   // повторный вход в зал — секция свежая (состояние завершённой секции не хранится; с ключом в сумке enterSection блокируется — v-o)
      lg(state, 'В зале три двери: правая накрепко заперта, а между факелами — одна открыта, другая закрыта.', 'sys');
    } else if (def.type === 'chest') {
      lg(state, 'В нише стоит сундук. Что-то поблёскивает внутри.', 'sys');
    } else if (def.type === 'fountain') {
      lg(state, 'Фонтан с бледной водой мерцает в темноте.', 'sys');
    }
  }
  if (roomInFloor(state.room) === 1 && state.floor >= 20 && state.floor % 10 === 0) {
    evs.push({ t: 'tavernInvite', floor: state.floor });
    lg(state, 'Откуда-то сверху тянет запахами хлеба и дыма — на этом этаже есть таверна. («🍺 В таверну»)', 'sys');
  }
  return evs;
}
function advance(state) {
  if (state.phase === 'dead') return [];
  if (state.section && state.section.active) return sectionAdvance(state);   // «Идти дальше» в секции
  if (state.roomType === 'three_doors') return passThreeDoors(state);        // …в зале трёх дверей
  return enterRoom(state);
}

function enterSection(state) {
  const evs = [];
  if (state.roomType !== 'three_doors') { evs.push({ t: 'err', msg: 'Здесь нет такой двери.' }); return evs; }
  if (state.section && state.section.active) { evs.push({ t: 'err', msg: 'Вы уже в секции.' }); return evs; }
  if (state.inv.some(i => i.kind === 'key')) {
    lg(state, THREE_DOORS.relock, 'bad');
    evs.push({ t: 'err', msg: THREE_DOORS.relock });
    return evs;
  }
  state.section = { active: true, len: ri(state, THREE_DOORS.len[0], THREE_DOORS.len[1]), idx: 1, keyTaken: false };
  if (rfloat(state) < THREE_DOORS.slotChance) {
    state.section.len += 1;
    state.section.slotIdx = ri(state, 1, state.section.len - 2);
  }
  lg(state, THREE_DOORS.enter, 'sys');
  evs.push({ t: 'sectionEnter', len: state.section.len });
  sectionSpawn(state, evs);
  return evs;
}
// спавн комнаты секции: idx 1..len−2 — бои (slotIdx — Азартный зал, v=20261215s),
// len−1 — мини-босс, len — сундук с ключом
function sectionSpawn(state, evs) {
  const sec = state.section;
  const fd = floorData(state.floor);
  state.chestOpened = false; state.fountainUsed = true; state.merchant = null; state.vaultLeft = 0;
  if (sec.idx === sec.len) {
    // последняя комната: сундук с ключом и открытая дверь-выход
    state.phase = 'explore';
    state.enemies = []; state.turnQueue = []; state.turnIdx = 0;
    state.roomType = 'keychest';
    state.roomCleared = true;
    evs.push({ t: 'sectionRoom', idx: sec.idx, len: sec.len, type: 'keychest' });
    lg(state, 'Конец коридора: в нише тяжёлый сундук, а за ним — открытая дверь обратно в зал.', 'sys');
    return;
  }
  if (sec.slotIdx && sec.idx === sec.slotIdx) {
    state.phase = 'explore';
    state.enemies = []; state.turnQueue = []; state.turnIdx = 0;
    state.roomType = 'slot';
    state.roomCleared = true;
    sec.slotBet = slotBetGold(state);
    evs.push({ t: 'sectionRoom', idx: sec.idx, len: sec.len, type: 'slot', slotBet: sec.slotBet });
    lg(state, 'Коридор выводится в низкий зал — в нише стоит каменный автомат с железными барабанами.', 'sys');
    return;
  }
  const miniRoom = sec.idx === sec.len - 1;
  state.roomType = miniRoom ? 'miniboss' : 'sectioncombat';
  state.roomCleared = false;
  if (miniRoom) {
    const mb = spawnEnemy(state, miniBossForFloor(state.floor), false, true);
    state.enemies = [mb];
    lg(state, '⚔ Коридор выводится в широкий зал — хранитель секции, ' + mb.name + ', преграждает путь!', 'bad');
    // ri() безусловно (сид-потоки); v=20261213n: хранителю-немому (например, крысе F1) облачко
    // не полагается — только голосовой сигнал
    const text = BOSS_TAUNTS[ri(state, 0, BOSS_TAUNTS.length - 1)];
    const eb = ENEMIES[mb.id];
    const et = eb.etype || ETYPES[mb.id] || 'beast';
    if (SILENT_ETY[et]) evs.push({ t: 'bossVoice', uid: mb.uid, etype: et, id: mb.id, size: eb.size });
    else evs.push({ t: 'bossTaunt', uid: mb.uid, name: mb.name, text: text });
  } else {
    const n = fd.n;
    const count = ri(state, n[0], n[1]);
    state.enemies = [];
    for (let i = 0; i < count; i++) {
      state.enemies.push(spawnEnemy(state, classEnemySwap(state, fd.roster[ri(state, 0, fd.roster.length - 1)])));
    }
    // v=20261214m «Тень Бездны»: герой тащит → тень к бою секции (без наград)
    if (shouldSummonShadow(state)) state.enemies.push(spawnShadow(state));
  }
  evs.push({ t: 'sectionRoom', idx: sec.idx, len: sec.len, type: state.roomType });
  beginCombat(state, evs);
}
// «Идти дальше» внутри секции: следующая комната (из последней ведёт только выход)
function sectionAdvance(state) {
  const evs = [];
  if (!state.section || !state.section.active) { evs.push({ t: 'err', msg: 'Вы не в секции.' }); return evs; }
  if (state.phase === 'combat') { evs.push({ t: 'err', msg: 'Пока идёт бой — из секции не уйти.' }); return evs; }
  if (state.section.idx >= state.section.len) { evs.push({ t: 'err', msg: 'Дальше коридора нет: выход — через дверь в зале.' }); return evs; }
  state.section.idx += 1;
  lg(state, 'Вы идёте глубже по тёмному коридору…', 'sys');
  sectionSpawn(state, evs);
  return evs;
}
// выход из секции: только из последней комнаты через открытую дверь (Door_closeE)
function sectionExit(state) {
  const evs = [];
  if (!state.section || !state.section.active) { evs.push({ t: 'err', msg: 'Вы не в секции.' }); return evs; }
  if (state.phase === 'combat') { evs.push({ t: 'err', msg: 'Пока идёт бой — из секции не уйти.' }); return evs; }
  if (state.section.idx !== state.section.len) { evs.push({ t: 'err', msg: 'Выходная дверь — в конце коридора.' }); return evs; }
  state.section = null;
  state.phase = 'explore';
  state.enemies = []; state.turnQueue = []; state.turnIdx = 0;
  state.roomType = 'three_doors';
  state.roomCleared = true;
  lg(state, THREE_DOORS.exit, 'sys');
  evs.push({ t: 'sectionExit' });
  return evs;
}
function openSectionChest(state) {
  const evs = [];
  if (!state.section || !state.section.active || state.section.idx !== state.section.len) {
    evs.push({ t: 'err', msg: 'Здесь нет сундука.' }); return evs;
  }
  if (state.phase === 'combat') { evs.push({ t: 'err', msg: 'В бою до сундука не дойти.' }); return evs; }
  if (state.chestOpened) { evs.push({ t: 'err', msg: 'Сундук уже пуст.' }); return evs; }
  state.chestOpened = true;
  state.section.keyTaken = true;
  const it = newItem(state, 'key', 'silverkey', 0);
  state.inv.push(it);
  lg(state, THREE_DOORS.keyGot, 'loot');
  evs.push({ t: 'loot', item: it, from: 'сундук секции' });
  const roll = ri(state, 1, 100);
  if (roll <= THREE_DOORS.chestGoldPct) {
    const g = ri(state, THREE_DOORS.chestGold[0], THREE_DOORS.chestGold[1]) * state.floor;
    state.gold += g; state.goldEarned += g;
    evs.push({ t: 'gold', amt: g });
    lg(state, 'В сундуке вместе с ключом: +' + g + ' золота.', 'loot');
  } else {
    const gear = slotPrize(state, roll <= THREE_DOORS.chestGoldPct + 30 ? 'common' : 'rare');
    gainLootItem(state, gear);
    evs.push({ t: 'loot', item: gear, from: 'сундук секции' });
    lg(state, 'В сундуке вместе с ключом: ' + itemName(gear) + '!', 'loot');
  }
  if (ri(state, 1, 100) <= THREE_DOORS.chestPotionPct) {
    const pot = newItem(state, 'potion', 'heal', 0);
    const res = gainLootItem(state, pot);
    if (res.converted) {
      evs.push({ t: 'gold', amt: res.gold, note: 'сумка полна зелий' });
    } else {
      evs.push({ t: 'loot', item: pot, from: 'сундук секции' });
      lg(state, 'В сундуке вместе с ключом: ' + itemName(pot) + '!', 'loot');
    }
  }
  return evs;
}
function slotBetGold(state) { return Math.floor(state.gold * THREE_DOORS.slotBetPct / 100); }
function slotPrice(state) {
  const sec = state.section;
  if (sec && sec.active && typeof sec.slotBet === 'number') return sec.slotBet;
  return slotBetGold(state);
}
function slotOutcome(state) {
  const r = ri(state, 1, 100);
  if (r <= 34) return 'nothing';     // 34% — пусто: ставка сгорает (v=20261215y)
  if (r <= 39) return 'refund';      // 5%  — возврат ставки
  if (r <= 49) return 'double';      // 10% — удвоение
  if (r <= 56) return 'rare';        // 7%  — редкое снаряжение (v=20261215y)
  if (r <= 60) return 'unique';      // 4%  — легендарное (3 свойства) (v=20261215y)
  if (r <= 70) return 'common';      // 10% — обычное снаряжение (v=20261215y)
  if (r <= 80) return 'healFull';    // 10% — полное исцеление (hp = max)
  if (r <= 85) return 'healHalf';    // 5%  — +⌊макс.хитов/2⌋
  if (r <= 90) return 'hpLoss';      // 5%  — −10% ТЕКУЩИХ хитов (минимум 1 хит)
  return 'combat';                   // 10% — враг из тени и бой
}
// Приз: оружие или снаряжение tier'а этажа с ПРИНУДИТЕЛЬНОЙ редкостью ('common' — без
// редкости, как обычный дроп: плюс-ролл + свойства для rare/unique — как в applyLootRarity)
function slotPrize(state, rarity) {
  const tier = tierRoll(state, 0);
  let it;
  if (ri(state, 0, 1) === 0) {
    let pool = Object.keys(WEAPONS).filter(k => WEAPONS[k].tier <= tier);
    // гейт чародея (как в rollLootItem): с 16-го этажа — только посохи/жезлы
    if (state.cls === 'sorcerer' && state.floor >= 16) {
      const sp2 = pool.filter(k => WEAPONS[k].spell);
      pool = sp2.length ? sp2 : Object.keys(WEAPONS).filter(k => WEAPONS[k].spell).slice(0, 1);
    }
    const id = pool.length ? pool[ri(state, 0, pool.length - 1)] : 'dagger';
    it = newItem(state, 'weapon', id, 0);
  } else {
    const gr = rfloat(state);
    if (gr < 0.5) {
      const pool = Object.keys(ARMORS).filter(k => ARMORS[k].tier <= tier && canWearArmor(state, k));
      const id = pool.length ? pool[ri(state, 0, pool.length - 1)] : 'leather';
      it = newItem(state, 'armor', id, 0);
    } else if (gr < 0.7) it = newItem(state, 'shield', 'shield', 0);
    else if (gr < 0.9) it = newItem(state, 'cloak', 'cloak', 0);
    else it = newItem(state, 'ring', 'ringprot', 0);
  }
  it.rarity = (rarity === 'common') ? null : rarity;
  it.plus = plusRoll(state, it.rarity);
  if (it.rarity) attachProps(state, it);
  return it;
}
function guardSlotRoom(state, evs) {
  if (!state.section || !state.section.active || state.roomType !== 'slot') {
    evs.push({ t: 'err', msg: 'Здесь нет игрового автомата.' }); return false;
  }
  if (state.phase === 'combat') { evs.push({ t: 'err', msg: 'В бою до автомата не дойти.' }); return false; }
  return true;
}
// Ставка золотом: ФИКСИРОВАННАЯ цена при входе в зал (slotPrice; v=20261215z). Золота не
// хватает (или цена < 1) — нужна ставка предметом (slotSpinItem)
function slotSpinGold(state) {
  const evs = [];
  if (!guardSlotRoom(state, evs)) return evs;
  const amt = slotPrice(state);
  if (amt < 1 || state.gold < amt) { evs.push({ t: 'err', msg: 'Золота на фиксированную ставку не хватает — ставь предметом.' }); return evs; }
  state.gold -= amt;
  return slotResolve(state, evs, { kind: 'gold', amt });
}
function slotSpinItem(state, slot) {
  const evs = [];
  if (!guardSlotRoom(state, evs)) return evs;
  const price = slotPrice(state);
  if (price >= 1 && state.gold >= price) { evs.push({ t: 'err', msg: 'Золота хватает — автомат принимает золото.' }); return evs; }
  const uid = state.eq[slot];
  const it = uid ? state.inv.find(i => i.uid === uid) : null;
  if (!it) { evs.push({ t: 'err', msg: 'Нечем ставиться.' }); return evs; }
  return slotResolve(state, evs, { kind: 'item', slot, uid, item: it });
}
// Разрешение исхода: списание ставки, бросок таблицы, приз/возврат. Событие 'reels' —
// для UI-анимации (кейс 'slot' в playAll занят очередями хода — поэтому 'reels')
function slotResolve(state, evs, bet) {
  const out = slotOutcome(state);
  const ev = { t: 'reels', outcome: out, amt: bet.amt || 0, betKind: bet.kind };
  if (out === 'nothing') {
    if (bet.kind === 'item') {
      state.eq[bet.slot] = null;
      state.inv = state.inv.filter(i => i.uid !== bet.uid);
      ev.lost = bet.item;
      lg(state, 'Рычаг щёлкнул вхолостую — ' + itemName(bet.item) + ' остаётся у автомата.', 'bad');
    } else {
      lg(state, 'Барабаны застыли вразнобой. Ставка (' + bet.amt + ' зол.) сгорела.', 'bad');
    }
    evs.push(ev);
    return evs;
  }
  if (out === 'refund' || out === 'double') {
    if (bet.kind === 'gold') {
      const back = (out === 'double') ? bet.amt * 2 : bet.amt;
      state.gold += back;
      ev.back = back;
      lg(state, out === 'double'
        ? 'Три в линию — автомат удваивает ставку! +' + back + ' зол.'
        : 'Автомат возвращает ставку: +' + back + ' зол.', 'loot');
    } else {
      // ставка вещью: денег для удвоения нет — предмет просто остаётся у героя
      lg(state, out === 'double'
        ? 'Три в линию — автомат оставляет предмет при тебе.'
        : 'Автомат возвращает предмет на место.', 'loot');
    }
    evs.push(ev);
    return evs;
  }
  if (out === 'healFull' || out === 'healHalf' || out === 'hpLoss' || out === 'combat') {
    if (bet.kind === 'item') {
      state.eq[bet.slot] = null;
      state.inv = state.inv.filter(i => i.uid !== bet.uid);
      ev.lost = bet.item;
    }
    if (out === 'healFull' || out === 'healHalf') {
      const amt = out === 'healFull' ? state.maxHp : Math.floor(state.maxHp / 2);
      ev.healed = Math.min(state.maxHp, state.hp + amt) - state.hp;
      evs.push(ev);
      healHero(state, amt, evs, 'Азартный зал');
    } else if (out === 'hpLoss') {
      const loss = Math.min(Math.max(1, Math.floor(state.hp * 0.1)), Math.max(0, state.hp - 1));
      state.hp -= loss;
      ev.hurt = loss;
      evs.push(ev);
      if (loss > 0) lg(state, 'Барабаны щёлкнул зловеще — тьма царапает ' + state.name + ': −' + loss + ' хитов.', 'bad');
      else lg(state, 'Барабаны щёлкнули — тьма прошла мимо героя.', 'sys');
    } else {
      evs.push(ev);
      const fd = floorData(state.floor);
      state.enemies = [spawnEnemy(state, classEnemySwap(state, fd.roster[ri(state, 0, fd.roster.length - 1)]))];
      lg(state, 'Барабаны щёлкнули ударом — из тени ниши вырвалось чудовище!', 'bad');
      beginCombat(state, evs);
    }
    return evs;
  }
  // Приз-снаряжение: ставка сгорает (золото уже списано; предмет теряется — «приз взамен»),
  // приз — в инвентарь; 'loot'-событие — карточка в UI (как у сундука секции)
  if (bet.kind === 'item') {
    state.eq[bet.slot] = null;
    state.inv = state.inv.filter(i => i.uid !== bet.uid);
    ev.lost = bet.item;
  }
  const prize = slotPrize(state, out);
  state.inv.push(prize);
  ev.prize = prize;
  lg(state, 'Барабаны выстроили в линию — в лоток падает ' + itemName(prize) + '!', 'loot');
  evs.push(ev);
  evs.push({ t: 'loot', item: prize, from: 'игровой автомат' });
  return evs;
}
// запертая дверь зала трёх дверей: с ключом — проход (ключ сгорает), room+1; без — «Дверь заперта»
function passThreeDoors(state) {
  const evs = [];
  if (state.roomType !== 'three_doors') return evs;
  const ki = state.inv.findIndex(i => i.kind === 'key');
  if (ki < 0) {
    lg(state, THREE_DOORS.locked, 'bad');
    evs.push({ t: 'doorLocked' });
    return evs;
  }
  state.inv.splice(ki, 1);
  lg(state, THREE_DOORS.pass, 'sys');
  evs.push({ t: 'doorPass' });
  evs.push.apply(evs, enterRoom(state));
  return evs;
}

// ─── инициатива и ходы ───
function beginCombat(state, evs) {
  state.phase = 'combat';
  state.round = 0;
  state.adaptAC = adaptACBase(state);
  state.fx.ccLock = false;   // обездвиживание: не чаще раза за бой
  state.fx.luckUsed = false; // «Удача» (свойство оружия): переброс натуральной 1 — раз за бой
  state.flameBlade = false;  // «Пламенный клинок» гаснет между боями (v=20261215ab): чистый старт
  // инициатива: d20 + ЛОВ у героя (+5 при черте «Бдительный», +2 «Орлиный глаз»); d20 + init у врагов
  const ph = ri(state, 1, 20) + heroMod(state, 'dex') + (hasFeat(state, 'alert') ? 5 : 0) + (hasProp(state, 'hawk') ? 2 : 0);
  const queue = [{ who: 'hero', init: ph }];
  state.enemies.forEach(e => {
    if (e.alive) queue.push({ who: e.uid, init: ri(state, 1, 20) + e.init });
  });
  // сортировка по убыванию; при равенстве герой идёт первым
  queue.sort((a, b) => (b.init - a.init) || (a.who === 'hero' ? -1 : b.who === 'hero' ? 1 : 0));
  state.turnQueue = queue;
  state.turnIdx = -1;
  evs.push({
    t: 'combatStart',
    enemies: state.enemies.map(e => ({ uid: e.uid, name: e.name, hp: e.hp, maxHp: e.maxHp, ac: e.ac, boss: e.boss, mini: e.mini })),
    init: queue.map(q => ({ who: q.who, init: q.init })),
  });
  lg(state, 'Бой! Инициатива: ' + queue.map(q =>
    q.who === 'hero' ? state.name + ' (' + q.init + ')'
      : (state.enemies.find(e => e.uid === q.who) || { name: '?' }).name + ' (' + q.init + ')'
  ).join(' → '), 'sys');
  advanceTurn(state, evs);
}
function currentTurn(state) {
  if (state.phase !== 'combat') return null;
  return state.turnQueue[state.turnIdx] || null;
}
function isHeroTurn(state) {
  const cur = currentTurn(state);
  return !!cur && cur.who === 'hero';
}
function aliveEnemies(state) { return state.enemies.filter(e => e.alive); }

function advanceTurn(state, evs) {
  if (state.phase !== 'combat') return;
  state.turnIdx += 1;
  if (state.turnIdx >= state.turnQueue.length) {
    // новый раунд: эффекты начала раунда
    state.round += 1;
    state.turnIdx = 0;
    state.enemies.forEach(e => {
      if (!e.alive) return;
      const sp = ENEMIES[e.id].special || [];
      sp.forEach(s => {
        if (s.type === 'regen' && !e.regenHit && e.hp > 0 && e.hp < e.maxHp) {
          // Реген 5-15% макс.хп с F4 (часть C 2026-12-14: «троли на любом уровне +2 — пусть
          // регенят 5-15%, рандомайзером; на первом этаже не меняй»). F1-3 (тролль — босс F3) —
          // старая плоская формула. e.maxHp уже масштабирован этажом (scaleFor); ri тратится
          // только в бою с регенерящимся врагом — сид-поток прочих боёв не сдвигается.
          const amt = state.floor >= 4
            ? Math.max(1, Math.round(e.maxHp * ri(state, 5, 15) / 100))
            : Math.max(1, Math.round(s.amt * soloHpFor(state, e.boss)));
          e.hp = Math.min(e.maxHp, e.hp + amt);
          evs.push({ t: 'heal', target: e.uid, amt, hp: e.hp, note: 'регенерация' });
          lg(state, e.name + ': регенерация +' + amt + ' хитов.', 'info');
        }
      });
      e.regenHit = false;
      if (e.breathCd > 0) e.breathCd -= 1;
      if (e.gazeCd > 0) e.gazeCd -= 1;
      if (e.advOn > 0) e.advOn -= 1;
      if (e.disadNext > 0) e.disadNext -= 1;
    });
    const fx = state.fx;
    ['bless', 'favor', 'acSof', 'invis', 'fireShield'].forEach(k => { if (fx[k] > 0) fx[k] -= 1; });
    ['poison', 'curse'].forEach(k => { if (fx[k] > 0) fx[k] -= 1; });
    if (fx.concLeft > 0) {
      fx.concLeft -= 1;
      if (fx.concLeft <= 0) fx.concSpell = null;
    }
    evs.push({ t: 'round', n: state.round });
    lg(state, '— Раунд ' + state.round + ' —', 'sys');
  }
  const cur = currentTurn(state);
  if (cur && cur.who === 'hero') {
    // паралич/очарование — пропуск хода героя
    if (state.fx.paralysis > 0 || state.fx.charm > 0) {
      const why = state.fx.paralysis > 0 ? 'Парализован' : 'Очарован';
      if (state.fx.paralysis > 0) state.fx.paralysis -= 1;
      if (state.fx.charm > 0) state.fx.charm -= 1;
      lg(state, why + ': ' + state.name + ' пропускает ход!', 'bad');
      evs.push({ t: 'skip', name: state.name });
      advanceTurn(state, evs);
      return;
    }
    heroTurnStartReset(state);
    state.bonusUsed = false;
    state.extraAction = false;
    state.sneakUsed = false;
    state.smitedThisTurn = false;
    state.cast2Offered = false;   // второе заклинание за очко колдовства: предложение свежее
    state.cast2Spent = false;
    evs.push({ t: 'turn', who: 'hero' });
    return;
  }
  if (cur) evs.push({ t: 'turn', who: 'enemy', uid: cur.who });
}

// сброс одноразовых реакций в начале хода героя
function heroTurnStartReset(state) {
  state.fx.cwUsed = false;
  state.fx.ucUsed = false;
  state.fx.reactor = null;
}

// ─── спасброски ───
function heroSaveRoll(state, ab, dc, evs, label, adv) {
  // v=20261214j (правда лога): поток ri() не тронут — преимущество: 2 d20 (порядок r1, r2),
  // обычный: 1; в лог при преимуществах выводятся оба кубика (в сумму идёт больший)
  const r1 = ri(state, 1, 20);
  const r2 = adv ? ri(state, 1, 20) : 0;
  const roll = adv ? Math.max(r1, r2) : r1;
  let bonus = heroSaveBonus(state, ab);
  const parts = [];
  if (state.fx.bless > 0) { const b = ri(state, 1, 4); bonus += b; parts.push('благословение +' + b); }
  if (state.fx.biHeld) {
    const die = state.fx.biHeld === 'd8' ? 8 : 6;
    const b = ri(state, 1, die); bonus += b; parts.push('вдохновение +' + b);
    state.fx.biHeld = null;
  }
  if (state.fx.curse > 0) { bonus -= 2; parts.push('проклятие −2'); }
  if (hasProp(state, 'ward')) { bonus += 1; parts.push('оберег +1'); }   // свойство брони/аксессуара
  const total = roll + bonus;
  const ok = roll === 20 || total >= dc;
  evs.push({ t: 'save', ab, roll, bonus, total, dc, ok, label: label || '', adv: !!adv });
  lg(state, 'Спасбросок ' + ABIL_RU[ab] + (label ? ' — ' + label : '') + (adv ? ' (преимущество)' : '') + ': d20=' + (adv ? roll + '/' + (roll === r1 ? r2 : r1) : roll) +
    (parts.length ? ' [' + parts.join(', ') + ']' : '') + ' + ' + bonus + ' = ' + total +
    ' против СЛ ' + dc + ' — ' + (ok ? 'успех!' : 'провал!'), ok ? 'info' : 'bad');
  return ok;
}
function applyHeroCC(state, kind, evs) {
  if (state.fx.ccLock) {
    lg(state, state.name + ': ' + (kind === 'charm' ? 'песня' : 'сковывающая сила') +
      ' не берёт — за этот бой обездвиживание уже сработало против вас.', 'sys');
    return false;
  }
  state.fx.ccLock = true;
  if (kind === 'charm') state.fx.charm = 1; else state.fx.paralysis = 1;
  return true;
}

const CC_ONLY_SPECIALS = { song: 1, gaze: 1, cry: 1, dirtytrick: 1 };

// спасброски врагов: фиксированный модификатор по CR (упрощение)
function enemySaveRoll(state, e, ab, dc, evs) {
  const table = { '1/8': 0, '1/4': 1, '1/2': 1, '1': 2, '2': 2, '3': 3, '5': 4, '6': 4, '9': 5 };
  const bonus = table[ENEMIES[e.id].cr] || 0;
  const roll = ri(state, 1, 20);
  const total = roll + bonus;
  const ok = total >= dc;
  // v=20261214j (правда лога): спасброски врагов молчали в хронике — результаты заклинаний
  // героя со спасброском были невидимы (событие esave остаётся как было)
  lg(state, e.name + ': спасбросок ' + ABIL_RU[ab] + ' d20=' + roll + (bonus ? ' + ' + bonus : '') +
    ' = ' + total + ' против СЛ ' + dc + ' — ' + (ok ? 'успех.' : 'провал!'), 'sys');
  evs.push({ t: 'esave', uid: e.uid, ab, roll, bonus, total, dc, ok });
  return ok;
}

// ─── атака героя ───
function heroAttackOnce(state, e, evs) {
  const w = weaponOf(state);
  const wd = w ? WEAPONS[w.id] : null;
  const wp = (w && w.props) || [];
  let bonus = heroAttackBonus(state);
  const parts = [];
  if (state.fx.bless > 0) { const b = ri(state, 1, 4); bonus += b; parts.push('благословение +' + b); }
  if (state.fx.biHeld) {
    const die = state.fx.biHeld === 'd8' ? 8 : 6;
    const b = ri(state, 1, die); bonus += b; parts.push('вдохновение +' + b);
    state.fx.biHeld = null;
  }
  if (state.fx.curse > 0) { bonus -= 2; parts.push('проклятие −2'); }
  if (state.fx.poison > 0) { bonus -= 2; parts.push('яд −2'); }
  const adv = !!(state.fx.advNext || state.fx.hidden || e.advOn > 0);
  const r1 = ri(state, 1, 20), r2 = ri(state, 1, 20);
  let roll = adv ? Math.max(r1, r2) : r1;
  let diceTxt = adv ? roll + '/' + (roll === r1 ? r2 : r1) + ' (преимущество)' : String(r1);
  // «Удача» (свойство оружия): раз за бой — переброс натуральной 1
  if (roll === 1 && wp.includes('luck') && !state.fx.luckUsed) {
    state.fx.luckUsed = true;
    roll = ri(state, 1, 20);
    diceTxt = '1 → ' + roll;
    lg(state, 'Удача: судьба даёт второй шанс — d20=1 → ' + roll + '.', 'sys');
  }
  const total = roll + bonus;
  // «Острота» (свойство оружия): критическое попадание на 19–20
  const crit = roll === 20 || (wp.includes('keen') && roll === 19);
  const miss = roll === 1;
  const hit = !miss && (crit || total >= e.ac);
  const res = miss ? 'miss' : crit ? 'crit' : hit ? 'hit' : 'miss';
  state.fx.advNext = false;
  state.fx.hidden = false;
  evs.push({ t: 'atk', who: 'hero', target: e.uid, roll, bonus, parts, total, ac: e.ac, res,
    weapon: wd ? wd.name + (w.plus ? ' +' + w.plus : '') : 'Кулаки', ranged: !!(wd && wd.ranged) });
  if (res === 'miss') {
    lg(state, state.name + ' атакует ' + e.name + ': d20=' + diceTxt + ' + ' + bonus + ' = ' + total +
      ' против КД ' + e.ac + ' — мимо!', 'miss');
    return { hit: false };
  }
  // урон: кубики оружия (крит удваивает кубики) + мод + бонусы; в хронике — полный расчёт
  const expr = heroDmgExpr(state);
  let dmg = rollDice(state, expr.d);
  if (crit) { const x2 = rollDice(state, expr.d); dmg.parts = dmg.parts.concat(x2.parts); }
  const ab = heroAtkAbility(state);
  const abMod = heroMod(state, ab);
  let total2 = dmg.parts.reduce((a, b) => a + b, 0) + abMod;
  const segs = [dieStr(expr.d, dmg.parts) + (crit ? ' (крит ×2)' : '')];
  if (abMod) segs.push(modStr(abMod, ABIL_SHORT[ab]));
  if (w && w.plus) { total2 += w.plus; segs.push(modStr(w.plus, 'магия')); }
  if (state.fx.favor > 0) { const f = ri(state, 1, 4); total2 += f; segs.push(modStr(f, 'благодать d4')); }
  if (hasFeat(state, 'weapon_master')) { total2 += 2; segs.push(modStr(2, 'мастер оружия')); }   // черта «Мастер оружия»
  // засада плута: первое попадание финесовым/дальним оружием за ход
  const sd = sneakDice(state);
  if (sd && wd && (wd.finesse || wd.ranged) && !state.sneakUsed) {
    state.sneakUsed = true;
    const s = rollDice(state, sd);
    total2 += s.total;
    segs.push('+ ' + s.total + ' (засада ' + dieStr(sd, s.parts) + ')');
  }
  let flameD = 0, frostD = 0;
  if (wp.includes('flame')) { const f = rollDice(state, '1d4'); flameD = f.total; total2 += flameD; segs.push('+ ' + f.total + ' (Пламя ' + dieStr('1d4', f.parts) + ')'); }
  if (wp.includes('frost')) { const f = rollDice(state, '1d4'); frostD = f.total; total2 += frostD; segs.push('+ ' + f.total + ' (Иней ' + dieStr('1d4', f.parts) + ')'); }
  const et = ENEMIES[e.id].etype || ETYPES[e.id] || 'beast';
  if (wp.includes('demon') && (et === 'demon' || et === 'devil')) { const s2 = rollDice(state, '2d6'); total2 += s2.total; segs.push('+ ' + s2.total + ' (Истребитель демонов ' + dieStr('2d6', s2.parts) + ')'); }
  if (wp.includes('undead') && et === 'undead') { const s2 = rollDice(state, '2d6'); total2 += s2.total; segs.push('+ ' + s2.total + ' (Истребитель нежити ' + dieStr('2d6', s2.parts) + ')'); }
  if (wp.includes('dragon') && et === 'dragon') { const s2 = rollDice(state, '2d6'); total2 += s2.total; segs.push('+ ' + s2.total + ' (Истребитель драконов ' + dieStr('2d6', s2.parts) + ')'); }
  // «Пламенный клинок» (v=20261215ab, воин): пылающее оружие — доп. огневые кубики при каждом
  // попадании. «+1 кубик за каждые два уровня» — та же идиома, что у «Медитации» (mdDice v=p):
  // 1 + floor((L-1)/2) (L1-2: 1d4, L3-4: 2d4, ..., L20: 10d4); кубики стихии отдельно —
  // крит их не удваивает; тип 'fire': сопротивление/иммунитет + сброс регена троллей (regenHit)
  let fbD = 0;
  if (state.cls === 'fighter' && state.flameBlade) {
    const fbE = (1 + Math.floor((state.level - 1) / 2)) + 'd4';
    const fb = rollDice(state, fbE);
    fbD = fb.total; total2 += fbD;
    segs.push('+ ' + fbD + ' (Пламенный клинок ' + dieStr(fbE, fb.parts) + ')');
  }
  lg(state, state.name + (wd ? ' (' + wd.name + ')' : '') + ' → ' + e.name +
    ': d20=' + diceTxt + ' + ' + bonus + ' = ' + total + ' vs КД ' + e.ac +
    (crit ? ' — КРИТИЧЕСКОЕ попадание!' : ' — попадание!') +
    ' Урон: ' + segs.join(' ') + ' = ' + total2 + ' ' + (DMG_RU[expr.t] || expr.t),
    crit ? 'crit' : 'dmg');
  state.dmgDealt += total2;
  // применение: основная часть (тип оружия) + стихийные кубики отдельно
  applyDamageToEnemy(state, e, Math.max(0, total2 - flameD - frostD - fbD), expr.t, evs, { crit, fromWeapon: true });
  if (flameD > 0 && e.alive) applyDamageToEnemy(state, e, flameD, 'fire', evs, {});
  if (fbD > 0 && e.alive) applyDamageToEnemy(state, e, fbD, 'fire', evs, {});   // «Пламенный клинок» (v=20261215ab)
  if (frostD > 0 && e.alive) applyDamageToEnemy(state, e, frostD, 'cold', evs, {});
  // «Вампиризм» (свойство оружия): лечение 10% нанесённого урона
  if (wp.includes('vampir')) {
    const v = Math.max(1, Math.floor(total2 * 0.1));
    healHero(state, v, evs, 'Вампиризм');
  }
  // «Адский ответ» Рыцаря смерти (забестиарий 2026-12-13): атакующий в ближнем бою
  // получает 1d6+2 огнём (плоское значение — розжиг клинка, без сольной поправки)
  if (ENEMIES[e.id].hellfire && !(wd && wd.ranged) && state.phase === 'combat' && e.alive) {
    const hf = ri(state, 1, 6) + 2;
    lg(state, 'Адский ответ: клинок ' + e.name + ' жжёт обратно — ' + state.name + ' получает ' + hf + ' урона огнём!', 'bad');
    // v=20261214g: ручной push 'dmg' убран — applyDamageToHero пушит единое событие сам
    // (двойной push = двойной флоат, семейство v=20261214f)
    applyDamageToHero(state, hf, 'fire', evs, { note: 'Адский ответ' });
  }
  return { hit: true, crit };
}

function applyDamageToEnemy(state, e, amt, dtype, evs, opts) {
  opts = opts || {};
  // v=20261216a: по трупам урона нет (страховка двойного убийства — «кара» прошлого
  // хода била по уже мёртвой цели: второй 'die', двойные золото/лут/опыт)
  if (!e.alive) return;
  const base = ENEMIES[e.id];
  if (base.immune && base.immune.includes(dtype)) {
    // v=20261215r: hp в событии — промежуточное значение после этого удара (для баров во
    // время проигрывания: плеер играет события, а state к этому моменту уже финален)
    evs.push({ t: 'dmg', target: e.uid, amt: 0, dtype, note: 'иммунитет', hp: e.hp });
    lg(state, e.name + ' не чувствует этот урон (' + (DMG_RU[dtype] || dtype) + ').', 'info');
    return;
  }
  if (base.vuln && base.vuln.includes(dtype)) amt *= 2;
  if (base.resist && base.resist.includes(dtype)) amt = Math.ceil(amt / 2);
  e.hp -= amt;
  evs.push({ t: 'dmg', target: e.uid, amt, dtype, crit: !!opts.crit, saved: !!opts.saved, hp: e.hp });
  if (dtype === 'fire' || dtype === 'acid') e.regenHit = true;
  if (e.hp <= 0) killEnemy(state, e, evs, amt);
}

function grantTalisman(state, evs) {
  if (state.inv.some(i => i.kind === 'talisman')) {
    lg(state, 'Второй Талисман бессмертия рассыпался прахом — в сумке уже есть свой.', 'sys');
    evs.push({ t: 'fxnote', target: 'hero', text: 'Дубль талисмана сгорел' });
    return;
  }
  const it = newItem(state, 'talisman', 'immortal', 0);
  state.inv.push(it);
  lg(state, 'Босс оставил Талисман бессмертия! При гибели он воскресит героя — лишь раз.', 'loot');
  evs.push({ t: 'loot', item: it, from: 'босс' });
}
function tryTalismanRevive(state, evs) {
  const idx = state.inv.findIndex(i => i.kind === 'talisman');
  if (idx < 0) return false;
  state.inv.splice(idx, 1);                    // талисман сгорает
  state.hp = state.maxHp;
  state.fx.paralysis = 0; state.fx.charm = 0; state.fx.poison = 0; state.fx.curse = 0;
  if (state.section && state.section.active) {
    state.enemies = []; state.turnQueue = []; state.turnIdx = 0;
    state.fx.shieldBuff = 0;
    state.chestOpened = true; state.fountainUsed = true; state.merchant = null;
    if (state.section.idx > 1) {
      state.section.idx -= 1;
      state.phase = 'explore';
      state.roomCleared = true;
      lg(state, '☥ Талисман бессмертия вспыхивает золотом — ' + state.name + ' отступает в предыдущую комнату коридора. Талисман рассыпается прахом.', 'levelup');
    } else {
      state.section = null;
      state.phase = 'explore';
      state.roomType = 'three_doors';
      state.roomCleared = true;
      lg(state, '☥ Талисман бессмертия вспыхивает золотом — ' + state.name + ' возвращается в зал трёх дверей. Талисман рассыпается прахом.', 'levelup');
    }
    evs.push({ t: 'revive', room: state.room });
    return true;
  }
  const deathRoom = state.room;
  if (deathRoom <= 1) {
    lg(state, '☥ Талисман бессмертия вспыхивает золотом — ' + state.name + ' восстаёт из небытия прямо посреди боя! Твари остаются и продолжают атаковать. Талисман рассыпается прахом.', 'levelup');
  } else {
    if (state.enemies.some(e => e.alive)) state.fleeStash = { room: deathRoom, enemies: state.enemies };
    state.room -= 1;
    state.floor = floorOf(state.room);
    state.phase = 'explore';
    state.roomCleared = true;
    state.enemies = [];
    state.turnQueue = []; state.turnIdx = 0;
    state.fx.shieldBuff = 0;
    state.roomType = 'combat';                 // нейтральное убежище: без лута, фонтана и торговца (как при побеге)
    state.roomCursed = false;                  // убежище не проклято (проклятая комната — в stash)
    state.chestOpened = true; state.fountainUsed = true; state.merchant = null;
    lg(state, '☥ Талисман бессмертия вспыхивает золотом — ' + state.name + ' восстаёт из небытия и отступает в предыдущий зал. Талисман рассыпается прахом.', 'levelup');
  }
  evs.push({ t: 'revive', room: state.room });
  return true;
}

function killEnemy(state, e, evs, lastDmg) {
  // v=20261216a: повторное «убийство» невозможно (двойные 'die'/золото/лут/опыт)
  if (!e.alive) return;
  const base = ENEMIES[e.id];
  // Стойкость нежити зомби: при 0 хитов спасбросок ТЕЛ (5 + урон), иначе смерть
  const sp = base.special || [];
  if (lastDmg != null && sp.some(s => s.type === 'fortitude')) {
    const dc = 5 + lastDmg;
    const roll = ri(state, 1, 20);
    const ok = roll >= dc;
    // fort: 1 — маркер «Стойкости нежити» (v=20261216a): UI возвращает бар врага на 1 хит
    evs.push({ t: 'esave', uid: e.uid, ab: 'con', roll, bonus: 0, total: roll, dc, ok, fort: 1 });
    if (ok) {
      e.hp = 1;
      lg(state, e.name + ' падает, но всё ещё дёргается — Стойкость нежити (d20=' + roll + ' против СЛ ' + dc + ', остался на 1 хите)!', 'info');
      evs.push({ t: 'fxnote', target: e.uid, text: 'Стойкость нежити: 1 хит!' });
      return;
    }
  }
  e.alive = false; e.hp = 0;
  state.kills += 1;
  evs.push({ t: 'die', uid: e.uid, name: e.name });
  lg(state, e.name + ' повержен!', 'good');
  if (!e.shadow) gainXP(state, (e.xp != null ? e.xp : base.xp) * (e.mini ? 2 : 1), evs);
  // v=20261214m: тень — без золота; ri НЕ тратится (сид-поток наградных боёв идентичен v-l)
  if (!e.shadow) {
    const g = ri(state, base.gold[0], base.gold[1]) * (e.mini ? 2 : 1);
    // «Алчность» (свойство оружия): +25% золота с убийств
    const gBonus = hasProp(state, 'greed') ? Math.max(1, Math.round(g * 0.25)) : 0;
    const gTotal = g + gBonus;
    state.gold += gTotal; state.goldEarned += gTotal;
    evs.push({ t: 'gold', amt: gTotal, note: gBonus ? 'алчность +25%' : undefined });
    lg(state, 'Золото: +' + gTotal + (gBonus ? ' (алчность +25%)' : '') + '.', 'loot');
  }
  if (base.boss && !e.shadow) {
    const bg = LOOT.bossGoldBonus * state.floor;
    state.gold += bg; state.goldEarned += bg;
    evs.push({ t: 'gold', amt: bg, note: 'сокровища босса' });
  }
  // Талисман бессмертия: босс роняет его с шансом 5% (e.boss — инстанс-флаг, покрывает и asBoss-тролля)
  if (e.boss && !e.shadow && ri(state, 1, 100) <= LOOT.bossTalismanPct) grantTalisman(state, evs);
  // лут с врага: шанс 5–25% (v=20261214m: тень — без дропа, ri не тратится)
  if (!e.shadow) {
    const chance = ri(state, LOOT.enemyDropPct[0], LOOT.enemyDropPct[1]);
    if (ri(state, 1, 100) <= chance) {
      const it = rollLootItem(state, base.tier, false);
      const res = gainLootItem(state, it);          // кап зелий: излишек → золото за 10% цены
      if (res.converted) {
        evs.push({ t: 'gold', amt: res.gold, note: 'сумка полна зелий' });
      } else {
        evs.push({ t: 'loot', item: it, from: e.name });
        lg(state, 'Добыча с ' + e.name + ': ' + itemName(it) + '!', 'loot');
      }
    }
  }
  // Эрик Пенисов: при обысках с трупа возвращается украденное золото вдвое больше
  // (пасхалка к секретному боссу 2026-12-12 — карманник платит вдвое)
  if (e.id === 'eric_pinsow' && state.ericStolen > 0) {
    const back = state.ericStolen * 2;
    state.gold += back; state.goldEarned += back; state.ericStolen = 0;
    evs.push({ t: 'gold', amt: back, note: 'возврат кражи Эрика' });
    lg(state, 'Обыск с Эрика: украденное золото вернулось вдвое больше — +' + back + '!', 'loot');
  }
  if (e.id === 'ancient_white_dragon') { state.dragonSlain = true; checkVictory(state, evs); }
  if (!aliveEnemies(state).length) {
    const bossE = state.enemies.find(x => x.boss);
    const hunt = bossE && state.floor === VAULT_FLOOR && roomInFloor(state.room) === ROOM_BOSS_IN_FLOOR
      ? { name: bossE.name } : null;
    endCombatVictory(state, evs, hunt);
  }
}

function endCombatVictory(state, evs, hunt) {
  state.phase = 'explore';
  state.roomCleared = true;
  state.enemies = [];
  state.turnQueue = []; state.turnIdx = 0;
  state.fx.shieldBuff = 0;   // «Щит» действует до конца боя
  state.flameBlade = false;  // «Пламенный клинок» гаснет с концом боя (v=20261215ab)
  state.fx.poison = 0; state.fx.curse = 0; state.fx.paralysis = 0; state.fx.charm = 0;
  if (hasProp(state, 'regen')) {
    const r = rollDice(state, '1d4');
    healHero(state, r.total, evs, 'Исцеление ' + dieStr('1d4', r.parts));
  }
  if (hunt) {
    lg(state, 'Могучий враг повержен, но охота продолжается', 'levelup');
    evs.push({ t: 'boss9slain', name: hunt.name });
  } else {
    evs.push({ t: 'victory', room: state.room });
    lg(state, 'Комната очищена. Дверь впереди открывается.', 'good');
  }
}

// ─── опыт и уровни ───
function gainXP(state, amt, evs) {
  state.xp += amt;
  evs.push({ t: 'xp', amt });
  checkLevel(state, evs);
}
function checkLevel(state, evs) {
  // после MAX_LEVEL уровни не конечны: растёт опыт (xpForLevel), способности усиливаются
  while (state.level < MAX_HARD_LEVEL && state.xp >= xpForLevel(state.level)) {
    state.level += 1;
    const add = CLASSES[state.cls].hd + heroMod(state, 'con') + HERO_GRIT; // максимум, без броска
    const toughAdd = hasFeat(state, 'tough') ? 2 : 0;                       // черта «Живучий»: +2 хита за уровень
    state.maxHp += add + toughAdd;
    state.hp = Math.min(state.maxHp, state.hp + add + toughAdd);
    const gains = ['+' + (add + toughAdd) + ' макс. хитов'];
    if (state.level % 4 === 0) {   // каждый 4-й уровень — ВЫБОР ЧЕРТЫ (вместо характеристик —
      if (featChoiceAvailable(state)) {
        state.pendingFeat = true;
        gains.push('выбор черты');
      } else {
        // v=20261213k: все доступные классу черты взяты (FEAT_CLASS_BAN сжал пул) —
        // награда конвертируется в улучшение характеристик сразу, без модалки черты
        state.asiLeft = (state.asiLeft || 0) + 1;
        gains.push('все доступные черты взяты — улучшение характеристик (+2)');
      }
    } else if (state.level % 2 === 0) {   // остальные чётные (2, 6, 10, …) — улучшение характеристик
      state.asiLeft = (state.asiLeft || 0) + 1;
      gains.push('улучшение характеристик (+2 к одной или +1 к двум)');
    }
    CLASSES[state.cls].features.filter(f => f.lvl === state.level)
      .forEach(f => gains.push('умение: ' + f.name));
    const slotRow = CLASSES[state.cls].slots[state.level];
    if (slotRow) gains.push('ячейки заклинаний: ' + slotRow.filter(x => x).join(' / '));
    if (state.level === MAX_LEVEL) {
      gains.push('базовый уровень пройден — дальше уровни бесконечны, способности усиливаются');
    } else if (state.level > MAX_LEVEL) {
      const bits = ['оружие'];
      if (Object.keys(CLASSES[state.cls].spells || {}).length) bits.push('заклинания и лечение');
      if (state.cls === 'paladin') bits.push('кара');
      if (state.cls === 'rogue') bits.push('засада');
      gains.push('усиление способностей: +1 кубик урона за уровень (всего +' + overLv(state) +
        ' свыше ' + MAX_LEVEL + '-го) — ' + bits.join(', '));
    }
    evs.push({ t: 'levelup', level: state.level, gains });
    lg(state, 'НОВЫЙ УРОВЕНЬ! ' + state.name + ' — уровень ' + state.level + ' (' + gains.join('; ') + ').', 'levelup');
  }
}
function applyASI(state, a, b) {
  // ровно 2 очка: +2 в одну характеристику, +1 в две, либо любая раскладка картой {ability: очки}
  const pick = (a && typeof a === 'object') ? a : (a ? (b ? { [a]: 1, [b]: 1 } : { [a]: 2 }) : null);
  if (pick) Object.keys(pick).forEach(ab => {
    const before = state.stats[ab];
    state.stats[ab] = Math.min(20, state.stats[ab] + pick[ab]);
    const wasted = pick[ab] - (state.stats[ab] - before);
    if (wasted > 0) {
      state.maxHp += wasted * 2; state.hp += wasted * 2;
      lg(state, ABIL_RU[ab] + ' уже на максимуме (20) — излишек очков уходит в +' + (wasted * 2) + ' макс. хитов.', 'sys');
    }
  });
  state.asiLeft = Math.max(0, (state.asiLeft || 0) - 1);
  lg(state, 'Улучшение характеристик применено.', 'sys');
  return [];
}
// выбор черты (каждые 4 уровня); «Живучий» даёт ретроспективно +2 хита за каждый уровень
function applyFeat(state, id) {
  if (!FEATS[id]) return [];
  state.feats = state.feats || [];
  if (state.feats.length >= featPoolFor(state)) {
    state.pendingFeat = false;
    state.asiLeft = (state.asiLeft || 0) + 1;
    lg(state, 'Все черты, доступные классу «' + ((CLASSES[state.cls] || {}).name || state.cls) +
      '», взяты — награда за уровень конвертирована в улучшение характеристик (+2).', 'sys');
    return [{ t: 'featOverflow' }];
  }
  const banCls = featClassLock(state, id);
  if (banCls) {
    return [{ t: 'err', msg: 'Черта «' + FEATS[id].name + '» недоступна классу «' + banCls + '».' }];
  }
  if (armorFeatLocked(state, id)) {
    return [{ t: 'err', msg: 'Черта «' + FEATS[id].name + '» пока недоступна: сначала возьмите черту «' + armorFeatPrevName(id) + '».' }];
  }
  // повторный выбор уже взятой черты не проходит («Живучий» не удвоится); награда
  // при этом гасится мягко — на случай «взяты все черты» (при потолке 30 ур. недостижимо)
  if (state.feats.includes(id)) { state.pendingFeat = false; return []; }
  state.feats.push(id);
  state.pendingFeat = false;
  if (id === 'tough') {
    const add = 2 * state.level;
    state.maxHp += add; state.hp += add;
  }
  lg(state, 'Черта выбрана: ' + FEATS[id].name + ' — ' + FEATS[id].desc, 'sys');
  return [];
}

// ─── лут ───
function tierRoll(state, shift) {
  const w = (LOOT.tierByFloor[Math.min(state.floor, 5) - 1] || LOOT.tierByFloor[4]).slice();
  if (shift) { w.pop(); w.unshift(0); }   // редкость на ступень выше
  const sum = w.reduce((a, b) => a + b, 0);
  let r = ri(state, 1, sum), acc = 0;
  for (let i = 0; i < w.length; i++) { acc += w[i]; if (r <= acc) return i; }
  return w.length - 1;
}
function plusMaxFor(level) {
  if (level <= 3) return 1;
  if (level <= 7) return 2;
  if (level <= 10) return 3;
  if (level <= 17) return 4;
  if (level <= 24) return 5;
  return 5 + Math.floor((level - 25) / 4);
}
// Плюс-потолок ЭТАЖА (floor-гейт, часть B 2026-12-14: «+2 не вписывается по уровню мощи
// в первый этаж — не должна там выпадать»). Лут не мощнее этажа: кап = plusMaxFor ожидаемого
// уровня этажа (expectLevel, якоря L5@F5/L20@F15/L99@F85). RarityBonus больше НЕ пробивает
// этаж-кап (иначе редкое/уникальное на F1 давали +4…+6 — источник «+2 = +1, просто дороже»).
function plusCapForFloor(floor) {
  // Math.floor: expectLevel дробный (линейная интерполяция якоря L5@F5/L20@F15), а plusMaxFor
  // спроектирован под ЦЕЛые уровни — в интервале (24,25) он даёт щель (24.5→4 вместо 5, т.к.
  // «<=24» ложно и floor((24.5−25)/4)=−1), ломая монотонность этажного капа (провал на F19).
  // floor герметичен: герой на F19 ещё 24-го уровня, не 25-го — кап +5, кривая не убывает.
  return plusMaxFor(Math.floor(expectLevel(floor)));
}
// Плюс-ролл вокруг максимума: {+plusMax 45%, −1 30%, −2 17%, −3 8%}, минимум 0. Плюс
// ограничен И уровнем героя (plusMaxFor), И этажом (floor-гейт часть B 2026-12-14).
function plusRoll(state, rarity) {
  const max = Math.min(plusMaxFor(state.level) + (rarity ? (LOOT.rarityBonus[rarity] || 0) : 0),
    plusCapForFloor(state.floor));
  const w = LOOT.plusWeights;
  const sum = w.reduce((a, b) => a + b, 0);
  let r = ri(state, 1, sum), acc = 0;
  for (let i = 0; i < w.length; i++) { acc += w[i]; if (r <= acc) return Math.max(0, max - i); }
  return 0;
}
function rarityRoll(state) {
  const r = rfloat(state);
  if (r < LOOT.rarity.unique) return 'unique';
  if (r < LOOT.rarity.unique + LOOT.rarity.rare) return 'rare';
  return null;
}
// Свойства редкого/уникального: редкое — 1, уникальное — 3 разных из пула своего слота
function attachProps(state, it) {
  const pool = (it.kind === 'weapon') ? ITEM_PROPS.weapon : ITEM_PROPS.gear;
  const want = it.rarity === 'unique' ? 3 : 1;
  const avail = pool.slice();
  for (let i = avail.length - 1; i > 0; i--) {   // тасовка Фишера–Йетса
    const j = ri(state, 0, i);
    const t = avail[i]; avail[i] = avail[j]; avail[j] = t;
  }
  it.props = avail.slice(0, Math.min(want, avail.length)).map(p => p.id);
  return it;
}
// Ролл редкости + плюса + свойств для одного предмета снаряжения
function applyLootRarity(state, it) {
  const rar = rarityRoll(state);
  it.rarity = rar;
  it.plus = plusRoll(state, rar);
  if (rar) attachProps(state, it);
  return it;
}
function rollLootItem(state, enemyTier, shift) {
  const tier = tierRoll(state, shift ? 1 : 0);
  const odds = LOOT.typeOdds;
  const r = rfloat(state);
  let kind;
  if (r < odds.potion) kind = 'potion';
  else if (r < odds.potion + odds.weapon) kind = 'weapon';
  else if (r < odds.potion + odds.weapon + odds.scroll) kind = 'scroll';
  else kind = 'gear';
  if (kind === 'potion') {
    const pool = Object.keys(POTIONS).filter(k => POTIONS[k].tier <= tier);
    const id = pool.length ? pool[ri(state, 0, pool.length - 1)] : 'heal';
    return newItem(state, 'potion', id, 0);
  }
  if (kind === 'weapon') {
    let pool = Object.keys(WEAPONS).filter(k => WEAPONS[k].tier <= tier);
    if (state.cls === 'sorcerer' && state.floor >= 16) {
      // гейт абсолютен: в tier-пуле нет классового оружия (tier-0 роля) — выдаём
      // сильнейший доступный посох; чародей 16+ не должен находить не-классовое оружие
      const sp2 = pool.filter(k => WEAPONS[k].spell);
      pool = sp2.length ? sp2
        : Object.keys(WEAPONS).filter(k => WEAPONS[k].spell).slice(0, 1);
    }
    const id = pool.length ? pool[ri(state, 0, pool.length - 1)] : 'dagger';
    return applyLootRarity(state, newItem(state, 'weapon', id, 0));
  }
  if (kind === 'scroll') {
    const pool = Object.keys(SCROLLS).filter(k => SCROLLS[k].tier <= tier);
    const id = pool.length ? pool[ri(state, 0, pool.length - 1)] : 'scrollcure';
    return newItem(state, 'scroll', id, 0);
  }
  const gr = rfloat(state);
  if (gr < 0.5) {
    // броня только тех категорий, которые персонаж носить умеет (профии + черты брони);
    // лёгкая броня есть у всех классов, поэтому пул никогда не пуст
    const pool = Object.keys(ARMORS).filter(k => ARMORS[k].tier <= tier && canWearArmor(state, k));
    const id = pool.length ? pool[ri(state, 0, pool.length - 1)] : 'leather';
    return applyLootRarity(state, newItem(state, 'armor', id, 0));
  }
  if (gr < 0.7) return applyLootRarity(state, newItem(state, 'shield', 'shield', 0));
  if (gr < 0.9) return applyLootRarity(state, newItem(state, 'cloak', 'cloak', 0));
  return applyLootRarity(state, newItem(state, 'ring', 'ringprot', 0));
}

// ─── действия героя в бою ───
function guardHeroTurn(state, evs) {
  if (state.phase !== 'combat') { evs.push({ t: 'err', msg: 'Сейчас не бой.' }); return false; }
  if (!isHeroTurn(state)) { evs.push({ t: 'err', msg: 'Сейчас не ваш ход.' }); return false; }
  if (state.fx.paralysis > 0 || state.fx.charm > 0) { evs.push({ t: 'err', msg: 'Вы не можете действовать.' }); return false; }
  return true;
}
function guardCast2Offer(state, evs) {
  if (!state.cast2Offered) return false;
  evs.push({ t: 'err', msg: 'Предложение второго заклинания висит: сотворите второе заклинание (1 очко колдовства) или завершите ход — отказ не тратит очко.' });
  return true;
}
function pickTarget(state, uid) {
  if (uid == null) {
    const cur = state.enemies.find(e => e.uid === state.target && e.alive);
    if (cur) return cur;
    return aliveEnemies(state)[0] || null;
  }
  return state.enemies.find(e => e.uid === uid && e.alive) || null;
}
// после действия героя: «Всплеск действий» оставляет ход, иначе — передача хода
function afterHeroAction(state, evs) {
  if (state.extraAction) {
    state.extraAction = false;
    lg(state, 'Всплеск действий: дополнительное действие!', 'sys');
    evs.push({ t: 'extraTurn' });
    return;
  }
  advanceTurn(state, evs);
}

// opts: {target, smite}
function playerAttack(state, opts) {
  opts = opts || {};
  const evs = [];
  if (!guardHeroTurn(state, evs)) return evs;
  if (guardCast2Offer(state, evs)) return evs;   // оффер второго заклинания — атака недоступна (v=20261215c)
  const e = pickTarget(state, opts.target);
  if (!e) { evs.push({ t: 'err', msg: 'Нет цели.' }); return evs; }
  state.target = e.uid;
  const attacks = featUnlocked(state, 'extraattack') ? 2 : 1;
  let hitOnce = false;
  for (let i = 0; i < attacks; i++) {
    if (!e.alive || state.phase !== 'combat') break;
    const r = heroAttackOnce(state, e, evs);
    if (r.hit) hitOnce = true;
  }
  if (hitOnce && opts.smite && state.cls === 'paladin' && !state.smitedThisTurn && e.alive
      && state.phase === 'combat') {
    const w = weaponOf(state);
    const wd = w ? WEAPONS[w.id] : null;
    const left = slotsLeft(state);
    const lvl = left.findIndex(x => x > 0);
    if (state.bonusUsed) {
      evs.push({ t: 'err', msg: 'Божественная кара не сработала: бонусное действие уже использовано.' });
    } else if (!wd || wd.ranged) {
      evs.push({ t: 'err', msg: 'Божественная кара не сработала: нужно оружие ближнего боя.' });
    } else if (lvl < 0) {
      evs.push({ t: 'err', msg: 'Божественная кара не сработала: все ячейки заклинаний истраты.' });
    } else {
      state.slotsUsed[lvl] += 1;
      state.bonusUsed = true;
      state.smitedThisTurn = true;
      const smiteExpr = (2 * (lvl + 1) + overLv(state)) + 'd8';   // свыше 5-го — +1d8/уровень
      const dmg = rollDice(state, smiteExpr);
      const smAb = castAbOf(state);   // кара — от заклинательной способности класса (унификация 2026-12-12)
      const wm = heroMod(state, smAb);
      const stotal = dmg.parts.reduce((a, b) => a + b, 0) + wm;
      evs.push({ t: 'smite', slot: lvl + 1, amt: stotal, target: e.uid });
      lg(state, state.name + ': БОЖЕСТВЕННАЯ КАРА! Ячейка ' + (lvl + 1) + '-го круга: ' +
        dieStr(smiteExpr, dmg.parts) + (wm ? ' ' + modStr(wm, ABIL_SHORT[smAb]) : '') +
        ' = ' + stotal + ' урона излучением.', 'crit');
      const alive = e.alive;
      applyDamageToEnemy(state, e, stotal, 'radiant', evs, {});
      if (alive && !aliveEnemies(state).length) { /* победа уже в applyDamage */ }
    }
  }
  if (state.phase === 'combat' && aliveEnemies(state).length) afterHeroAction(state, evs);
  return evs;
}

function healHero(state, amt, evs, note) {
  const before = state.hp;
  state.hp = Math.min(state.maxHp, state.hp + amt);
  const real = state.hp - before;
  evs.push({ t: 'heal', target: 'hero', amt: real, hp: state.hp, note: note || '' });
  lg(state, state.name + ': ' + (note ? note + ' — ' : '') + '+' + real + ' хитов.', 'heal');
}

// умения класса. opts: {amount} для возложения рук
function useAbility(state, id, opts) {
  opts = opts || {};
  const evs = [];
  if (!guardHeroTurn(state, evs)) return evs;
  if (guardCast2Offer(state, evs)) return evs;   // оффер висит — умения недоступны (v=20261215c)
  const L = state.level;
  switch (id) {
    case 'secondwind': {
      if (state.cls !== 'fighter' || !featUnlocked(state, 'secondwind')) return evs;
      if (!state.uses.secondwind) { evs.push({ t: 'err', msg: 'Второе дыхание уже использовано до привала.' }); return evs; }
      if (state.bonusUsed) { evs.push({ t: 'err', msg: 'Бонусное действие уже использовано.' }); return evs; }
      state.uses.secondwind = false; state.bonusUsed = true;
      const h = rollDice(state, '1d10');
      healHero(state, h.total + L, evs, 'Второе дыхание');
      // v=20261214p: бонусное действие НЕ заканчивает ход (как зелья v=p и бонус-заклинания
      // v=g) — afterHeroAction убран, основное действие остаётся (можно атаковать)
      break;
    }
    case 'flameblade': {
      if (state.cls !== 'fighter' || !featUnlocked(state, 'flameblade')) return evs;
      if (!state.uses.flameblade) { evs.push({ t: 'err', msg: 'Пламенный клинок: заряды кончились до привала.' }); return evs; }
      if (state.bonusUsed) { evs.push({ t: 'err', msg: 'Бонусное действие уже использовано.' }); return evs; }
      if (state.flameBlade) { evs.push({ t: 'err', msg: 'Оружие уже пылает.' }); return evs; }
      state.uses.flameblade -= 1; state.bonusUsed = true;
      state.flameBlade = true;
      const fbDice = 1 + Math.floor((L - 1) / 2);
      lg(state, state.name + ' воспламеняет оружие — Пламенный клинок: +' + fbDice + 'd4 огнём за попадание до конца боя!', 'sys');
      evs.push({ t: 'fxnote', target: 'hero', text: 'Пламенный клинок: +' + fbDice + 'd4' });
      break;
    }
    case 'actionsurge': {
      if (state.cls !== 'fighter' || !featUnlocked(state, 'actionsurge')) return evs;
      if (!state.uses.actionsurge) { evs.push({ t: 'err', msg: 'Всплеск действий уже использован до привала.' }); return evs; }
      state.uses.actionsurge = false;
      state.extraAction = true;
      lg(state, state.name + ' использует Всплеск действий — в этом ходу доступно ещё одно БЕСПЛАТНОЕ действие!', 'sys');
      evs.push({ t: 'fxnote', target: 'hero', text: 'Всплеск действий' });
      break;   // ход не переходит: первое действие после всплеска тоже бесплатно
    }
    case 'hide': {
      // v=20261215q: гейт по id фичи 'hide' (в data.js «ловкие действия» — две фичи,
      // зонтик 'cunning' удалён; иначе featUnlocked не находил бы фичу и умение молча гасло)
      if (state.cls !== 'rogue' || !featUnlocked(state, 'hide')) return evs;
      if (state.bonusUsed) { evs.push({ t: 'err', msg: 'Бонусное действие уже использовано.' }); return evs; }
      state.bonusUsed = true;
      state.fx.hidden = true;
      lg(state, state.name + ' растворяется в тенях — следующая атака с преимуществом.', 'sys');
      evs.push({ t: 'fxnote', target: 'hero', text: 'Спрятался: преимущество' });
      // v=20261214p: бонусное действие НЕ заканчивает ход — преимущество сработает на атаку
      // этого же хода (afterHeroAction убран)
      break;
    }
    case 'disengage': {
      // v=20261215q: гейт по id фичи 'disengage' (см. case 'hide' выше)
      if (state.cls !== 'rogue' || !featUnlocked(state, 'disengage')) return evs;
      if (state.bonusUsed) { evs.push({ t: 'err', msg: 'Бонусное действие уже использовано.' }); return evs; }
      state.bonusUsed = true;
      state.fx.reactor = 'disengage';
      lg(state, state.name + ' отступает — следующая атака врага по нему с помехой.', 'sys');
      evs.push({ t: 'fxnote', target: 'hero', text: 'Отступил: помеха врагам' });
      // v=20261214p: бонусное действие НЕ заканчивает ход (afterHeroAction убран)
      break;
    }
    case 'layonhands': {
      if (state.cls !== 'paladin') return evs;
      if (state.lolLeft <= 0) { evs.push({ t: 'err', msg: 'Запас Возложения рук пуст — нужен длинный отдых.' }); return evs; }
      const amt = Math.min(state.lolLeft, opts.amount || state.lolLeft);
      state.lolLeft -= amt;
      healHero(state, amt, evs, 'Возложение рук');
      afterHeroAction(state, evs);
      break;
    }
    case 'inspiration': {
      if (state.cls !== 'bard' || !featUnlocked(state, 'inspiration')) return evs;
      if (state.biLeft <= 0) { evs.push({ t: 'err', msg: 'Использования вдохновения кончились (восполняются длинным отдыхом).' }); return evs; }
      if (state.bonusUsed) { evs.push({ t: 'err', msg: 'Бонусное действие уже использовано.' }); return evs; }
      state.biLeft -= 1; state.bonusUsed = true;
      state.fx.biHeld = state.level >= 5 ? 'd8' : 'd6';
      lg(state, state.name + ' бросает кость вдохновения (' + state.fx.biHeld + ') на следующий бросок.', 'sys');
      evs.push({ t: 'fxnote', target: 'hero', text: 'Вдохновение: ' + state.fx.biHeld });
      if (featUnlocked(state, 'inspiringsong')) {
        const isH = rollDice(state, '1d4');
        healHero(state, isH.total + state.level + heroMod(state, 'cha'), evs, 'Вдохновляющая мелодия');
      }
      // v=20261214p: бонусное действие НЕ заканчивает ход — кость вдохновения сработает на
      // атаку/спасбросок этого же хода (afterHeroAction убран)
      break;
    }
    case 'quicken': {
      if (state.cls !== 'sorcerer' || !featUnlocked(state, 'quicken')) return evs;
      if (!state.uses.quicken) { evs.push({ t: 'err', msg: 'Ускоренное заклинание уже использовано до привала.' }); return evs; }
      state.uses.quicken = false;
      state.fx.quickenReady = true;
      lg(state, state.name + ' готовит Ускоренное заклинание: следующее заклинание 1-го круга — бонусным действием, ход не заканчивается.', 'sys');
      evs.push({ t: 'fxnote', target: 'hero', text: 'Ускоренное заклинание готово' });
      break;   // ход не переходит
    }
    case 'melt': {
      if (state.cls !== 'sorcerer' || !featUnlocked(state, 'fontmagic')) return evs;
      if (state.sorcPts < 2) { evs.push({ t: 'err', msg: 'Переплавка стоит 2 очка колдовства.' }); return evs; }
      const max1 = slotTable(state)[0] || 0;
      if (!max1 || state.slotsUsed[0] <= 0) {
        evs.push({ t: 'err', msg: 'Ячейки 1-го круга целы — переплавлять нечего.' });
        return evs;
      }
      state.sorcPts -= 2;
      state.slotsUsed[0] -= 1;
      lg(state, state.name + ' переплавляет 2 очка колдовства в ячейку 1-го круга.', 'sys');
      evs.push({ t: 'fxnote', target: 'hero', text: 'Переплавка: −2 очка → ячейка' });
      afterHeroAction(state, evs);
      break;
    }
    case 'recover': {
      if (!featUnlocked(state, 'recover')) return evs;
      if (state.recoverLeft <= 0) { evs.push({ t: 'err', msg: 'Медитация уже использована до привала.' }); return evs; }
      const cfg = RECOVER_CFG[state.cls] || { cha: false, slot: false, resetUses: false };
      state.recoverLeft -= 1;
      const mdDice = 1 + Math.floor((L - 1) / 2);
      const rh = rollDice(state, mdDice + 'd8');
      const ramt = rh.total + L + (cfg.cha ? heroMod(state, 'cha') : 0);
      const extras = [];
      if (cfg.slot) {   // маги возвращают одну потраченную ячейку (низший круг с тратой)
        for (let c = 0; c < 3; c++) {
          if (state.slotsUsed[c] > 0) { state.slotsUsed[c] -= 1; extras.push('ячейка ' + (c + 1) + '-го круга'); break; }
        }
      }
      if (cfg.resetUses) {   // воин сбрасывает траты Second Wind / Action Surge
        if (!state.uses.secondwind) { state.uses.secondwind = true; extras.push('Второе дыхание'); }
        if (!state.uses.actionsurge) { state.uses.actionsurge = true; extras.push('Всплеск действий'); }
      }
      healHero(state, ramt, evs, 'Медитация' + (mdDice > 1 ? ' ' + mdDice + 'd8' : ''));
      if (extras.length) lg(state, state.name + ' приходит в себя — восстановлены: ' + extras.join(', ') + '.', 'heal');
      afterHeroAction(state, evs);
      break;
    }
    default:
      evs.push({ t: 'err', msg: 'Неизвестное умение.' });
  }
  return evs;
}

function usePotion(state, uid) {
  const evs = [];
  const it = state.inv.find(i => i.uid === uid && i.kind === 'potion');
  if (!it) { evs.push({ t: 'err', msg: 'Зелья нет.' }); return evs; }
  if (state.phase === 'combat') {
    if (!guardHeroTurn(state, evs)) return evs;
    if (guardCast2Offer(state, evs)) return evs;   // оффер висит — зелья недоступны (v=20261215c)
    if (state.bonusUsed) { evs.push({ t: 'err', msg: 'Бонусное действие уже использовано (зелье — бонусное действие).' }); return evs; }
    state.bonusUsed = true;
  }
  state.inv.splice(state.inv.indexOf(it), 1);
  const p = POTIONS[it.id];
  const h = rollDice(state, p.heal);
  const sc = (p.perLv || 0) * (state.level - 1);   // v=p: усиление за уровень (детерминированно)
  h.total += sc;
  const im = heroMod(state, 'int');
  h.total += im;
  const flat = /([+-]\d+)$/.exec(p.heal);
  healHero(state, h.total, evs, p.name + ': ' + dieStr(p.heal, h.parts) +
    (flat ? ' ' + modStr(+flat[1], 'основа') : '') +
    (sc ? ' ' + modStr(sc, 'уровень') : '') +
    (im ? ' ' + modStr(im, ABIL_SHORT.int) : '') + ' = ' + h.total);
  return evs;
}

// свиток: в бою читается действием (вне боя — свободно), творит своё заклинание
// без ячеек и без знания класса; сгорает только при успешном прочтении
function useScroll(state, uid) {
  const it = state.inv.find(i => i.uid === uid && i.kind === 'scroll');
  if (!it) return [{ t: 'err', msg: 'Свитка нет.' }];
  const sc = SCROLLS[it.id];
  if (!sc || !SPELLS[sc.spell]) return [{ t: 'err', msg: 'Заклинание на свитке нечитаемо.' }];
  const evs = castSpell(state, sc.spell, { fromScroll: true, target: state.target });
  if (!evs.some(e => e.t === 'err')) {
    state.inv.splice(state.inv.indexOf(it), 1);
    lg(state, state.name + ': свиток рассыпается пеплом — заклинание прочитано!', 'sys');
  }
  return evs;
}

function fleeSuccess(state, evs, txt) {
  state.fleeStash = { room: state.room, enemies: state.enemies };
  state.room -= 1;                        // отход в предыдущий зал
  state.floor = floorOf(state.room);
  state.phase = 'explore';
  state.roomCleared = true;
  state.enemies = [];
  state.turnQueue = []; state.turnIdx = 0;
  state.fx.shieldBuff = 0;                // бой окончен — «Щит» гаснет
  state.flameBlade = false;               // «Пламенный клинок» гаснет при отступлении (v=20261215ab)
  state.fx.poison = 0; state.fx.curse = 0; state.fx.paralysis = 0; state.fx.charm = 0;
  state.roomType = 'combat';              // нейтральное убежище: без лута, фонтана и торговца
  state.roomCursed = false;               // убежище не проклято (проклятая комната — в stash)
  state.chestOpened = true; state.fountainUsed = true; state.merchant = null;
  evs.push({ t: 'fled', room: state.room });
  lg(state, txt, 'sys');
  lg(state, 'Твари не стали бежать в догонку — но при возвращении встретят вас снова: их раны не зажили.', 'info');
}

function flee(state) {
  const evs = [];
  if (!guardHeroTurn(state, evs)) return evs;
  if (guardCast2Offer(state, evs)) return evs;   // оффер висит — отступление недоступно (v=20261215c); до броска d20 — RNG не тратится
  if (state.section && state.section.active) {
    evs.push({ t: 'err', msg: 'Из секции нет выхода: коридор односторонний. Сражайтесь или используйте Талисман.' });
    return evs;
  }
  // в первой комнате отступать некуда — за спиной вход в склеп
  if (state.room <= 1) {
    evs.push({ t: 'err', msg: 'Отступать некуда: за спиной вход в склеп. Из первой комнаты сбежать нельзя.' });
    return evs;
  }
  const dc = 12;
  const roll = ri(state, 1, 20);
  const bonus = heroMod(state, 'dex');
  const total = roll + bonus;
  const ok = roll === 20 || total >= dc;
  evs.push({ t: 'fleeRoll', roll, bonus, total, dc, ok });
  if (ok) {
    fleeSuccess(state, evs, state.name + ' отступает в предыдущий зал (d20=' + roll +
      ' + ' + bonus + ' = ' + total + ' против СЛ ' + dc + ').');
  } else {
    lg(state, state.name + ': побег не удался (d20=' + roll + ' + ' + bonus + ' = ' + total + ' против СЛ ' + dc + ') — ход потерян!', 'bad');
    afterHeroAction(state, evs);
  }
  return evs;
}

function castTurnEnd(state, evs, sp) {
  const inFight = state.phase === 'combat' && aliveEnemies(state).length > 0;
  const realSpell = !sp || sp.lvl > 0;
  if (state.cast2Offered && state.cast2On === false) state.cast2Offered = false;
  if (inFight && realSpell && state.cls === 'sorcerer' && !state.cast2Spent && state.cast2On !== false) {
    if (state.cast2Offered) {          // это второе заклинание: тратим очко и заканчиваем ход
      state.cast2Offered = false;
      state.cast2Spent = true;
      state.sorcPts = (state.sorcPts || 0) - 1;
      lg(state, state.name + ': ⚡ второе заклинание — очко колдовства истрачено (осталось ' +
        state.sorcPts + ' из ' + (state.sorcPtsMax || 0) + ').', 'sys');
      evs.push({ t: 'cast2', left: state.sorcPts });
      afterHeroAction(state, evs);
      return;
    }
    if ((state.sorcPts || 0) > 0) {    // первое заклинание: ход жив — предлагаем второе за очко
      state.cast2Offered = true;
      lg(state, state.name + ': магия манит — второе заклинание в этом ходу за очко колдовства (осталось ' +
        state.sorcPts + '). Ход не закончен: сотворите второе или завершите ход.', 'sys');
      evs.push({ t: 'castOffer', left: state.sorcPts });
      return;                          // ход не переходит: герой действует ещё раз
    }
  }
  afterHeroAction(state, evs);
}

function endHeroTurn(state) {
  const evs = [];
  if (!guardHeroTurn(state, evs)) return evs;
  if (!state.cast2Offered) { evs.push({ t: 'err', msg: 'Сейчас завершать ход не нужно.' }); return evs; }
  state.cast2Offered = false;
  lg(state, state.name + ': ход завершён — второе заклинание не сотворено, очко колдовства сохранено (' +
    (state.sorcPts || 0) + ' из ' + (state.sorcPtsMax || 0) + ').', 'sys');
  afterHeroAction(state, evs);
  return evs;
}

function castSpell(state, spellId, opts) {
  opts = opts || {};
  const evs = [];
  const fromScroll = !!opts.fromScroll;
  // в бою нужно действие героя (свиток тоже тратит действие); вне боя свиток читается свободно
  if (!fromScroll || state.phase === 'combat') {
    if (!guardHeroTurn(state, evs)) return evs;
  }
  const sp = SPELLS[spellId];
  if (!sp) { evs.push({ t: 'err', msg: 'Нет такого заклинания.' }); return evs; }
  if (sp.lvl === 0 && state.cast2Offered) {
    evs.push({ t: 'err', msg: 'Заговор — не заклинание: вторым сотворите заклинание круга 1+ за очко колдовства или завершите ход — отказ не тратит очко.' });
    return evs;
  }
  const effAb = castAbOf(state);
  const castMod = heroMod(state, effAb);
  if (!fromScroll && !knownSpells(state).includes(spellId)) { evs.push({ t: 'err', msg: 'Это заклинание не известно вашему классу.' }); return evs; }
  // ускоренное заклинание: 1-й круг как бонусное действие, ход не заканчивается
  const quick = !fromScroll && state.fx.quickenReady && sp.lvl === 1;
  // бонусное действие: гейт ДО трат ячейки и заряда «Ускоренного заклинания» —
  // отклонённое бонусное действие не должно сжигать ресурсы (старый порядок жёг
  // ячейку до отказа; найден при переводе Щита на бонусное действие, v=20261213l)
  if ((sp.act === 'bonus' || quick) && state.bonusUsed) {
    evs.push({ t: 'err', msg: 'Бонусное действие уже использовано.' }); return evs;
  }
  let ptChains = null;
  if (sp.eff && sp.eff.mistyFlee) {
    if (state.section && state.section.active) { evs.push({ t: 'err', msg: 'Из секции нет выхода: коридор односторонний. Сражайтесь или используйте Талисман.' }); return evs; }
    if (state.room <= 1) { evs.push({ t: 'err', msg: 'Отступать некуда: за спиной вход в склеп. В первой комнате Туманный шаг не находит выхода.' }); return evs; }
  }
  if (sp.eff && sp.eff.enemyParalyze) {
    ptChains = pickTarget(state, opts.target);
    if (!ptChains || !ptChains.alive) { evs.push({ t: 'err', msg: 'Нет цели.' }); return evs; }
  }
  // ячейки (свиток ячейки не тратит): ПРОВЕРКА до выставления флагов — отказ по ячейкам
  // не должен сжигать бонусное действие / заряд «Ускоренного заклинания» (хвост v=20261214g:
  // старый порядок выставлял bonusUsed/quickenReady до проверки ячеек, и неудачный каст
  // без ячеек сжигал бонус на ход)
  let useAt = -1;
  if (sp.lvl > 0 && !fromScroll) {
    const circle = sp.lvl;
    if (circle > maxSlotCircle(state)) {
      evs.push({ t: 'err', msg: 'Нужны ячейки ' + circle + '-го круга (сейчас доступны до ' + maxSlotCircle(state) + '-го).' });
      return evs;
    }
    for (let c = circle; c <= maxSlotCircle(state); c++) {
      const max = slotTable(state)[c - 1] || 0;
      if (max - (state.slotsUsed[c - 1] || 0) > 0) { useAt = c - 1; break; }
    }
    if (useAt < 0) { evs.push({ t: 'err', msg: 'Ячейки ' + circle + '-го круга закончились.' }); return evs; }
  }
  if (quick) state.fx.quickenReady = false;
  if (sp.act === 'bonus' || quick) state.bonusUsed = true;
  if (useAt >= 0) {
    state.slotsUsed[useAt] += 1;
    evs.push({ t: 'slot', used: useAt + 1 });
  }
  // концентрация: новое концентрационное заклинание снимает старое
  if (sp.conc) {
    if (state.fx.concSpell && state.fx.concSpell !== spellId) {
      lg(state, state.name + ': концентрация (' + SPELLS[state.fx.concSpell].name + ') прервана.', 'info');
    }
    state.fx.concSpell = spellId;
    state.fx.concLeft = sp.conc;
    if (spellId === 'bless') state.fx.bless = sp.conc;
    if (spellId === 'divinefavor') state.fx.favor = sp.conc;
    if (spellId === 'shieldoffaith') state.fx.acSof = sp.conc;
    if (spellId === 'invisibility') state.fx.invis = sp.conc;
    if (spellId === 'flameshield') state.fx.fireShield = sp.conc;
  }
  if (spellId === 'flameshield') {
    lg(state, state.name + ': Огненный щит — пламя опоясывает вас: сопротивление холодом, враги в ближнем бою получают 2d6 огнём.', 'sys');
    evs.push({ t: 'fxnote', target: 'hero', text: 'Огненный щит', sid: 'flameshield' });
  }
  if (spellId === 'shield') {
    state.fx.shieldBuff = 1;
    lg(state, state.name + ': Щит — иллюзорный барьер опоясывает вас, +2 к КД до конца боя.', 'sys');
    evs.push({ t: 'fxnote', target: 'hero', text: 'Щит +2 КД', sid: 'shield' });
    if (quick) evs.push({ t: 'extraTurn' });
    return evs;
  }
  if (spellId === 'mirrorimage') {
    state.fx.images = 3;
    lg(state, state.name + ': Отражения — три двойника кружат вокруг вас.', 'sys');
    evs.push({ t: 'fxnote', target: 'hero', text: 'Отражения ×3', sid: 'mirrorimage' });
  }
  if (sp.eff && sp.eff.mistyFlee) {
    lg(state, state.name + ': Туманный шаг — мир складывается серебристым туманом, и герой уже за спиной врагов (побег гарантирован, без проверки).', 'sys');
    fleeSuccess(state, evs);
    return evs;
  }
  if (sp.eff && sp.eff.enemyParalyze) {
    ptChains.paralyzed = sp.eff.enemyParalyze;
    lg(state, sp.name + ': ' + ptChains.name + ' скован тенями — парализован, теряет следующий ход.', 'sys');
    evs.push({ t: 'fxnote', target: ptChains.uid, text: 'Оковы', sid: spellId });
    castTurnEnd(state, evs, sp);
    return evs;
  }
  // лечение себе (свыше 5-го уровня — +1 кубик лечения за уровень)
  if (sp.heal) {
    const m = /@(\w+)/.exec(sp.heal);
    const baseExpr = scaleDie(sp.heal.replace(/[+-]?@\w+/, ''), overLv(state));
    const h = rollDice(state, baseExpr);
    const ab = fromScroll ? effAb : (m ? m[1] : null);   // свиток — от заклинательной способности читающего
    const hm = ab ? heroMod(state, ab) : 0;
    h.total += hm;
    const flat = /([+-]\d+)$/.exec(baseExpr);
    healHero(state, h.total, evs, sp.name + ': ' + dieStr(baseExpr, h.parts) +
      (flat ? ' ' + modStr(+flat[1], 'основа') : '') +
      (hm ? ' ' + modStr(hm, ABIL_SHORT[ab]) : '') + ' = ' + h.total);
    if (quick) { evs.push({ t: 'extraTurn' }); return evs; }
    if (sp.act !== 'bonus') castTurnEnd(state, evs, sp);
    return evs;
  }
  // атака/спасбросок по врагам
  const targets = sp.target === 'allEnemies'
    ? aliveEnemies(state)
    : [pickTarget(state, opts.target)].filter(Boolean);
  if (!targets.length) { evs.push({ t: 'err', msg: 'Нет цели.' }); return evs; }
  const sDmg = sp.dmg ? scaleDie(sp.dmg.d, overLv(state)) : null;   // свыше 5-го — +1 кубик урона за уровень
  if (opts.overchannel && state.cls === 'sorcerer' && sp.dmg && state.sorcPts > 0) {
    const spend = Math.min(opts.overchannel, state.sorcPts);
    state.sorcPts -= spend;
    const oc = rollDice(state, spend + 'd6');
    targets.forEach(e => { e.ocBonus = oc.total; });
    evs.push({ t: 'overchannel', amt: oc.total, pts: spend });
    lg(state, state.name + ': Перегрузка — −' + spend + ' очк. колдовства: ' + dieStr(spend + 'd6', oc.parts) +
      ' = ' + oc.total + ' силового урона заклинанию.', 'sys');
  }
  for (const e of targets) {
    if (!e.alive) continue;
    if (sp.attack) {
      let bonus = spellAtkBonus(state);
      const parts = [];
      if (state.fx.bless > 0) { const b = ri(state, 1, 4); bonus += b; parts.push('благословение +' + b); }
      const adv = !!(state.fx.advNext || state.fx.hidden || e.advOn > 0);
      const r1 = ri(state, 1, 20), r2 = ri(state, 1, 20);
      const roll = adv ? Math.max(r1, r2) : r1;
      const diceTxt = adv ? roll + '/' + (roll === r1 ? r2 : r1) + ' (преимущество)' : String(r1);
      const total = roll + bonus;
      state.fx.advNext = false; state.fx.hidden = false;
      const crit = roll === 20, miss = roll === 1;
      const hit = !miss && (crit || total >= e.ac);
      // sid/first — для анимаций в ui.js (fx.js): стиль заклинания и «первая ли цель
      // по всем» для AoE-взрыва. Поля аддитивные, бросков не добавляют — RNG-потоки целы
      evs.push({ t: 'atk', who: 'hero', spell: sp.name, sid: spellId, first: e === targets[0],
        target: e.uid, roll, bonus, parts,
        total, ac: e.ac, res: miss ? 'miss' : crit ? 'crit' : hit ? 'hit' : 'miss' });
      if (!hit) {
        lg(state, state.name + ': ' + sp.name + ' → ' + e.name + ': d20=' + diceTxt + ' + ' + bonus + ' = ' + total +
          ' vs КД ' + e.ac + ' — мимо.', 'miss');
        continue;
      }
      let dmg = rollDice(state, sDmg);
      if (crit) { const x2 = rollDice(state, sDmg); dmg.parts = dmg.parts.concat(x2.parts); }
      let total2 = dmg.parts.reduce((a, b) => a + b, 0) + castMod;
      const segs = [dieStr(sDmg, dmg.parts) + (crit ? ' (крит ×2)' : '')];
      if (castMod) segs.push(modStr(castMod, ABIL_SHORT[effAb]));
      if (e.ocBonus) { total2 += e.ocBonus; segs.push(modStr(e.ocBonus, 'перегрузка')); e.ocBonus = 0; }
      lg(state, state.name + ': ' + sp.name + ' → ' + e.name +
        ': d20=' + diceTxt + ' + ' + bonus + ' = ' + total + ' vs КД ' + e.ac + ' — ' +
        (crit ? 'критическое попадание!' : 'попадание!') +
        ' Урон: ' + segs.join(' ') + ' = ' + total2 + ' ' + (DMG_RU[sp.dmg.t] || sp.dmg.t),
        crit ? 'crit' : 'dmg');
      state.dmgDealt += total2;
      applyDamageToEnemy(state, e, total2, sp.dmg.t, evs, { crit, fromWeapon: false });
    } else if (sp.save) {
      const dc = spellDC(state);
      const ok = enemySaveRoll(state, e, sp.save.ab, dc, evs);
      let dmg = 0;
      if (sp.dmg) {
        const r = rollDice(state, sDmg);
        const base = r.total + castMod;
        dmg = ok && sp.save.half ? Math.floor(base / 2) : base;
        let calc = dieStr(sDmg, r.parts) + (castMod ? ' ' + modStr(castMod, ABIL_SHORT[effAb]) : '') +
          ' = ' + base + (ok && sp.save.half ? ' → половина: ' + dmg : '');
        if (e.ocBonus) { dmg += e.ocBonus; calc += ' + ' + e.ocBonus + ' (перегрузка) = ' + dmg; e.ocBonus = 0; }
        evs.push({ t: 'spellDmg', uid: e.uid, amt: dmg, dtype: sp.dmg.t, saved: ok,
          sid: spellId, first: e === targets[0] });
        lg(state, state.name + ': ' + sp.name + ' → ' + e.name + ': спасбросок ' +
          (ok ? 'удачный (половина)' : 'провален') + ' — ' + calc + ' ' + (DMG_RU[sp.dmg.t] || sp.dmg.t),
          ok ? 'info' : 'dmg');
        if (dmg > 0) { state.dmgDealt += dmg; applyDamageToEnemy(state, e, dmg, sp.dmg.t, evs, { saved: ok }); }
      } else {
        lg(state, state.name + ': ' + sp.name + ' → ' + e.name + ': спасбросок ' + (ok ? 'удачный' : 'провален') + '.', ok ? 'info' : 'sys');
      }
    }
    // эффекты по цели
    if (sp.eff && e.alive) {
      if (sp.eff.enemyDisadvNext && !e.disadNext) {
        e.disadNext = 1;
        lg(state, e.name + ': следующая атака — с помехой.', 'info');
        evs.push({ t: 'fxnote', target: e.uid, text: 'Помеха' });
      }
      if (sp.eff.enemyAdv) {
        e.advOn = sp.eff.enemyAdv;
        lg(state, e.name + ' озарён: атаки по нему с преимуществом (' + sp.eff.enemyAdv + ' раундов).', 'info');
        evs.push({ t: 'fxnote', target: e.uid, text: 'Озарён' });
      }
    }
  }
  if (state.phase === 'combat' && aliveEnemies(state).length) {
    if (quick) {
      lg(state, state.name + ': Ускоренное заклинание сотворено — действие ещё доступно!', 'sys');
      evs.push({ t: 'extraTurn' });
    } else {
      castTurnEnd(state, evs, sp);
    }
  }
  return evs;
}

// ─── ИИ врагов ───
function enemyTurn(state) {
  const evs = [];
  if (state.phase !== 'combat') return evs;
  const cur = currentTurn(state);
  if (!cur || cur.who === 'hero') return evs;
  const e = state.enemies.find(x => x.uid === cur.who);
  if (!e || !e.alive) { advanceTurn(state, evs); return evs; }
  if (e.paralyzed > 0) {
    e.paralyzed -= 1;
    lg(state, e.name + ' скован оковами Бездны — парализован, теряет ход!', 'sys');
    advanceTurn(state, evs);
    return evs;
  }
  const base = ENEMIES[e.id];
  const sp = base.special || [];
  evs.push({ t: 'enemyAct', uid: e.uid, name: e.name });

  let acted = false;
  if (e.caster && e.spell) {
    const s = e.spell;
    acted = true;
    lg(state, e.name + ' плетёт заклинание Бездны — «' + s.name + '»!', 'bad');
    evs.push({ t: 'fxnote', target: e.uid, text: s.name });
    const ok = heroSaveRoll(state, s.save, s.dc, evs, s.name, hasFeat(state, 'mage_slayer'));
    const r = rollDice(state, s.dice);
    const base = ok ? Math.floor(r.total / 2) : r.total;
    const dmg = Math.max(1, base);
    // v=20261214j (правда лога): в ветке успеха число выводилось ДВАЖДЫ («половина при спасе: 55» при реальных 5)
    lg(state, s.name + ': ' + dieStr(s.dice, r.parts) + ' = ' + r.total +
      (ok ? ' → половина при спасе: ' : ' → ') + dmg +
      ' ' + (DMG_RU[s.t] || s.t) + ' урона.', ok ? 'dmg' : 'crit');
    evs.push({ t: 'spellDmg', uid: 'hero', amt: dmg, dtype: s.t, saved: ok, sid: 'abyss', from: e.uid });
    applyDamageToHero(state, dmg, s.t, evs, { note: s.name, saved: ok });
    const sp2src = (state.floor >= 6 && state.floor <= 13 && !e.boss && state.phase === 'combat')
      ? ABYSS_SPELLS[ri(state, 0, ABYSS_SPELLS.length - 1)] : null;
    // v3.1: DC/dice — те же формулы, что в spawnEnemy (записи ABYSS_SPELLS содержат только
    // name/t/save — прямая ссылка роняла rollDice(null); в полосе f>=6 ветка f<=1/f===2 мертва):
    const sp2 = sp2src ? { name: sp2src.name, t: sp2src.t, save: sp2src.save,
      dc: Math.min(19, 11 + Math.floor(state.floor / 5)),
      dice: Math.min(20, 2 + 2 * Math.floor(state.floor / 3)) + 'd6' } : null;
    if (sp2) {
      lg(state, e.name + ' сплетает ВТОРОЕ заклинание Бездны — «' + sp2.name + '»!', 'bad');
      evs.push({ t: 'fxnote', target: e.uid, text: sp2.name });
      const ok2 = heroSaveRoll(state, sp2.save, sp2.dc, evs, sp2.name, hasFeat(state, 'mage_slayer'));
      const r2 = rollDice(state, sp2.dice);
      const dmg2 = Math.max(1, ok2 ? Math.floor(r2.total / 2) : r2.total);
      lg(state, sp2.name + ': ' + dieStr(sp2.dice, r2.parts) + ' = ' + r2.total +
        (ok2 ? ' → половина при спасе: ' : ' → ') + dmg2 +
        ' ' + (DMG_RU[sp2.t] || sp2.t) + ' урона.', ok2 ? 'dmg' : 'crit');
      evs.push({ t: 'spellDmg', uid: 'hero', amt: dmg2, dtype: sp2.t, saved: ok2, sid: 'abyss', from: e.uid });
      applyDamageToHero(state, dmg2, sp2.t, evs, { note: sp2.name, saved: ok2 });
    }
  }
  for (const s of sp) {
    if (acted) break;   // кастер уже потратил ход (v-k) — карточные спецприёмы не срабатывают
    // обездвиживание уже сработало в этом бою (ccLock) — CC-спецы бессмысленны, пропускаем
    if (CC_ONLY_SPECIALS[s.type] && state.fx.ccLock) continue;
    if (s.type === 'song' && !e.songUsed && rfloat(state) < 0.6) {
      e.songUsed = true;
      acted = true;
      lg(state, e.name + ' поёт завораживающую песню!', 'bad');
      evs.push({ t: 'fxnote', target: e.uid, text: s.name });
      const ok = heroSaveRoll(state, s.save, s.dc, evs, s.name, hasFeat(state, 'mage_slayer'));
      if (!ok && applyHeroCC(state, 'charm', evs)) {
        lg(state, state.name + ' очарован(а) песней и пропускает следующий ход!', 'bad');
        evs.push({ t: 'status', target: 'hero', name: 'Очарован' });
      }
      break;
    }
    if (s.type === 'gaze' && e.gazeCd <= 0) {
      e.gazeCd = s.cd;
      acted = true;
      lg(state, e.name + ' устремляет каменный взгляд прямо на вас!', 'bad');
      evs.push({ t: 'fxnote', target: e.uid, text: s.name });
      const ok = heroSaveRoll(state, s.save, s.dc, evs, s.name, hasFeat(state, 'mage_slayer'));
      if (!ok) {
        if (applyHeroCC(state, 'paralysis', evs)) {
          lg(state, 'Взгляд сковывает вас — вы замираете на ход!', 'bad');
          evs.push({ t: 'status', target: 'hero', name: 'Скован взглядом' });
        }
      } else {
        lg(state, 'Взгляд скользит — камень вас не берёт.', 'info');
      }
      break;
    }
    if (s.type === 'cry' && e.breathCd <= 0) {
      // Ошеломляющий крик (врок, забестиарий 2026-12-13): перезарядка 5–6 через общий
      // счётчик breathCd; спасбросок ТЕЛ или скован (гейт applyHeroCC — раз за бой)
      acted = true;
      const rc = s.recharge || [5, 6];
      e.breathCd = ri(state, rc[0], rc[1]);
      lg(state, e.name + ' издаёт ошеломляющий крик!', 'bad');
      evs.push({ t: 'fxnote', target: e.uid, text: s.name });
      const ok = heroSaveRoll(state, s.save, s.dc, evs, s.name, hasFeat(state, 'mage_slayer'));
      if (!ok && applyHeroCC(state, 'paralysis', evs)) {
        lg(state, 'Крик сковывает вас — вы замираете на ход!', 'bad');
        evs.push({ t: 'status', target: 'hero', name: 'Ошеломляющий крик' });
      } else if (ok) {
        lg(state, 'Вы зажали уши — крик прошёл мимо.', 'info');
      }
      break;
    }
    if (s.type === 'dirtytrick' && e.breathCd <= 0) {
      // «Гадкий трюк» Эрика Пенисова: перезарядка через общий счётчик breathCd
      // (у Эрика единственный special — счётчик не конфликтует)
      acted = true;
      const rc = s.recharge || [5, 6];
      e.breathCd = ri(state, rc[0], rc[1]);
      lg(state, e.name + ' сыплет костяную пыль из рукава — «Гадкий трюк»!', 'bad');
      evs.push({ t: 'fxnote', target: e.uid, text: s.name });
      const ok = heroSaveRoll(state, s.save, s.dc, evs, s.name, hasFeat(state, 'mage_slayer'));
      if (!ok && applyHeroCC(state, 'paralysis', evs)) {
        lg(state, 'Гадкий трюк сковывает вас — вы замираете на ход!', 'bad');
        evs.push({ t: 'status', target: 'hero', name: 'Гадкий трюк' });
      } else if (ok) {
        lg(state, 'Вы отвернулись в сторону — пыль прошла мимо глаз.', 'info');
      }
      break;
    }
    if (s.type === 'breath' && e.breathCd <= 0) {
      acted = true;
      const rc = s.recharge || [5, 6];
      e.breathCd = ri(state, rc[0], rc[1]);
      lg(state, e.name + ' раскрывает пасть — ' + s.name + '!', 'bad');
      evs.push({ t: 'fxnote', target: e.uid, text: s.name });
      const ok = heroSaveRoll(state, s.save, s.dc, evs, s.name, hasFeat(state, 'mage_slayer'));
      const r = rollDice(state, s.dmg);
      const dmg = soloDmg(ok ? Math.floor(r.total / 2) : r.total, state, e.boss);
      lg(state, s.name + ': ' + dieStr(s.dmg, r.parts) + ' = ' + r.total +
        (ok ? ' → половина: ' + Math.floor(r.total / 2) : '') + ', сольно ×' + soloDmgFor(state, e.boss) + ' → ' + dmg +
        ' ' + (DMG_RU[s.t] || s.t) + ' урона.', ok ? 'dmg' : 'crit');
      evs.push({ t: 'spellDmg', uid: 'hero', amt: dmg, dtype: s.t, saved: ok });
      applyDamageToHero(state, dmg, s.t, evs, { note: s.name, saved: ok });
      // Высасывание жизни (Рыцарь смерти, забестиарий 2026-12-13): враг лечится
      // на половину нанесённого урона (healSelf в карточке особого)
      if (s.healSelf && e.alive && e.hp < e.maxHp) {
        const heal = Math.max(1, Math.floor(dmg / 2));
        e.hp = Math.min(e.maxHp, e.hp + heal);
        evs.push({ t: 'heal', target: e.uid, amt: heal, hp: e.hp, note: 'высасывание жизни' });   // v=20261216a: hp для бара
        lg(state, e.name + ' втягивает вашу боль: +' + heal + ' хитов.', 'info');
      }
      break;
    }
  }
  if (!acted) {
    const atkList = base.attacks;
    const atk = atkList[ri(state, 0, atkList.length - 1)];
    const count = atk.count || 1;
    for (let i = 0; i < count; i++) {
      if (state.phase !== 'combat') break;
      enemyAttackOnce(state, e, atk, evs);
    }
    if (state.phase === 'combat' && state.floor >= 6 && state.floor <= 13 &&
        !e.boss && !e.mini && e.id !== 'eric_pinsow' && !CLASS_ENEMY_IDS[e.id]) enemyAttackOnce(state, e, atk, evs);
  }
  if (state.phase === 'combat') advanceTurn(state, evs);
  return evs;
}

function enemyAttackOnce(state, e, atk, evs) {
  const base = ENEMIES[e.id];
  let bonus = atk.bonus + (e.curse ? e.curse.atk : 0) + (e.atkAdd || 0);   // Кровавое проклятие +2; этажное усиление (аудит 2026-12-13)
  bonus += Math.max(0, (state.adaptAC != null ? state.adaptAC : adaptACBase(state)) - ENEMY_ADAPT_K - bonus);
  // условия атаки
  let adv = false, dis = false;
  if (base.pack && aliveEnemies(state).some(x => x.alive && x.uid !== e.uid)) adv = true;
  if (state.fx.invis > 0) dis = true;
  if (state.fx.reactor === 'disengage') dis = true;
  if (e.disadNext > 0) dis = true;
  const r1 = ri(state, 1, 20), r2 = ri(state, 1, 20);
  let roll = r1;
  // v=20261214j (правда лога): при adv/dis в лог — оба d20 с пометкой; при обычном вражеском
  // ударе второй кубик механически не используется — в лог один (поток ri() не тронут)
  let diceTxt = String(r1);
  if (adv && !dis) { roll = Math.max(r1, r2); diceTxt = roll + '/' + (roll === r1 ? r2 : r1) + ' (преимущество)'; }
  else if (dis && !adv) { roll = Math.min(r1, r2); diceTxt = roll + '/' + (roll === r1 ? r2 : r1) + ' (помеха)'; }
  // Везучий полурослик (Эрик Пенисов): натуральную 1 перебрасывает — раз за бой,
  // когда нет преимущества/помехи (иначе минимальный бросок всё равно остался бы)
  if (base.lucky && roll === 1 && !adv && !dis && !e.luckyUsed) {
    e.luckyUsed = true;
    roll = ri(state, 1, 20);
    diceTxt = '1 → ' + roll;
    lg(state, e.name + ': Везучий полурослик — удача перебрасывает промах! d20=1 → ' + roll + '.', 'info');
  }
  // Колкое слово барда (автореакция, раз в раунд): −1d4 к броску атаки
  let cw = 0;
  if (state.cls === 'bard' && featUnlocked(state, 'cuttingwords') && !state.fx.cwUsed && roll > 1) {
    cw = ri(state, 1, 4);
    state.fx.cwUsed = true;
    evs.push({ t: 'react', name: 'Колкое слово', amt: -cw });
    lg(state, 'Колкое слово: ' + state.name + ' бросает язвительный комментарий — −' + cw + ' к броску атаки!', 'sys');
  }
  const totalAdj = roll + bonus - cw;
  const ac = heroAC(state);
  const crit = roll === 20, missNat = roll === 1;
  let hit = !missNat && (crit || totalAdj >= ac);
  // Отражения (шанс 1/3)
  if (hit && state.fx.images > 0 && ri(state, 1, 3) === 1) {
    state.fx.images -= 1;
    hit = false;
    evs.push({ t: 'react', name: 'Отражение' });
    lg(state, 'Удар проходит сквозь иллюзорного двойника (осталось: ' + state.fx.images + ').', 'sys');
  }
  evs.push({ t: 'eatk', uid: e.uid, name: e.name, attack: atk.name, roll, cw, bonus,
    total: totalAdj, ac, res: missNat ? 'miss' : crit ? 'crit' : hit ? 'hit' : 'miss',
    ranged: !!atk.ranged });
  if (!hit) {
    lg(state, e.name + ' (' + atk.name + '): d20=' + diceTxt + (cw ? ' −' + cw + ' (колкое слово)' : '') +
      ' + ' + bonus + ' = ' + totalAdj + ' vs КД ' + ac +
      (missNat ? ' — натуральная единица!' : ' — мимо!'), 'miss');
    return;
  }
  // урон врага: кубики (крит удваивает кубики) + модификатор из карточки (применяется один раз,
  // как в 5e) + усиление этажа; в хронике — полный расчёт с сольной поправкой
  let dmg = rollDice(state, atk.dmg);
  const diceVals = dmg.parts.slice();
  const statAdd = dmg.total - diceVals.reduce((a, b) => a + b, 0);
  let diceSum = diceVals.reduce((a, b) => a + b, 0);
  let amt = diceSum + statAdd + e.dmgAdd + (e.curse ? e.curse.dmg : 0);
  if (crit) {
    const x2 = rollDice(state, atk.dmg);
    for (const v of x2.parts) diceVals.push(v);
    diceSum = diceVals.reduce((a, b) => a + b, 0);
    amt = diceSum + statAdd + e.dmgAdd + (e.curse ? e.curse.dmg : 0);
  }
  const segs = [dieStr(atk.dmg, diceVals) + (crit ? ' (крит ×2)' : '')];
  if (statAdd) segs.push(modStr(statAdd, 'модификатор'));
  if (e.dmgAdd) segs.push(modStr(e.dmgAdd, 'усиление этажа'));
  if (e.curse) segs.push(modStr(e.curse.dmg, 'кровавое проклятие'));
  const preSolo = amt;
  amt = soloDmg(amt, state, e.boss);
  lg(state, e.name + ' (' + atk.name + '): d20=' + diceTxt + (cw ? ' −' + cw + ' (колкое слово)' : '') +
    ' + ' + bonus + ' = ' + totalAdj + ' vs КД ' + ac + ' — ' +
    (crit ? 'критическое попадание!' : 'попадание!') + ' → ' + state.name + ': ' +
    segs.join(' ') + ' = ' + preSolo + ', сольно ×' + soloDmgFor(state, e.boss) + ' → ' + amt +
    ' ' + (DMG_RU[atk.t] || atk.t) + ' урона.', crit ? 'crit' : 'dmg');
  applyDamageToHero(state, amt, atk.t, evs, { crit, attack: true });
  // доп. кубики при попадании (atk.extra — «Засада» Эрика Пенисова): отдельные кости,
  // сольная поправка, крит их не удваивает (игровое упрощение)
  if (state.phase === 'combat' && atk.extra) {
    const ex = rollDice(state, atk.extra.d);
    const xt = soloDmg(ex.total, state, e.boss);
    lg(state, (atk.extra.note || 'Засада') + ': ' + dieStr(atk.extra.d, ex.parts) + ' = ' + ex.total +
      ', сольно ×' + soloDmgFor(state, e.boss) + ' → ещё ' + xt + ' ' + (DMG_RU[atk.extra.t] || atk.extra.t) + ' урона!', 'bad');
    evs.push({ t: 'dmg', target: 'hero', amt: xt, dtype: atk.extra.t });
    applyDamageToHero(state, xt, atk.extra.t, evs, { attack: true });
  }
  // эффекты при попадании
  if (state.phase === 'combat' && atk.onHit) {
    const oh = atk.onHit;
    if (oh.save) {
      const ok = heroSaveRoll(state, oh.save.ab, oh.save.dc, evs, atk.name, hasFeat(state, 'mage_slayer'));
      if (!ok) {
        if (oh.extra) {
          const pr = rollDice(state, oh.extra.d);
          const xt = soloDmg(pr.total, state, e.boss);
          lg(state, 'Яд жалит: ' + dieStr(oh.extra.d, pr.parts) + ' = ' + pr.total +
            ', сольно ×' + soloDmgFor(state, e.boss) + ' → ещё ' + xt + ' урона ядом!', 'bad');
          evs.push({ t: 'dmg', target: 'hero', amt: xt, dtype: oh.extra.t });
          state.hp -= xt;
          state.curseDmg = (state.curseDmg || 0) + xt;   // яд тоже боль (Кровавое проклятие)
          if (state.hp <= 0) { heroDies(state, evs, 'от яда'); return; }
        }
        if (oh.effect === 'paralysis') {
          if (applyHeroCC(state, 'paralysis', evs)) {
            lg(state, state.name + ' парализован(а) на ход!', 'bad');
            evs.push({ t: 'status', target: 'hero', name: 'Паралич' });
          }
        }
        if (oh.effect === 'poisoned') {
          state.fx.poison = oh.dur || 2;
          lg(state, state.name + ' отравлен(а): −2 к атакам на ' + (oh.dur || 2) + ' ходов.', 'bad');
          evs.push({ t: 'status', target: 'hero', name: 'Яд' });
        }
        if (oh.effect === 'curse') {
          state.fx.curse = oh.dur || 10;
          lg(state, (oh.cname || 'Проклятие гнили') + ': −2 к атакам и спасброскам на 1 минуту!', 'bad');
          evs.push({ t: 'status', target: 'hero', name: 'Проклятие' });
        }
      }
    }
  }
  if (state.phase === 'combat' && !atk.ranged && hasProp(state, 'spikes')) {
    const sk = rollDice(state, '1d4');
    lg(state, 'Шипы: ' + e.name + ' утыкается в броню — ' + sk.total + ' урона огнём!', 'sys');
    applyDamageToEnemy(state, e, sk.total, 'fire', evs, {});
  }
  // «Огненный щит» (v-g, заклинание барда): враг, ПОПАВШИЙ по герою в ближнем бою,
  // получает 2d6 огнём (дальнобойные атаки реталь не получают; блок достижим только
  // при попадании — промах уходит в return выше)
  if (state.phase === 'combat' && !atk.ranged && e.alive && state.fx.fireShield > 0) {
    const fs = rollDice(state, '2d6');
    lg(state, 'Огненный щит: пламя опаливает ' + e.name + ' — ' + fs.total + ' урона огнём!', 'sys');
    applyDamageToEnemy(state, e, fs.total, 'fire', evs, {});
  }
}

function applyDamageToHero(state, amt, dtype, evs, opts) {
  opts = opts || {};
  // черта «Стойкий к стихиям»: сопротивление урону огнём и холодом
  if ((dtype === 'fire' || dtype === 'cold') && hasFeat(state, 'elemental_tough') && amt > 0) {
    const before = amt;
    amt = Math.ceil(amt / 2);
    lg(state, 'Стойкий к стихиям: ' + before + ' → ' + amt + ' (стихийный урон вдвое слабее).', 'sys');
  }
  // «Огненный щит» (v-g): сопротивление уроном холодом. Со «Стойким к стихиям» НЕ
  // складывается — резист один (если черта взята, срабатывает она; иначе щит)
  if (dtype === 'cold' && state.fx.fireShield > 0 && amt > 0 && !hasFeat(state, 'elemental_tough')) {
    const before = amt;
    amt = Math.ceil(amt / 2);
    lg(state, 'Огненный щит: ' + before + ' → ' + amt + ' (пламя гасит холод вдвое).', 'sys');
  }
  if (state.cls === 'rogue' && featUnlocked(state, 'uncanny') && !state.fx.ucUsed && amt > 0 && opts.attack) {
    state.fx.ucUsed = true;
    const before = amt;
    amt = Math.floor(amt / 2);
    evs.push({ t: 'react', name: 'Невероятный уклон' });
    // v=20261214j (правда лога): цифры как у двух стихийных резистов («было → стало»)
    lg(state, 'Невероятный уклон: ' + state.name + ' смягчает удар — ' + before + ' → ' + amt + ' урона.', 'sys');
  }
  state.hp -= amt;
  state.curseDmg = (state.curseDmg || 0) + amt;   // учёт боли для «лёгкости» (Кровавое проклятие)
  // v=20261215r: hp — промежуточное значение после этого удара (бар героя во время
  // проигрывания: state к моменту плеера уже финален — несколько атак врага подряд)
  evs.push({ t: 'dmg', target: 'hero', amt, dtype, crit: !!opts.crit, saved: !!opts.saved, hp: state.hp });
  if (state.hp <= 0) heroDies(state, evs, opts.note || '');
}
function heroDies(state, evs, cause) {
  if (tryTalismanRevive(state, evs)) return;   // Талисман бессмертия: воскрешение вместо смерти
  state.hp = 0;
  state.phase = 'dead';
  state.deathCause = cause || 'в бою';
  evs.push({ t: 'dead', cause: cause || '' });
  lg(state, state.name + ' пал(а) на этаже «' + floorData(state.floor).name + '», комната ' + roomInFloor(state.room) + '.', 'bad');
}

function shopGoldRef(level) {
  const c = LOOT.shopGoldCurve;
  if (level <= c[0][0]) return c[0][1];
  for (let i = 1; i < c.length; i++) {
    if (level <= c[i][0]) {
      const l0 = c[i - 1][0], g0 = c[i - 1][1], l1 = c[i][0], g1 = c[i][1];
      return Math.round(g0 + (g1 - g0) * (level - l0) / (l1 - l0));
    }
  }
  return c[c.length - 1][1];
}
function shopGearPrice(state, base, plus, rarity) {
  const mult = rarity === 'unique' ? LOOT.shopUniqueMult : rarity === 'rare' ? LOOT.shopRareMult : 1;
  const share = state.level >= 8 ? LOOT.shopGoldShareHi : LOOT.shopGoldShare;
  const unit = Math.max(5, Math.round((shopGoldRef(state.level) * share - 10) /
    Math.max(1, plusMaxFor(state.level)) / 5) * 5);
  const raw = (base + plus * unit) * mult;
  return Math.max(1, Math.round(raw / 5) * 5);
}
function shopGearItem(state, kind, id, base) {
  const rar = rarityRoll(state);                       // тот же шанс, что у дропа с врагов
  let plus = plusMaxFor(state.level) + (rar ? (LOOT.rarityBonus[rar] || 0) : 0);
  if (rfloat(state) < LOOT.shopDowngrade) plus = Math.max(0, plus - 1);
  const s = { kind, id, plus, price: shopGearPrice(state, base, plus, rar) };
  if (rar) {
    s.rarity = rar;
    // attachProps смотрит на it.rarity: редкость временной вещи ставится ДО вызова,
    // иначе уникальному в лавке выпало бы 1 свойство вместо 3 (баг верификации 2026-12-13)
    const tmp = newItem(state, kind, id, 0);
    tmp.rarity = rar;
    s.props = attachProps(state, tmp).props;
  }
  return s;
}
function makeMerchant(state) {
  state.soldBack = [];
  if (state.held && state.held.offered) {
    lg(state, 'Торговец больше не держит вашу вещь — прошлая встреча прошла впустую.', 'sys');
    state.held = null;
  }
  const tier = Math.min(state.floor, 5);
  const stock = [];
  const potPool = Object.keys(POTIONS);
  for (let i = 0; i < 2; i++) {
    const id = potPool[ri(state, 0, potPool.length - 1)];
    stock.push({ kind: 'potion', id, plus: 0, price: POTIONS[id].price });
  }
  const scrollPool = Object.keys(SCROLLS).filter(k => SCROLLS[k].tier <= tier);
  if (scrollPool.length) {
    const id = scrollPool[ri(state, 0, scrollPool.length - 1)];
    stock.push({ kind: 'scroll', id, plus: 0, price: SCROLLS[id].price });
  }
  for (let i = 0; i < 2; i++) {
    if (rfloat(state) < 0.5) {
      const pool = Object.keys(WEAPONS).filter(k => WEAPONS[k].tier <= tier && !WEAPONS[k].spell);
      const id = pool[ri(state, 0, pool.length - 1)];
      stock.push(shopGearItem(state, 'weapon', id, WEAPONS[id].price));
    } else {
      // торговец не продаёт броню сверх профиций героя (черта на категорию открывает её и в лавке)
      const pool = Object.keys(ARMORS).filter(k => ARMORS[k].tier <= tier && canWearArmor(state, k));
      const id = pool[ri(state, 0, pool.length - 1)];
      stock.push(shopGearItem(state, 'armor', id, ARMORS[id].price));
    }
  }
  const odd = ['cloak', 'ringprot'][ri(state, 0, 1)];
  const oddKind = odd === 'cloak' ? 'cloak' : 'ring';
  stock.push(shopGearItem(state, oddKind, odd, ODDMENTS[odd].price));
  // v=20261216j — придержанная вещь встаёт в сток по СТАРОЙ цене (не пересчитывается),
  // с меткой held:true; offered закрывает шанс застолбления на следующем визите
  if (state.held) {
    const h = state.held;
    stock.unshift({ kind: h.kind, id: h.id, plus: h.plus, price: h.price, rarity: h.rarity, props: h.props, held: true });
    state.held.offered = true;
  }
  state.merchant = { stock };
}
function merchantHold(state, idx) {
  const evs = [];
  if (!state.merchant || !state.merchant.stock[idx]) return evs;
  if (state.held) { evs.push({ t: 'err', msg: 'Торговец уже держит вашу вещь — купите её или дождитесь, пока она забудется.' }); return evs; }
  const s = state.merchant.stock[idx];
  if (s.held) { evs.push({ t: 'err', msg: 'Эту вещь торговец уже придержал для вас.' }); return evs; }
  state.held = { kind: s.kind, id: s.id, plus: s.plus || 0, price: s.price, rarity: s.rarity || null, props: s.props || null, offered: false };
  state.merchant.stock.splice(idx, 1);
  evs.push({ t: 'held' });
  lg(state, 'Торговец согласился придержать: ' + itemName(state.held) + ' — до следующей встречи.', 'loot');
  return evs;
}
function merchantBuy(state, idx) {
  const evs = [];
  if (!state.merchant || !state.merchant.stock[idx]) return evs;
  const s = state.merchant.stock[idx];
  if (s.kind === 'potion' && potionCount(state) >= LOOT.potMax) {
    evs.push({ t: 'err', msg: 'Сумка полна зельями (' + LOOT.potMax + ') — сначала выпейте или продайте часть.' });
    return evs;
  }
  if (state.gold < s.price) { evs.push({ t: 'err', msg: 'Не хватает золота.' }); return evs; }
  state.gold -= s.price;
  const it = newItem(state, s.kind, s.id, s.plus || 0);
  if (s.rarity) { it.rarity = s.rarity; if (s.props) it.props = s.props; }   // редкость/свойства строки (лавка 2026-12-13)
  state.inv.push(it);
  state.merchant.stock.splice(idx, 1);
  if (s.held) state.held = null;   // v=20261216j — купили придержанную вещь: шанс застолбления израсходован
  evs.push({ t: 'bought', item: it });
  lg(state, 'Куплено: ' + itemName(it) + ' за ' + s.price + ' зм.', 'loot');
  return evs;
}
function merchantSell(state, uid) {
  const evs = [];
  const i = state.inv.findIndex(x => x.uid === uid);
  if (i < 0) return evs;
  const it = state.inv[i];
  if (it.kind === 'talisman') { evs.push({ t: 'err', msg: 'Талисман бессмертия не продаётся — это последний шанс героя.' }); return evs; }
  if (it.kind === 'key') { evs.push({ t: 'err', msg: 'Ключ принадлежит двери — он не продаётся.' }); return evs; }
  for (const k of Object.keys(state.eq)) {
    if (state.eq[k] === uid) { fortressDelta(state, it, -1); state.eq[k] = null; }   // «Крепость»: −4 макс. хитов
  }
  const price = Math.max(1, Math.floor(itemValue(it) * LOOT.sellRate));
  state.gold += price;
  state.inv.splice(i, 1);
  (state.soldBack = state.soldBack || []).push({ item: it, price });   // старый сейв без soldBack — гейт
  evs.push({ t: 'sold', item: it, price });
  lg(state, 'Продано: ' + itemName(it) + ' за ' + price + ' зм.', 'loot');
  return evs;
}
// Выкуп проданного: возвращает вещь в инвентарь по цене продажи (soldBack[idx].price)
function merchantBack(state, idx) {
  const evs = [];
  if (!state.soldBack || !state.soldBack[idx]) return evs;
  const b = state.soldBack[idx];
  if (state.gold < b.price) { evs.push({ t: 'err', msg: 'Не хватает золота на выкуп.' }); return evs; }
  state.gold -= b.price;
  state.soldBack.splice(idx, 1);
  state.inv.push(b.item);
  evs.push({ t: 'back', item: b.item, price: b.price });
  lg(state, 'Выкуплено: ' + itemName(b.item) + ' за ' + b.price + ' зм.', 'loot');
  return evs;
}

function openChest(state) {
  const evs = [];
  if (state.chestOpened) { evs.push({ t: 'err', msg: 'Сундук уже пуст.' }); return evs; }
  state.chestOpened = true;
  const n = ri(state, LOOT.chest.items[0], LOOT.chest.items[1]);
  for (let i = 0; i < n; i++) {
    const it = rollLootItem(state, 0, true);   // сундук: редкость на ступень выше
    const res = gainLootItem(state, it);       // кап зелий: излишек → золото за 10% цены
    if (res.converted) {
      evs.push({ t: 'gold', amt: res.gold, note: 'сумка полна зелий' });
    } else {
      evs.push({ t: 'loot', item: it, from: 'сундук' });
      lg(state, 'В сундуке: ' + itemName(it) + '!', 'loot');
    }
  }
  const g = ri(state, LOOT.chest.gold[0], LOOT.chest.gold[1]);
  state.gold += g; state.goldEarned += g;
  evs.push({ t: 'gold', amt: g });
  lg(state, 'Золото: +' + g + '.', 'loot');
  return evs;
}

// Сокровищница 10-го (финального) этажа: три сундука; лут как у обычного сундука (редкость на ступень выше)
function openVaultChest(state) {
  const evs = [];
  if (state.roomType !== 'vault') { evs.push({ t: 'err', msg: 'Здесь нет сундуков.' }); return evs; }
  if (!(state.vaultLeft > 0)) { evs.push({ t: 'err', msg: 'Сундуки сокровищницы уже пусты.' }); return evs; }
  state.vaultLeft -= 1;
  state.vaultChests = (state.vaultChests || 0) + 1;   // победа: дракон + все 3 сундука (2026-12-13)
  const n = ri(state, LOOT.chest.items[0], LOOT.chest.items[1]);
  for (let i = 0; i < n; i++) {
    const it = rollLootItem(state, 0, true);
    const res = gainLootItem(state, it);       // кап зелий: излишек → золото за 10% цены
    if (res.converted) {
      evs.push({ t: 'gold', amt: res.gold, note: 'сумка полна зелий' });
    } else {
      evs.push({ t: 'loot', item: it, from: 'сокровищница' });
      lg(state, 'В сундуке сокровищницы: ' + itemName(it) + '!', 'loot');
    }
  }
  const g = ri(state, LOOT.chest.gold[0], LOOT.chest.gold[1]);
  state.gold += g; state.goldEarned += g;
  evs.push({ t: 'gold', amt: g });
  lg(state, 'Золото: +' + g + '.', 'loot');
  checkVictory(state, evs);
  return evs;
}

function checkVictory(state, evs) {
  if (state.won || !state.dragonSlain || (state.vaultChests || 0) < 3) return;
  state.won = true;
  lg(state, '🏆 Страж подземелья повержен, все три сундука сокровищницы открыты!', 'levelup');
  evs.push({ t: 'victoryModal' });
}
// «В город»: сохранить игру в сокровищнице (этаж 15, комната 150) и идти на поздравления
function toCity(state) {
  const evs = [];
  state.room = (VAULT_FLOOR - 1) * ROOMS_PER_FLOOR + ROOM_SANCTUARY_IN_FLOOR;   // комната 150 (этаж 15)
  state.floor = VAULT_FLOOR;
  state.roomType = 'vault';
  state.vaultLeft = 0;
  state.vaultChests = 3;
  state.section = null;
  state.fleeStash = null;
  state.enemies = []; state.turnQueue = []; state.turnIdx = 0;
  state.phase = 'explore';
  state.roomCleared = true;
  state.merchant = null;
  evs.push({ t: 'toCity' });
  lg(state, 'Спуск от подземелья в город. Факелы, голоса, запах свежего хлеба…', 'levelup');
  return evs;
}

function tavernEnter(state) {
  const evs = [];
  if (state.phase === 'dead') return evs;
  state.phase = 'explore';
  state.enemies = []; state.turnQueue = []; state.turnIdx = 0;
  longRest(state, evs, 'Таверна');   // полное восстановление + сброс таймера привала
  makeMerchant(state);
  lg(state, 'Таверна: тёплый очаг и полное восстановление. Торговец здесь всегда. «Вернуться в подземелье» — выбрать этаж.', 'heal');
  evs.push({ t: 'tavern', mode: 'rest' });
  return evs;
}
// этажи для пикера: 20, 25, 30, … ≤ deepestFloor (v=20261214d: от 20 — 15-й финальный)
function floorPickerOptions(state) {
  const out = [];
  const top = state.deepestFloor || state.floor;
  for (let n = TAVERN_PICKER.from; n <= top; n += TAVERN_PICKER.step) out.push(n);
  return out;
}
// прыжок на этаж (пикер таверны): начало выбранного этажа, монстры восстанавливаются
// (свежий спавн), секция трёх дверей сбрасывается
function jumpToFloor(state, n) {
  const evs = [];
  if (state.phase === 'dead') return evs;
  const top = state.deepestFloor || state.floor;
  n = Math.max(1, Math.min(n | 0, top));
  state.room = (n - 1) * ROOMS_PER_FLOOR;
  state.floor = n;
  state.section = null;
  state.fleeStash = null;
  state.enemies = []; state.turnQueue = []; state.turnIdx = 0;
  state.phase = 'explore';
  state.roomCleared = false;
  state.roomType = null;
  state.chestOpened = false; state.fountainUsed = false; state.merchant = null; state.vaultLeft = 0;
  state.curse = { streak: 0, pending: false };
  state.curseHist = [];
  state.curseDmg = 0;
  evs.push({ t: 'jump', floor: n });
  evs.push.apply(evs, enterRoom(state));
  return evs;
}

function useFountain(state) {
  const evs = [];
  if (state.fountainUsed) { evs.push({ t: 'err', msg: 'Вода фонтана иссякла.' }); return evs; }
  state.fountainUsed = true;
  longRest(state, evs, 'Фонтан Бездны');
  if (state.cls === 'rogue' && ri(state, 1, 100) <= 50) {
    const pid = state.level >= 10 ? 'healsup' : state.level >= 5 ? 'healgr' : 'heal';
    const it = newItem(state, 'potion', pid, 0);
    const res = gainLootItem(state, it);       // кап зелий: излишек → золото за 10% цены
    if (res.converted) {
      evs.push({ t: 'gold', amt: res.gold, note: 'сумка полна зелий' });
    } else {
      evs.push({ t: 'loot', item: it, from: 'фонтан' });
      lg(state, 'Вода фонтана дарует плуту находку: ' + itemName(it) + '!', 'loot');
    }
  }
  return evs;
}
// полное восстановление — общий блок для длинного отдыха и привала
function restoreAll(state) {
  state.hp = state.maxHp;
  state.slotsUsed = [0, 0, 0];
  state.hdSpent = 0;
  state.uses.secondwind = true; state.uses.actionsurge = true; state.uses.quicken = true;
  state.uses.flameblade = 2;   // «Пламенный клинок»: заряды восстановлены (v=20261215ab: 2 за привал)
  state.biLeft = state.biMax;
  state.lolLeft = 5 * state.level;
  state.recoverLeft = RECOVER_CFG[state.cls].uses;
  state.sorcPtsMax = state.level >= 2 ? Math.min(state.level, SORC_PTS_CAP) : 0;
  state.sorcPts = state.sorcPtsMax;
  state.cast2Offered = false; state.cast2Spent = false;   // предложение второго заклинания свежее
  state.fx.paralysis = 0; state.fx.charm = 0; state.fx.poison = 0; state.fx.curse = 0;
  state.fx.concSpell = null; state.fx.concLeft = 0;
}
function longRest(state, evs, note) {
  restoreAll(state);
  state.lastRestRoom = -99;   // длинный отдых сбрасывает таймер привала
  lg(state, (note || 'Длинный отдых') + ': хиты, ячейки, кости хитов и способности восстановлены полностью.', 'heal');
  evs.push({ t: 'longrest' });
}
function shortRest(state, spend) {
  const evs = [];
  if (state.phase === 'combat') { evs.push({ t: 'err', msg: 'Нельзя отдыхать в бою.' }); return evs; }
  if (state.phase === 'dead') return evs;
  const lr = state.lastRestRoom == null ? -99 : state.lastRestRoom;
  if (state.room - lr < REST_CD) {
    evs.push({ t: 'err', msg: 'Привал доступен раз в ' + REST_CD + ' комнаты — ещё ' + (REST_CD - (state.room - lr)) + '.' });
    return evs;
  }
  restoreAll(state);
  state.lastRestRoom = state.room;   // таймер привала отсчитывается от этой комнаты
  lg(state, 'Привал: хиты, ячейки, кости хитов и способности восстановлены полностью — раз в ' + REST_CD + ' комнаты.', 'heal');
  // 🎅 3% шанс на привале: Дед Мороз дарит предмет под класс (лучше текущего на +1 чар;
  // редкости 60/30/10 — v=20261215ac, подробности в santaGift)
  const gift = santaGift(state);
  if (gift) evs.push({ t: 'santa', item: gift });
  return evs;
}

// ─── инвентарь ───
const EQ_SLOTS = { weapon: 'weapon', armor: 'armor', shield: 'shield', cloak: 'cloak', ring: 'ring' };
function equipItem(state, uid) {
  const it = state.inv.find(i => i.uid === uid);
  if (!it || !EQ_SLOTS[it.kind]) return [];
  if (state.phase === 'combat') {
    return [{ t: 'err', msg: 'Нельзя переодеваться в бою — вещи меняются вне боя.' }];
  }
  // гейт профиций: надеть броню сверх умений класса нельзя (уже надетая в старом сейве
  // остаётся — проверяется только действие экипировки)
  if (it.kind === 'armor' && !canWearArmor(state, it.id)) {
    const feat = FEATS[ARMOR_FEATS[ARMORS[it.id].cat]];
    return [{ t: 'err', msg: 'Ваш класс не умеет носить эту броню — нужна черта «' + feat.name + '».' }];
  }
  if (it.kind === 'weapon' && WEAPONS[it.id] && WEAPONS[it.id].twohand && state.eq.shield) {
    const sh = invFind(state, state.eq.shield);
    if (sh) fortressDelta(state, sh, -1);
    state.eq.shield = null;
  }
  if (it.kind === 'shield' && state.eq.weapon) {
    const wd = weaponOf(state);
    if (wd && WEAPONS[wd.id] && WEAPONS[wd.id].twohand) {
      return [{ t: 'err', msg: 'Секира двуручная — вторая рука занята, щит не надеть.' }];
    }
  }
  const slot = EQ_SLOTS[it.kind];
  const old = state.eq[slot] ? invFind(state, state.eq[slot]) : null;
  if (old && old.uid !== it.uid) fortressDelta(state, old, -1);
  state.eq[slot] = uid;
  fortressDelta(state, it, +1);
  return [{ t: 'equip', item: it }];
}
function unequipItem(state, slot) {
  if (!(slot in state.eq)) return [];
  if (state.phase === 'combat') {
    return [{ t: 'err', msg: 'Нельзя переодеваться в бою — вещи меняются вне боя.' }];
  }
  const it = state.eq[slot] ? invFind(state, state.eq[slot]) : null;
  if (it) fortressDelta(state, it, -1);   // «Крепость»: −4 макс. хитов при снятии
  state.eq[slot] = null;
  return [];
}
// v=20261215o: миграция старых сейвов — секира + щит одновременно (до гейта было возможно):
// щит снимается в инвентарь, «Крепость» −4 (fortressDelta). Вызывается при загрузке слота.
function twohandShieldFix(state) {
  if (!state || !state.eq) return false;
  const w = weaponOf(state);
  if (!w || !WEAPONS[w.id] || !WEAPONS[w.id].twohand || !state.eq.shield) return false;
  const sh = invFind(state, state.eq.shield);
  if (sh) fortressDelta(state, sh, -1);
  state.eq.shield = null;
  return true;
}

// публичный интерфейс движка
const Engine = {
  newGame, enterRoom, advance,
  playerAttack, useAbility, castSpell, usePotion, useScroll, flee, endHeroTurn,
  enemyTurn, isHeroTurn, currentTurn, aliveEnemies,
  shortRest, longRest, useFountain, openChest, openVaultChest,
  merchantBuy, merchantSell, makeMerchant, merchantHold, merchantBack,
  equipItem, unequipItem, twohandShieldFix, applyASI, applyFeat, hasFeat, canWearArmor,
  knowsArmorCat, armorFeatLocked, armorFeatPrevName,
  // v=20261213k: классовые ограничения черт (модалка UI + сценарии logcheck)
  featClassLock, featPoolFor, featChoiceAvailable,
  heroAC, adaptACBase, heroAttackBonus, heroDmgExpr, heroSaveBonus, heroMod, heroAtkAbility,
  spellAtkBonus, spellDC, spellWeaponBonus, hasProp, slotsLeft, maxSlotCircle, knownSpells,
  healPreview,   // v=20261214s: текущие кубики лечения для карточки гримуара
  sneakDice, itemName, itemValue, itemDesc, newItem,
  rollDice, ri, rfloat,
  floorData, floorOf, bossForFloor, scaleFor, featUnlocked, roomDef, roomInFloor,
  // v=20261213h: clamp боссов этажа (хелперы для зондов и logcheck)
  bossClampMin, rosterMaxEff,
  guardHeroTurn, pickTarget, healHero, heroDies, applyHeroCC, grantTalisman, classEnemySwap,
  // v=20261214m: «Тень Бездны» — кривая этажа/детект/спавн (зонд probe-shadow, логчек 56)
  expectLevel, shouldSummonShadow, spawnShadow,
  curseEasy, curseOnEnter, curseBuffEnemy, curseProtected,
  applyDamageToHero, applyDamageToEnemy, heroTurnStartReset,
  // v=20261213a: три двери/секция, мини-босс, чары по уровню, победа, таверна/пикер
  plusMaxFor, rarityRoll, attachProps, miniBossForFloor,
  enterSection, sectionAdvance, sectionExit, openSectionChest, passThreeDoors,
  // v=20261215s: Азартный зал — игровой автомат (экспорт для logcheck SLOT65)
  slotBetGold, slotPrice, slotOutcome, slotPrize, slotSpinGold, slotSpinItem,
  // v=20261215ac: Дед Мороз v2 — редкости подарков 60/30/10 (сценарий logcheck SANTA68)
  santaGift,
  jumpToFloor, tavernEnter, floorPickerOptions, toCity, checkVictory,
  // v=20261213b: экспорт для logcheck — снятие дебафов монстров после боя
  endCombatVictory,
  // v=20261213h: экспорт для logcheck — спавн врага (сценарий clamp BAL36)
  spawnEnemy,
  // v=20261213i: кап зелий — счётчик и точка получения (сценарий BAL37);
  // цены торговца — референс золота уровня и формула (BAL34/BAL37)
  potionCount, gainLootItem, shopGoldRef, shopGearPrice,
  serialize: s => JSON.stringify(s),
  deserialize: j => JSON.parse(j),
  REST_CD,
};
if (typeof window !== 'undefined') window.Engine = Engine;