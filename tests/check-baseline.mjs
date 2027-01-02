// Optional independent audit. Requires the source commit in local Git history.
import { execFileSync } from 'node:child_process'
import { runInNewContext } from 'node:vm'
import { createHash } from 'node:crypto'
import { deepStrictEqual } from 'node:assert'
import { replay } from './fixtures/trace.js'
import fixtures from './fixtures/legacy.json' with { type: 'json' }
const source = 'b23cf0b8a5bc2c1afe245c3f24f6f8a99de53fda'
const read = (name) => execFileSync('git', ['show', source + ':js/' + name + '.js'], { encoding: 'utf8' })
const engine = runInNewContext(read('data') + '\n' + read('engine') + '\n;Engine')
let count = 0
for (const { cls, gender, room, seed, steps } of fixtures) {
  const captured = replay(engine, cls, seed, room, gender)
  deepStrictEqual(
    captured.map(({ seed, events, save }) => [
      seed,
      events.map((e) => e.t).join(' '),
      createHash('sha256')
        .update(save + JSON.stringify(events))
        .digest('hex'),
    ]),
    steps,
    cls + ' ' + gender + ' ' + seed,
  )
  count += captured.length
}
console.log(count, 'transitions matched', source)
