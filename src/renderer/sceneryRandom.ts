// Отдельная последовательность декораций не расходует игровые броски.
export function sceneryRandom(state: number) {
  return () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296
}
