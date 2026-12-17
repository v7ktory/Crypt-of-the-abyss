import { anaconda, ashworm } from './bestiary/coils'
import { abyss } from './bestiary/abyss'
import { horde } from './bestiary/horde'
import { beast } from './bestiary/beasts'
import { soldier } from './bestiary/legion'

const sprites = {}
const prints = new Map()
function register(keys, draw, scale = 0.378) {
  for (const key of keys.split(' ')) {
    sprites[key] = (gear) => {
      const variant =
        (key === 'bandit' && gear?.id === 'eric_pinsow') ||
        (key === 'dragon' && gear?.id === 'ancient_white_dragon')
          ? gear.id
          : key
      if (!prints.has(variant))
        prints.set(
          variant,
          `<ellipse cx="50" cy="136" rx="47" ry="5" fill="url(#ddShadow)"/><g transform="translate(50 135) scale(${scale}) translate(-150 -286)" class="be-model be-${key}" data-kind="${variant}" stroke-linejoin="round" stroke-linecap="round">${draw(variant)}</g>`,
        )
      return prints.get(variant)
    }
  }
}
register('bandit skeleton goblin hobgoblin deathknight rustedbaron erarkh', soldier)
register('orc firegiant', soldier, 0.352)
register('rat werewolf padalshchik basilisk dragon kobold', beast, 0.324)
register('zombie mummy ghoul ghast troll ogre nalfeshnee hezrou', horde, 0.367)
register(
  'harpy vrock erinni cornugon glabrezu icedevil pitfiend marilith sirena specter fireelemental',
  abyss,
  0.33,
)
register('anaconda', anaconda, 0.338)
register('ashworm', ashworm, 0.338)
export const EnemyArt = { defs: '', sprites }
