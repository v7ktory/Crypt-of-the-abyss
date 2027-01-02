import { expect, it } from 'vitest'
import { ABYSS_BANDS, FLOORS } from '../../src/content/floors'
import { halls, rifts } from '../../src/content/halls'
import { chamberAir, hallAt } from '../../src/renderer/hall'

it('для каждого этажа и каждого диапазона Бездны задано освещение', () => {
  expect(halls).toHaveLength(FLOORS.length)
  expect(rifts).toHaveLength(ABYSS_BANDS.length)
  FLOORS.forEach((_, i) => expect(hallAt(i + 1)).toBe(halls[i]))
  ABYSS_BANDS.forEach(({ from, to }, i) => {
    expect(hallAt(from)).toBe(rifts[i])
    expect(hallAt(to)).toBe(rifts[i])
  })
  expect(hallAt(10000)).toBe(rifts.at(-1))
  for (const { gate, sky, torch, trim, rock } of [...halls, ...rifts])
    for (const color of [gate, sky, torch, trim, rock]) expect(color).toMatch(/^#[a-f0-9]{6}$/i)
})

it('расположение частиц зависит от комнаты и секции и воспроизводится при возврате', () => {
  const motes = chamberAir(4, 0)
  expect(chamberAir(5, 0)).not.toEqual(motes)
  expect(chamberAir(4, 1)).not.toEqual(motes)
  expect(chamberAir(4, 0)).toEqual(motes)
})
