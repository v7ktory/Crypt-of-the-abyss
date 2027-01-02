import { Sound } from '../audio/sound'
import { playback } from '../renderer/playback'
import type { GameEvent } from '../engine/types'
import type { Effects } from './sceneEffects'
const REEL_SYMS = ['⚔', '🛡', '💎', '🔮', '🗝', '🪙', '🎲', '☠', '👹', '🔥', '🩸']
const REEL_OUT: Record<string, string[]> = {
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
}
export async function playReels(ev: Extract<GameEvent, { t: 'reels' }>, effects: Effects) {
  const { banner, floatAt, sleep } = effects
  const speed = effects.tempo()
  const m = document.querySelector<HTMLElement>('#sc-prop .slot-machine')
  if (speed !== 0) Sound.dice(speed)
  const out = REEL_OUT[ev.outcome] || REEL_OUT.nothing
  const rnd = () => REEL_SYMS[Math.floor(Math.random() * REEL_SYMS.length)]

  const dice = Array.from(m?.querySelectorAll<HTMLElement>('.sm-die') ?? [])
  await Promise.all(
    dice.map(async (el, i) => {
      el.classList.remove('thrown', 'land')
      el.style.animationDelay = ''
      const face = el.querySelector('span')!
      if (speed) {
        void el.offsetWidth
        el.style.animationDelay = (i * 0.07) / speed + 's'
        el.classList.add('thrown')
        const stop = performance.now() + (1450 * (0.45 + i * 0.275)) / speed
        while (!playback.instant && performance.now() < stop) {
          face.textContent = rnd()
          await playback.wait(Math.min(65, stop - performance.now()))
        }
      }
      face.textContent = out[i]
      el.classList.remove('thrown')
      el.classList.add('land')
    }),
  )
  const win =
    ['refund', 'double', 'rare', 'unique', 'common', 'healFull', 'healHalf'].indexOf(ev.outcome) >= 0
  if (m) {
    m.classList.remove('sm-win', 'sm-lose')
    void m.offsetWidth
    m.classList.add(win ? 'sm-win' : 'sm-lose')
  }
  const result = { faces: out, win } // v=20261216j — результат держим до следующего броска
  const big =
    ev.outcome === 'unique' || ev.outcome === 'rare' || ev.outcome === 'double' || ev.outcome === 'healFull'
  const labels: Record<string, string> = {
    nothing: 'Пусто. Алтарь забирает ставку.',
    refund: 'Алтарь возвращает ставку.',
    double: 'УДВОЕНИЕ СТАВКИ!',
    rare: 'РЕДКОЕ СНАРЯЖЕНИЕ!',
    unique: 'ЛЕГЕНДАРНОЕ СНАРЯЖЕНИЕ!',
    common: 'Обычное снаряжение.',
    healFull: (ev.healed ?? 0) > 0 ? 'ПОЛНОЕ ИСЦЕЛЕНИЕ!' : 'Хиты и так полны.',
    healHalf: 'Половина хитов восстановлена.',
    hpLoss:
      (ev.hurt ?? 0) > 0 ? 'Тьма царапает вас: −' + ev.hurt + ' хитов.' : 'Кубы замерли — тьма прошла мимо.',
    combat: 'Из-под кубов вырвался враг!',
  }
  const txt = labels[ev.outcome] ?? ''
  banner('🎲 ' + txt, big ? '' : 'small', big ? 1800 : 1200)
  if (ev.betKind === 'gold' && ev.amt) {
    if (ev.outcome === 'double' || ev.outcome === 'refund') floatAt('hero', '+' + ev.back + ' зол.', 'goldf')
    else if (ev.outcome === 'nothing') floatAt('hero', '−' + ev.amt + ' зол.', 'note')
  }
  // v=20261215t: потеря хитов — красный флоат (лечение рисует событие 'heal' движка:
  // золотые искры + «+N Азартный зал»)
  if (ev.outcome === 'hpLoss' && (ev.hurt ?? 0) > 0) floatAt('hero', '−' + ev.hurt + ' хитов', 'note')
  await sleep(win ? 800 : 500)
  return result
}
