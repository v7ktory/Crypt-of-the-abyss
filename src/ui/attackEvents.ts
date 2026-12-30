import { ENEMIES } from '../content/bestiary'
import type { GameEvent, GameState } from '../engine/types'
import { enemyType } from '../engine/dungeon'
import { signed as fmtB } from './heroView'
import type { Effects } from './sceneEffects'
import { enemyContact } from '../renderer/enemy-motion'
import { HeroMotion } from '../renderer/hero-motion'
import { Fx } from '../renderer/fx'
import { Sound } from '../audio/sound'

type AttackEvent = Extract<GameEvent, { t: 'atk' | 'eatk' }>
function rollResult(b: HTMLElement, ev: AttackEvent) {
  const rc = ev.res === 'crit' ? 'crit' : ev.res === 'hit' ? 'ok' : 'bad'
  const rt = ev.res === 'crit' ? 'КРИТ!' : ev.res === 'hit' ? 'попадание' : 'мимо'
  const result = document.createElement('div')
  result.className = 'rb-res ' + rc
  result.textContent = '= ' + ev.total + ' против КД ' + ev.ac + ' — ' + rt
  b.append(result)
}
export async function playAttack(ev: AttackEvent, S: GameState, effects: Effects) {
  const { Dir, unitEl, unitMid, animClass, moveToward, moveBack, badgeAt, floatAt, sleep } = effects
  const speed = effects.tempo()
  switch (ev.t) {
    case 'atk': {
      const spell = !!ev.spell
      let st = null
      if (speed !== 0) Sound.swing()

      Dir.dice({ dice: ev.dice, roll: ev.roll, res: ev.res })
      if (speed !== 0) Sound.dice(speed)
      Dir.prepare({ t: 'atk', target: ev.target, ranged: ev.ranged, spell }, S.cls)
      if (spell && speed !== 0) {
        st = Fx.styleFor(ev.sid)
        const hm = unitMid('hero')
        animClass('hero', 'fx-castglow', 480) // герой вспыхивает при касте
        await Fx.chargeGlow(hm.x, hm.y, st) // искры сходятся в ладони
      }
      const moved = !spell && !ev.ranged ? await moveToward('hero', ev.target) : false
      if (!spell && !ev.ranged && speed) {
        const hero = unitEl('hero')
        const drop = (unitMid(ev.target).y - unitMid('hero').y) / Math.max(1, hero?.clientHeight ?? 0)
        HeroMotion.attack(hero, S.cls, speed, { aim: Math.max(-0.4, Math.min(1, drop * 3)) })
      }

      const b = badgeAt(
        'hero',
        `<div class="rb-main">d20: ${ev.roll}</div>` +
          `<div class="rb-sub">${ev.spell || ev.weapon || 'Атака'} · ${fmtB(ev.bonus)}` +
          (ev.parts && ev.parts.length ? ' (' + ev.parts.join(', ') + ')' : '') +
          '</div>',
      )
      // снаряд летит, пока показывается d20; при промахе рассеивается, при попадании — взрыв
      let flight = null
      if (spell && speed !== 0) flight = Fx.fly(unitMid('hero'), unitMid(ev.target), st, {})
      await sleep(430)
      if (flight) await flight
      rollResult(b, ev)

      Dir.strike(
        { t: 'atk', target: ev.target, res: ev.res, spell: !!ev.spell, ranged: !!ev.ranged },
        S.cls,
        !!(S.eq && S.eq.shield),
      )
      if (speed !== 0) Sound.result(ev, true)
      if (spell && speed !== 0) {
        const tp = unitMid(ev.target)
        if (ev.res === 'miss') await Fx.burst(tp.x, tp.y, st, { kind: 'fizzle' })
        else await Fx.burst(tp.x, tp.y, st, { size: ev.res === 'crit' ? 1.3 : 1 })
      } else if (ev.res === 'miss') floatAt(ev.target, 'мимо', 'miss')
      await sleep(115)
      b.remove()
      if (moved) await moveBack()
      break
    }
    case 'eatk': {
      const en = S.enemies.find((x) => x.uid === ev.uid)
      const eb = en && ENEMIES[en.id]
      const attackIndex = eb?.attacks.findIndex((a) => a.name === ev.attack) ?? 0
      const cue = { ...ev, attackIndex }
      if (speed !== 0) {
        Sound.enemyVoice(enemyType(en?.id), en ? en.id : null, eb ? eb.size : null)
        Sound.swing()
      }
      Dir.dice({ dice: ev.dice, roll: ev.roll, res: ev.res, foe: 1 })
      if (speed !== 0) Sound.dice(speed)

      const moved = !ev.ranged && eb?.sprite !== 'sirena' ? await moveToward(ev.uid, 'hero') : false

      Dir.prepare(cue, S.cls)
      const b = badgeAt(
        ev.uid,
        `<div class="rb-main">${ev.name}: d20 ${ev.roll}</div>` +
          `<div class="rb-sub">${ev.attack} · ${fmtB(ev.bonus)}` +
          (ev.cw ? ` · колкое слово −${ev.cw}` : '') +
          '</div>',
      )
      await sleep(enemyContact)
      rollResult(b, ev)

      Dir.strike(cue, S.cls, !!(S.eq && S.eq.shield))
      if (speed !== 0) Sound.result(ev, false)
      if (ev.res === 'miss') floatAt('hero', S.eq.shield ? 'блок' : 'мимо', 'miss')
      await sleep(115)
      b.remove()
      if (moved) await moveBack()
      break
    }
  }
}
