import { ABIL_SHORT, CURSE, ENEMIES } from '../engine/data'
import type { FuryMove } from '../content/fury'
import type { Enemy } from '../engine/types'
import { signed } from './heroView'
import type { PopupRow } from './popupView'

const DMG_NOM: Record<string, string> = {
  slashing: 'рубящий',
  piercing: 'колющий',
  bludgeoning: 'дробящий',
  fire: 'огонь',
  cold: 'холод',
  necrotic: 'некротический',
  psychic: 'психический',
  poison: 'яд',
  thunder: 'гром',
  radiant: 'излучение',
  acid: 'кислота',
  force: 'силовой',
}

export function enemyRows(e: Enemy, move?: FuryMove) {
  const base = ENEMIES[e.id]
  const items: PopupRow[] = []
  const role = e.shadow
    ? 'Отражение твари, забредшей слишком глубоко.'
    : e.mini
      ? 'Хранитель секции — опыт и золото ×2.'
      : e.boss
        ? 'Страж этажа.'
        : ''
  const stats = [
    'Вид: ' + base.name,
    !e.shadow && 'Опыт: ' + base.xp,
    'КД: ' + e.ac,
    'Хиты: ' + Math.max(0, e.hp) + '/' + e.maxHp,
    'Инициатива: ' + signed(base.init),
  ]
  items.push({
    label: (e.boss ? '👑 ' : e.mini ? '⚔ ' : '') + e.name,
    tag: 'CR ' + base.cr,
    desc: [role, stats.filter(Boolean).join(' · ')].filter(Boolean).join(' '),
  })
  if (move) {
    const attack = base.attacks[move.index]
    items.push({
      label: 'Ярость · ' + move.name,
      tag:
        e.furyCd === undefined ? 'при 50% хитов' : e.furyCd === 0 ? 'приём готов' : 'до приёма · ' + e.furyCd,
      desc: `В первый ход ярости и далее каждый третий ход вместо обычного действия — «${attack.name}»${attack.count ? ' ×' + attack.count : ''}. Первый удар наносит на ${move.damage} больше урона до сольной поправки. Тип урона — ${DMG_NOM[move.type]}.`,
    })
  }
  if (e.caster && e.spell) {
    const s = e.spell
    items.push({
      label: '✦ ' + s.name,
      tag: s.dice + ' · СЛ ' + s.dc,
      desc:
        'Заклинание Бездны (' +
        (DMG_NOM[s.t] || s.t) +
        ' урон): спасбросок ' +
        (ABIL_SHORT[s.save] || s.save) +
        ', игнорирует КД; половина урона при успехе. ' +
        (move ? 'Творит во все ходы без приёма ярости.' : 'Творит каждый раунд.'),
    })
  } else {
    for (const a of base.attacks) {
      items.push({
        label: a.name + (a.count && a.count > 1 ? ' ×' + a.count : ''),
        tag: '+' + a.bonus + ' · ' + a.dmg,
        desc:
          'Урон: ' +
          (DMG_NOM[a.t] || a.t) +
          (a.ranged ? ' · дальняя атака' : '') +
          (a.onHit?.note ? ' — ' + a.onHit.note : ''),
      })
    }
    for (const sp of base.special ?? []) {
      const bits: string[] = []
      if (sp.recharge) bits.push('перезарядка ' + sp.recharge.join('–'))
      if (sp.cd) bits.push('каждый ' + sp.cd + '-й ход')
      if (sp.once) bits.push('раз за бой')
      if (sp.amt) bits.push(sp.amt + ' хитов/ход')
      items.push({ label: sp.name || 'Регенерация', tag: bits.join(' · '), desc: sp.note || '' })
    }
  }
  if (e.curse) {
    items.push({
      label: '☠ Кровавое проклятие',
      tag: 'комната проклята',
      desc:
        '+' +
        e.curse.atk +
        ' к атаке, +' +
        e.curse.dmg +
        ' урона каждым попаданием, макс. хиты увеличены на ' +
        Math.round(CURSE.hpPct * 100) +
        '%.',
    })
  }
  if (base.vuln?.length) {
    items.push({
      label: 'Уязвимость',
      desc: 'Получает увеличенный урон: ' + base.vuln.map((t) => DMG_NOM[t] || t).join(', '),
    })
  }
  return items
}
