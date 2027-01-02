// Inputs are identical to the VM capture at b23cf0b, including enemy initiative.
export function replay(E, cls, seed, room = 0, gender = 'm') {
  const state = E.newGame({
    cls,
    name: 'Nara',
    gender,
    seed,
    stats: { str: 15, dex: 14, con: 13, wis: 12, int: 8, cha: 10 },
  })
  if (room) {
    state.room = room
    state.level = Math.min(99, E.floorOf(room) + 2)
    state.maxHp = state.hp = state.level * 10
  }
  const snapshots = []
  function record(events) {
    snapshots.push({ seed: state.seed, events: JSON.parse(JSON.stringify(events)), save: E.serialize(state) })
  }
  record([])
  record(E.enterRoom(state))
  for (let turn = 0; turn < 16 && state.phase === 'combat'; turn++) {
    const events = E.isHeroTurn(state)
      ? cls === 'sorcerer' && !state.cast2Offered
        ? E.castSpell(state, 'firebolt', {})
        : E.playerAttack(state, {})
      : E.enemyTurn(state)
    record(events)
  }
  if (state.phase === 'explore') record(E.advance(state))
  return snapshots
}
