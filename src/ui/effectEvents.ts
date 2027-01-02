import { reflectSpell } from '../renderer/hall'
import { ABIL_SHORT, ENEMIES, SPELLS } from '../engine/data'
import { enemyType } from '../engine/dungeon'
import type { GameEvent, GameState } from '../engine/types'
import { signed as fmtB } from './heroView'
import type { Effects } from './sceneEffects'
import type { Units } from './sceneUnits'
import { showFury } from '../renderer/guardian-motion'
import { HeroMotion } from '../renderer/hero-motion'
import { affliction } from './conditions'
import { showCondition, scorch } from '../renderer/conditions'
import { invoke } from '../renderer/technique-motion'
import { defend } from '../renderer/reaction-motion'
import { settle, staggerMs, fallMs } from '../renderer/defeat-motion'
import { impactFor, isKnockedDown } from './combatReactions'
import { Fx } from '../renderer/fx'
import { Sound } from '../audio/sound'

const colors = new Set(['fire', 'cold', 'necrotic', 'poison', 'radiant', 'psychic', 'thunder', 'acid'])
function dmgCls(t?: string) {
  return t && colors.has(t) ? t : 'physical'
}

type EffectEvent = GameEvent & {
  t:
    | 'dmg'
    | 'heal'
    | 'revive'
    | 'save'
    | 'esave'
    | 'spellDmg'
    | 'fxnote'
    | 'status'
    | 'react'
    | 'smite'
    | 'die'
    | 'fleeRoll'
    | 'skip'
    | 'fury'
    | 'enemyAct'
    | 'overchannel'
}
export async function playEffect(ev: EffectEvent, S: GameState, effects: Effects, units: Units) {
  const { Dir, unitEl, unitMid, unitCenter, animClass, badgeAt, floatAt, sleep, banner } = effects
  const { updateEnemyBars } = units
  const speed = effects.tempo()
  switch (ev.t) {
    case 'dmg': {
      const impact = impactFor(ev, S)
      const down = isKnockedDown(ev)
      Dir.damage(ev, impact, down)
      if (impact === 'immune') {
        floatAt(ev.target, 'иммунитет', 'note')
        await sleep(420)
        break
      }

      if (speed && ev.dtype === 'fire' && ev.amt > 0) scorch(unitEl(ev.target), speed)
      const label = (impact === 'resisted' ? 'сопротивление ' : '') + (ev.saved ? '½ ' : '')
      floatAt(ev.target, label + (ev.amt ? '−' + ev.amt : '0'), ev.crit ? 'crit' : 'd-' + dmgCls(ev.dtype))

      if (ev.target !== 'hero') updateEnemyBars(ev)
      await sleep(down ? staggerMs : 360)
      break
    }
    case 'heal': {
      // лечение — золотые искры всплывают вокруг цели (кроме регенерации тролля)
      if (speed !== 0 && ev.note !== 'регенерация') {
        const p = unitMid(ev.target || 'hero')
        Fx.healSparkles(p.x, p.y)
      }
      floatAt(ev.target || 'hero', '+' + ev.amt + (ev.note ? ' ' + ev.note : ''), 'heal')
      if (ev.hp != null && ev.target !== 'hero') updateEnemyBars(ev)
      await sleep(340)
      break
    }
    case 'revive':
      // ☥ Талисман бессмертия сгорел — герой восстал (баннер + золотая пульсация)
      banner(
        '☥ ТАЛИСМАН БЕССМЕРТИЯ<br><small>' +
          (ev.inCombat ? 'герой восстаёт прямо посреди боя' : 'герой восстаёт в предыдущем зале') +
          '</small>',
        'boss',
        2600,
      )
      animClass('hero', 'pulse', 1200)
      await sleep(1000)
      break
    case 'save': {
      if (speed !== 0) {
        Dir.dice({ dice: ev.dice, roll: ev.roll, res: ev.ok ? 'hit' : 'miss', save: 1 })
        Sound.dice(speed)
      }
      const b = badgeAt(
        'hero',
        `<div class="rb-main">Спасбросок ${ABIL_SHORT[ev.ab]}</div>` +
          `<div class="rb-sub">d20 ${ev.roll} ${fmtB(ev.bonus)} = ${ev.total} против СЛ ${ev.dc}${ev.label ? ' · ' + ev.label : ''}</div>` +
          `<div class="rb-res ${ev.ok ? 'ok' : 'bad'}">${ev.ok ? 'успех' : 'провал'}</div>`,
      )
      await sleep(640)
      b.remove()
      break
    }
    case 'esave': {
      if (speed !== 0) {
        Dir.dice({ dice: ev.dice, roll: ev.roll, res: ev.ok ? 'hit' : 'miss', save: 1, foe: 1 })
        Sound.dice(speed)
      }
      const b = badgeAt(
        ev.uid,
        `<div class="rb-main">${ABIL_SHORT[ev.ab]} ${ev.total} против СЛ ${ev.dc}</div>` +
          `<div class="rb-res ${ev.ok ? 'bad' : 'ok'}">${ev.ok ? 'сопротивился' : 'не справился'}</div>`,
      )
      if (ev.fort && ev.ok) {
        updateEnemyBars({ target: ev.uid, hp: 1 })
        settle(unitEl(ev.uid), speed, 'rise')
      }
      await sleep(540)
      b.remove()
      break
    }
    case 'spellDmg': {
      if (ev.first !== false) reflectSpell(ev.dtype, speed)
      // заклинания на спасбросок: детонация по цели. По всем врагам —
      // Огненный шар (снаряд + вспышка + тряска), Дребезги (ударная волна от
      // героя), Огненные ладони (огонь на каждом); одиночные — рябь/волна шёпота
      if (speed !== 0 && ev.sid) {
        const st = Fx.styleFor(ev.sid, ev.dtype)
        if (!ev.from && ev.first !== false) HeroMotion.attack(unitEl('hero'), S.cls, speed, { spell: true })
        const p = unitMid(ev.uid)
        const aoe = !!(st.aoe || (SPELLS[ev.sid] && SPELLS[ev.sid].target === 'allEnemies'))
        if (aoe && ev.first !== false) {
          const hm = ev.from ? unitMid(ev.from) : effects.castOrigin()
          if (st.fly) await Fx.fly(hm, p, st, { big: true })
          if (st.shock) await Fx.shockRing(hm, st)
          await Fx.burst(p.x, p.y, st, { size: (st.size || 1) * 1.15 })
          if (st.flash) Fx.flash(st)
          if (st.impactRing) void Fx.shockRing(p, st)
          await sleep(180)
        } else if (aoe) {
          await Fx.burst(p.x, p.y, st, { size: (st.size || 1) * 0.85 })
        } else if (!st.fly) {
          await Fx.burst(p.x, p.y, st, {}) // Злая насмешка — рябь прямо на враге
        } else {
          // Диссонантный шёпот — волна летит в цель; заклинание Бездны (v-k) — снаряд от кастера
          await Fx.fly(ev.from ? unitMid(ev.from) : effects.castOrigin(), p, st, {})
          await Fx.burst(p.x, p.y, st, {})
        }
      }
      await sleep(430)
      break
    }
    case 'fxnote': {
      const ms = ev.sid ? invoke(unitEl('hero'), ev.sid, speed, unitEl(ev.target)) : 0
      if (speed && !ev.sid && typeof ev.target === 'number') {
        const enemy = S.enemies.find((e) => e.uid === ev.target)
        const ability = enemy && ENEMIES[enemy.id].special?.find((s) => s.name && s.name === ev.text)
        if (ability || enemy?.caster) Dir.special(ev.target, ability?.type || 'abyss', ability?.t)
      }
      if (speed !== 0 && ev.sid === 'shield') {
        // Щит — барьер вокруг героя
        const p = unitMid('hero')
        await Fx.barrier(p.x, p.y, Fx.styleFor('shield'))
      }
      if (speed !== 0 && ev.sid === 'mirrorimage') {
        // Отражения — кольца-мерцания + двойники
        const p = unitMid('hero')
        await Fx.veil(p.x, p.y, Fx.styleFor('mirrorimage'))
      }
      floatAt(ev.target || 'hero', ev.text, 'note')
      await sleep(ev.sid === 'shield' || ev.sid === 'mirrorimage' ? 360 : Math.max(360, ms))
      break
    }
    case 'status': {
      const condition = affliction(ev.name)
      if (speed && condition) showCondition(unitEl(ev.target), condition)
      floatAt(ev.target || 'hero', ev.name + '!', 'note')
      await sleep(330)
      break
    }
    case 'react':
      floatAt('hero', '✦ ' + ev.name + (ev.amt ? ' ' + ev.amt : ''), 'note')
      if (ev.name === 'Невероятный уклон') defend(unitEl('hero'), 'dodge', speed, true)
      else if (ev.name === 'Колкое слово') invoke(unitEl('hero'), 'cuttingwords', speed)
      else animClass('hero', 'pulse', 620)
      await sleep(400)
      break
    case 'smite': {
      const t = ev.target
      if (speed !== 0) {
        // божественная кара — столб излучения и искры
        invoke(unitEl('hero'), 'smite', speed, unitEl(t))
        const p = unitMid(t)
        Fx.burst(p.x, p.y, Fx.styleFor('smite'), {})
      }

      floatAt(t, '✦ Кара' + (ev.slot ? ' · ячейка ' + ev.slot : ''), 'd-radiant')
      animClass(t, 'pulse', 620)
      await sleep(540)
      break
    }
    case 'die': {
      const en = S.enemies.find((x) => x.uid === ev.uid)
      const ms = Dir.death(
        { uid: ev.uid, shadow: !!(en && en.shadow), boss: !!(en && en.boss), id: en ? en.id : null },
        enemyType(en?.id),
      )
      const u = document.querySelector(`#sc-enemies .enemy-unit[data-uid="${ev.uid}"]`)
      if (u) {
        unitCenter(ev.uid)
        u.querySelector('.enemy-sp')?.classList.add('dying')
        const card = u.querySelector<HTMLElement>('.e-card')!
        card.style.transition = 'opacity ' + (speed ? 0.5 / speed : 0.5) + 's'
        card.style.opacity = '0'
      }

      await sleep((ms ?? fallMs) + 40)
      if (u) u.remove()
      units.selectLivingTarget()
      break
    }
    case 'fleeRoll': {
      const b = badgeAt(
        'hero',
        `<div class="rb-main">Побег: d20 ${ev.roll} ${fmtB(ev.bonus)} = ${ev.total}</div>` +
          `<div class="rb-res ${ev.ok ? 'ok' : 'bad'}">${ev.ok ? 'удалось!' : 'провал — ход потерян (СЛ ' + ev.dc + ')'}</div>`,
      )
      await sleep(640)
      b.remove()
      break
    }
    case 'skip':
      floatAt('hero', (ev.name || '') + ': ход пропущен', 'note')
      await sleep(430)
      break
    case 'fury': {
      const ms = showFury(unitEl(ev.uid), 0, speed)
      if (!ms) break
      const title = banner('ЯРОСТЬ', 'fury-title')
      title.style.animationDuration = ms / speed + 'ms'
      const detail = document.createElement('small')
      detail.textContent = 'Следующий приём — ' + ev.move
      title.append(detail)
      const enemy = S.enemies.find((e) => e.uid === ev.uid)
      if (enemy) Sound.enemyVoice(enemyType(enemy.id), enemy.id, ENEMIES[enemy.id].size)
      await sleep(ms)
      title.remove()
      break
    }
    case 'enemyAct':
      animClass(ev.uid, 'pulse', 620)
      await sleep(210)
      break
    case 'overchannel':
      if (speed !== 0) {
        // Перегрузка: силовая аура восходит вокруг героя
        const p = unitMid('hero')
        Fx.aura(p.x, p.y, Fx.styleFor('overchannel'))
      }
      floatAt('hero', 'Перегрузка +' + ev.amt + ' (−' + ev.pts + ' очк.)', 'd-psychic')
      await sleep(420)
      break
  }
}
