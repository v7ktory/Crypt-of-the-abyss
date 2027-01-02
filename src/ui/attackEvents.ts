import { reflectSpell } from '../renderer/hall'
import { SPELLS } from '../content/spells'
import { ENEMIES } from '../content/bestiary'
import { defenseFor, defenseLabel, type AttackEvent } from './combatReactions'
import { defend } from '../renderer/reaction-motion'
import type { GameState } from '../engine/types'
import { enemyType } from '../engine/dungeon'
import { signed as fmtB } from './heroView'
import type { Effects } from './sceneEffects'
import { weaponOf } from '../engine/character'
import { playback } from '../renderer/playback'
import { nextStrike } from '../renderer/strikes'
import { playMelee, meleeTiming, weaponWeight, enemyWeight, single } from '../renderer/melee'
import { chargeGuardian } from '../renderer/guardian-motion'
import { enemyContact, enemyStyle } from '../renderer/enemy-motion'
import { HeroMotion } from '../renderer/hero-motion'
import { Fx } from '../renderer/fx'
import { Sound } from '../audio/sound'

function rollResult(b: HTMLElement, ev: AttackEvent, label: string) {
  const rc = ev.res === 'crit' ? 'crit' : ev.res === 'hit' ? 'ok' : 'bad'
  const rt = ev.res === 'crit' ? 'КРИТ!' : ev.res === 'hit' ? 'попадание' : label
  const result = document.createElement('div')
  result.className = 'rb-res ' + rc
  result.textContent = '= ' + ev.total + ' против КД ' + ev.ac + ' — ' + rt
  b.append(result)
}
export async function playAttack(ev: AttackEvent, S: GameState, effects: Effects, step = single) {
  const { Dir, unitEl, unitMid, animClass, moveToward, moveBack, badgeAt, floatAt, sleep } = effects
  const speed = effects.tempo()
  const hero = ev.t === 'atk'
  const from = hero ? 'hero' : ev.uid
  const to = hero ? ev.target : 'hero'
  const enemy = hero ? undefined : S.enemies.find((x) => x.uid === ev.uid)
  const base = enemy && ENEMIES[enemy.id]
  const attackIndex = hero ? 0 : (ev.furyIndex ?? base?.attacks.findIndex((a) => a.name === ev.attack) ?? 0)
  const spell = hero && !!ev.spell
  const melee = !spell && !ev.ranged && base?.sprite !== 'sirena'
  const defense = defenseFor(ev, S)
  const label = defenseLabel[defense ?? 'miss']
  const strike = hero && melee && speed ? nextStrike(unitEl(from), S.cls) : undefined
  const cue = hero ? { ...ev, spell, strike } : { ...ev, attackIndex, step: melee ? step : undefined }

  if (!hero && speed && ev.furyIndex !== undefined) {
    chargeGuardian(unitEl(ev.uid), speed)
    floatAt(ev.uid, ev.attack, 'crit')
    await sleep(420)
    if (!effects.tempo()) return
  }
  if (!hero && speed && !step.hit)
    Sound.enemyVoice(enemyType(enemy?.id), enemy?.id ?? null, base?.size ?? null)
  if (!melee && speed) Sound.swing()
  Dir.dice({ dice: ev.dice, roll: ev.roll, res: ev.res, foe: hero ? 0 : 1 })
  if (speed) Sound.dice(speed)
  if (hero && !step.hit) Dir.prepare(cue, S.cls)
  const style = spell && speed ? Fx.styleFor(ev.sid) : null
  if (spell && speed) {
    const hm = effects.castOrigin()
    animClass('hero', 'fx-castglow', 480)
    await Fx.chargeGlow(hm.x, hm.y, style)
  }
  const weight = hero
    ? weaponWeight(weaponOf(S)?.id)
    : enemyWeight(
        enemyStyle(unitEl(from)?.querySelector<SVGGElement>('.be-model')?.dataset.kind ?? '', attackIndex),
      )
  const moved = melee && (await moveToward(from, to, weight))
  if (!effects.tempo()) {
    if (ev.res === 'miss') floatAt(to, label, 'miss')
    if (moved) await moveBack()
    return
  }

  const title = hero ? 'd20' : ev.name + ': d20'
  const weapon = hero ? ev.spell || ev.weapon || 'Атака' : ev.attack
  const detail = hero
    ? ev.parts?.length
      ? ' (' + ev.parts.join(', ') + ')'
      : ''
    : ev.cw
      ? ' · колкое слово −' + ev.cw
      : ''
  const badge = badgeAt(
    from,
    `<div class="rb-main">${title}: ${ev.roll}</div>` +
      `<div class="rb-sub">${weapon} · ${fmtB(ev.bonus)}${detail}</div>`,
  )
  const contact = () => {
    rollResult(badge, ev, label)
    Dir.strike(cue, S.cls, defense)
    Sound.result(ev, hero, defense)
    if (!spell && ev.res === 'miss') floatAt(to, label, 'miss')
  }
  const recover = async (ms: number) => {
    await sleep(ms)
    badge.remove()
    if (moved && !step.more) await moveBack()
  }
  const target = unitEl(to)
  const guard = defend(target, defense, speed)
  if (melee) {
    const timing = meleeTiming(weight, ev.res, step)
    const actor = unitEl(from)
    const pose = () => {
      if (!hero) return Dir.prepare(cue, S.cls)
      const drop = (unitMid(to).y - unitMid(from).y) / Math.max(1, actor?.clientHeight ?? 0)
      HeroMotion.attack(actor, S.cls, speed, {
        aim: Math.max(-0.4, Math.min(1, drop * 3)),
        weight,
        step,
        strike,
      })
    }
    await playMelee({ actor, target, guard, speed, timing, pose, swing: Sound.swing, contact })
    if (timing.stop && effects.tempo())
      playback.alongsideNext('dmg', () => recover(timing.follow), hero ? 'die' : undefined)
    else await recover(timing.follow)
    return
  }

  if (!hero) Dir.prepare(cue, S.cls)
  const flight = spell ? Fx.fly(effects.castOrigin(), unitMid(to), style, {}) : null
  await sleep(enemyContact)
  if (flight) await flight
  if (!effects.tempo()) {
    badge.remove()
    return
  }
  contact()
  if (spell) {
    if (ev.first !== false) reflectSpell(ev.sid ? SPELLS[ev.sid]?.dmg?.t : undefined, effects.tempo())
    const p = unitMid(to)
    await Fx.burst(
      p.x,
      p.y,
      style,
      ev.res === 'miss' ? { kind: 'fizzle' } : { size: ev.res === 'crit' ? 1.3 : 1 },
    )
  }
  await recover(115)
}
