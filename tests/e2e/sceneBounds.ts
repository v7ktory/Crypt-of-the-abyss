import { expect, type Page } from '@playwright/test'

// Before/after snapshots miss transient shifts when a command or Skip appears.
// Reading the painted rectangle also detects movement caused by CSS transforms.
export async function recordFrames(page: Page) {
  const arena = page.locator('#stage-col > #scene:only-child')
  await expect(arena).toBeVisible()
  return arena.evaluateHandle(async (scene) => {
    await document.fonts.ready
    const column = scene.parentElement!
    const nodes = [...scene.querySelectorAll<SVGElement>('.hero-sp,.enemy-sp')]
    const tracks = nodes.map(() => [0])
    const frames = new Set<string>()
    let raf = 0
    function sample() {
      // Include both bounds. A permanent footer or gap fails even if it stays still.
      for (const element of [column, scene]) {
        const { x, y, width, height } = element.getBoundingClientRect()
        frames.add([x, y, width, height].join('/'))
      }
      nodes.forEach((node, i) => {
        const x = Math.abs(Number(node.dataset.offset || 0))
        if (tracks[i].at(-1) !== x) tracks[i].push(x)
      })
    }
    function tick() {
      sample()
      raf = requestAnimationFrame(tick)
    }
    tick()
    return () => {
      cancelAnimationFrame(raf)
      sample()
      return { bounds: [...frames], tracks }
    }
  })
}

export async function watchRoom(page: Page) {
  const frames = await recordFrames(page)
  return async () => {
    await expect(page.locator('#btn-advance')).toBeEnabled()
    const { bounds } = await frames.evaluate((stop) => stop())
    expect(bounds, 'Arena x/y/width/height across the room interaction').toHaveLength(1)
  }
}
