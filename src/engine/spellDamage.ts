import type { Enemy, GameEvent, GameState, Spell } from './types'
import { ABIL_SHORT, DMG_RU } from './data'
import { ri, rollDice, dieStr, modStr } from './dice'
import { castAbOf, heroMod, lg, scaleDie, overLv, spellAtkBonus, spellDC } from './character'
import { applyDamageToEnemy } from './damage'
import { enemySaveRoll } from './savingThrows'

// Стоимость уже списана. Один бросок перегрузки применяется ко всем целям.
// Смерть и победу обрабатывает applyDamageToEnemy, переход хода остаётся у вызывающего.
export function applyOffensiveSpell(
  state: GameState,
  spellId: string,
  sp: Spell,
  targets: Enemy[],
  spend: number,
  evs: GameEvent[],
) {
  const effAb = castAbOf(state)
  const castMod = heroMod(state, effAb)
  const sDmg = sp.dmg ? scaleDie(sp.dmg.d, overLv(state)) : null // свыше 5-го — +1 кубик урона за уровень
  // Бонус живёт только в рамках текущего заклинания, даже при промахе.
  let overchannel = 0
  if (spend > 0) {
    const oc = rollDice(state, spend + 'd6')
    overchannel = oc.total
    evs.push({ t: 'overchannel', amt: oc.total, pts: spend })
    lg(
      state,
      state.name +
        ': Перегрузка — −' +
        spend +
        ' очк. колдовства: ' +
        dieStr(spend + 'd6', oc.parts) +
        ' = ' +
        oc.total +
        ' силового урона заклинанию.',
      'sys',
    )
  }
  for (const e of targets) {
    if (!e.alive) continue
    if (sp.attack && sp.dmg) {
      let bonus = spellAtkBonus(state)
      const parts = []
      if (state.fx.bless > 0) {
        const b = ri(state, 1, 4)
        bonus += b
        parts.push('благословение +' + b)
      }
      const adv = !!(state.fx.advNext || state.fx.hidden || e.advOn > 0)
      const r1 = ri(state, 1, 20),
        r2 = ri(state, 1, 20)
      const roll = adv ? Math.max(r1, r2) : r1
      const diceTxt = adv ? roll + '/' + (roll === r1 ? r2 : r1) + ' (преимущество)' : String(r1)
      const total = roll + bonus
      state.fx.advNext = false
      state.fx.hidden = false
      const crit = roll === 20,
        miss = roll === 1
      const hit = !miss && (crit || total >= e.ac)
      // sid/first — для анимаций в ui.js (fx.js): стиль заклинания и «первая ли цель
      // по всем» для AoE-взрыва. Поля аддитивные, бросков не добавляют — RNG-потоки целы
      evs.push({
        t: 'atk',
        who: 'hero',
        spell: sp.name,
        sid: spellId,
        first: e === targets[0],
        target: e.uid,
        roll,
        dice: adv ? [r1, r2, ...(roll !== r1 && roll !== r2 ? [roll] : [])] : [roll],
        bonus,
        parts,
        total,
        ac: e.ac,
        res: miss ? 'miss' : crit ? 'crit' : hit ? 'hit' : 'miss',
      })
      if (!hit) {
        lg(
          state,
          state.name +
            ': ' +
            sp.name +
            ' → ' +
            e.name +
            ': d20=' +
            diceTxt +
            ' + ' +
            bonus +
            ' = ' +
            total +
            ' vs КД ' +
            e.ac +
            ' — мимо.',
          'miss',
        )
        continue
      }
      let dmg = rollDice(state, sDmg!)
      if (crit) {
        const x2 = rollDice(state, sDmg!)
        dmg.parts = dmg.parts.concat(x2.parts)
      }
      let total2 = dmg.parts.reduce((a, b) => a + b, 0) + castMod
      const segs = [dieStr(sDmg!, dmg.parts) + (crit ? ' (крит ×2)' : '')]
      if (castMod) segs.push(modStr(castMod, ABIL_SHORT[effAb]))
      if (overchannel) {
        total2 += overchannel
        segs.push(modStr(overchannel, 'перегрузка'))
      }
      lg(
        state,
        state.name +
          ': ' +
          sp.name +
          ' → ' +
          e.name +
          ': d20=' +
          diceTxt +
          ' + ' +
          bonus +
          ' = ' +
          total +
          ' vs КД ' +
          e.ac +
          ' — ' +
          (crit ? 'критическое попадание!' : 'попадание!') +
          ' Урон: ' +
          segs.join(' ') +
          ' = ' +
          total2 +
          ' ' +
          (DMG_RU[sp.dmg.t] || sp.dmg.t),
        crit ? 'crit' : 'dmg',
      )
      state.dmgDealt += total2
      applyDamageToEnemy(state, e, total2, sp.dmg.t, evs, { crit, fromWeapon: false })
    } else if (sp.save) {
      const dc = spellDC(state)
      const ok = enemySaveRoll(state, e, sp.save.ab, dc, evs)
      let dmg = 0
      if (sp.dmg) {
        const r = rollDice(state, sDmg!)
        const base = r.total + castMod
        dmg = ok && sp.save.half ? Math.floor(base / 2) : base
        let calc =
          dieStr(sDmg!, r.parts) +
          (castMod ? ' ' + modStr(castMod, ABIL_SHORT[effAb]) : '') +
          ' = ' +
          base +
          (ok && sp.save.half ? ' → половина: ' + dmg : '')
        if (overchannel) {
          dmg += overchannel
          calc += ' + ' + overchannel + ' (перегрузка) = ' + dmg
        }
        evs.push({
          t: 'spellDmg',
          uid: e.uid,
          amt: dmg,
          dtype: sp.dmg.t,
          saved: ok,
          sid: spellId,
          first: e === targets[0],
        })
        lg(
          state,
          state.name +
            ': ' +
            sp.name +
            ' → ' +
            e.name +
            ': спасбросок ' +
            (ok ? 'удачный (половина)' : 'провален') +
            ' — ' +
            calc +
            ' ' +
            (DMG_RU[sp.dmg.t] || sp.dmg.t),
          ok ? 'info' : 'dmg',
        )
        if (dmg > 0) {
          state.dmgDealt += dmg
          applyDamageToEnemy(state, e, dmg, sp.dmg.t, evs, { saved: ok })
        }
      } else {
        lg(
          state,
          state.name +
            ': ' +
            sp.name +
            ' → ' +
            e.name +
            ': спасбросок ' +
            (ok ? 'удачный' : 'провален') +
            '.',
          ok ? 'info' : 'sys',
        )
      }
    }
    // эффекты по цели
    if (sp.eff && e.alive) {
      if (sp.eff.enemyDisadvNext && !e.disadNext) {
        e.disadNext = 1
        lg(state, e.name + ': следующая атака — с помехой.', 'info')
        evs.push({ t: 'fxnote', target: e.uid, text: 'Помеха' })
      }
      if (sp.eff.enemyAdv) {
        e.advOn = sp.eff.enemyAdv
        lg(
          state,
          e.name + ' озарён: атаки по нему с преимуществом (' + sp.eff.enemyAdv + ' раундов).',
          'info',
        )
        evs.push({ t: 'fxnote', target: e.uid, text: 'Озарён' })
      }
    }
  }
}
