import { checkVictory } from './character'
import { healHero } from './character'
import type { GameState } from './types'
import { ri, rfloat, rollDice } from './dice'
import {
  healPreview,
  REST_CD,
  heroMod,
  heroSaveBonus,
  hasProp,
  knowsArmorCat,
  canWearArmor,
  armorFeatPrevName,
  armorFeatLocked,
  featClassLock,
  featPoolFor,
  featChoiceAvailable,
  heroAC,
  adaptACBase,
  heroAtkAbility,
  heroAttackBonus,
  heroDmgExpr,
  sneakDice,
  spellWeaponBonus,
  spellAtkBonus,
  spellDC,
  maxSlotCircle,
  slotsLeft,
  featUnlocked,
  hasFeat,
  knownSpells,
  previewASI,
  applyASI,
  applyFeat,
} from './character'
import {
  newItem,
  itemName,
  itemValue,
  potionCount,
  gainLootItem,
  itemDesc,
  plusMaxFor,
  rarityRoll,
  attachProps,
  equipItem,
  unequipItem,
  twohandShieldFix,
} from './items'
import { newGame } from './creation'
import {
  floorOf,
  floorData,
  bossForFloor,
  miniBossForFloor,
  scaleFor,
  curseEasy,
  curseProtected,
  curseOnEnter,
  curseBuffEnemy,
  roomInFloor,
  roomDef,
  rosterMaxEff,
  bossClampMin,
  enemyType,
  classEnemySwap,
  expectLevel,
  shouldSummonShadow,
  spawnShadow,
  spawnEnemy,
} from './dungeon'
import {
  shopGoldRef,
  shopGearPrice,
  makeMerchant,
  merchantHold,
  merchantBuy,
  merchantSell,
  merchantBack,
} from './merchant'
import { searchRoom } from './discoveries'
import { santaGift, useFountain, longRest, shortRest } from './rest'
import { enterRoom } from './roomEntry'
import { advance, passThreeDoors } from './exploration'
import { enterSection, sectionAdvance, sectionExit, openSectionChest } from './sections'
import { slotBetGold, slotPrice, slotOutcome, slotPrize, slotSpinGold, slotSpinItem } from './altar'
import { openChest, openVaultChest } from './chests'
import { toCity, tavernEnter, floorPickerOptions, jumpToFloor } from './tavern'
import { currentTurn, isHeroTurn, aliveEnemies, heroTurnStartReset } from './combat'
import { applyHeroCC } from './savingThrows'
import { applyDamageToEnemy, applyDamageToHero, heroDies } from './damage'
import { grantTalisman } from './talisman'
import { endCombatVictory } from './victory'
import { guardHeroTurn, pickTarget } from './heroTurn'
import { playerAttack, flee } from './actions'
import { useAbility } from './abilities'
import { usePotion, useScroll } from './consumables'
import { endHeroTurn, overchannelLimit, castSpell } from './spells'
import { enemyTurn } from './enemyTurn'

// публичный интерфейс движка
export const Engine = {
  newGame,
  enterRoom,
  advance,
  playerAttack,
  useAbility,
  overchannelLimit,
  castSpell,
  usePotion,
  useScroll,
  flee,
  endHeroTurn,
  enemyTurn,
  isHeroTurn,
  currentTurn,
  aliveEnemies,
  shortRest,
  longRest,
  searchRoom,
  useFountain,
  openChest,
  openVaultChest,
  merchantBuy,
  merchantSell,
  makeMerchant,
  merchantHold,
  merchantBack,
  equipItem,
  unequipItem,
  twohandShieldFix,
  previewASI,
  applyASI,
  applyFeat,
  hasFeat,
  canWearArmor,
  knowsArmorCat,
  armorFeatLocked,
  armorFeatPrevName,
  // v=20261213k: классовые ограничения черт (модалка UI + сценарии logcheck)
  featClassLock,
  featPoolFor,
  featChoiceAvailable,
  heroAC,
  adaptACBase,
  heroAttackBonus,
  heroDmgExpr,
  heroSaveBonus,
  heroMod,
  heroAtkAbility,
  spellAtkBonus,
  spellDC,
  spellWeaponBonus,
  hasProp,
  slotsLeft,
  maxSlotCircle,
  knownSpells,
  healPreview, // v=20261214s: текущие кубики лечения для карточки гримуара
  sneakDice,
  itemName,
  itemValue,
  itemDesc,
  newItem,
  rollDice,
  ri,
  rfloat,
  floorData,
  floorOf,
  bossForFloor,
  scaleFor,
  featUnlocked,
  roomDef,
  roomInFloor,
  // v=20261213h: clamp боссов этажа (хелперы для зондов и logcheck)
  bossClampMin,
  rosterMaxEff,
  guardHeroTurn,
  pickTarget,
  healHero,
  heroDies,
  applyHeroCC,
  grantTalisman,
  enemyType,
  classEnemySwap,
  // v=20261214m: «Тень Бездны» — кривая этажа/детект/спавн (зонд probe-shadow, логчек 56)
  expectLevel,
  shouldSummonShadow,
  spawnShadow,
  curseEasy,
  curseOnEnter,
  curseBuffEnemy,
  curseProtected,
  applyDamageToHero,
  applyDamageToEnemy,
  heroTurnStartReset,
  // v=20261213a: три двери/секция, мини-босс, чары по уровню, победа, таверна/пикер
  plusMaxFor,
  rarityRoll,
  attachProps,
  miniBossForFloor,
  enterSection,
  sectionAdvance,
  sectionExit,
  openSectionChest,
  passThreeDoors,
  // v=20261215s: Азартный зал — игровой автомат (экспорт для logcheck SLOT65)
  slotBetGold,
  slotPrice,
  slotOutcome,
  slotPrize,
  slotSpinGold,
  slotSpinItem,
  // v=20261215ac: Дед Мороз v2 — редкости подарков 60/30/10 (сценарий logcheck SANTA68)
  santaGift,
  jumpToFloor,
  tavernEnter,
  floorPickerOptions,
  toCity,
  checkVictory,
  // v=20261213b: экспорт для logcheck — снятие дебафов монстров после боя
  endCombatVictory,
  // v=20261213h: экспорт для logcheck — спавн врага (сценарий clamp BAL36)
  spawnEnemy,
  // v=20261213i: кап зелий — счётчик и точка получения (сценарий BAL37);
  // цены торговца — референс золота уровня и формула (BAL34/BAL37)
  potionCount,
  gainLootItem,
  shopGoldRef,
  shopGearPrice,
  serialize: (s: GameState) => JSON.stringify(s),

  REST_CD,
}
