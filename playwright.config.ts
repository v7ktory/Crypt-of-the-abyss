import { availableParallelism } from 'node:os'
import { defineConfig, devices } from '@playwright/test'
const port = Number(process.env.PREVIEW_PORT || 4173)
const baseURL = `http://127.0.0.1:${port}/Crypt-of-the-abyss/`
// На Linux-раннере с четырьмя ядрами делим программный WebGL между
// двумя браузерами. На небольших машинах и локально оставляем один процесс.
const parallel = !!process.env.CI && process.platform === 'linux' && availableParallelism() >= 4
if (parallel) process.env.LP_NUM_THREADS ??= '2'
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 90000,
  expect: { timeout: 12000 },
  workers: parallel ? 2 : 1,
  reporter: 'list',
  use: { baseURL, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  webServer: {
    command: `npm run preview -- --port ${port} --host 127.0.0.1 --strictPort`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1920, height: 1080 },
        launchOptions: { args: ['--enable-unsafe-swiftshader'] },
      },
    },
    {
      name: 'firefox',
      testIgnore: '**/extended.spec.ts',
      use: { ...devices['Desktop Firefox'], viewport: { width: 1920, height: 1080 } },
    },
    {
      name: 'webkit',
      // Два одновременных прогона на программном WebGL задерживают кадры
      // даже у соседних тестов. Chromium и Firefox могут идти параллельно.
      workers: 1,
      testIgnore: '**/extended.spec.ts',
      use: {
        ...devices['Desktop Safari'],
        trace: { mode: 'retain-on-failure', screenshots: false },
        viewport: { width: 1920, height: 1080 },
        launchOptions: { executablePath: process.env.WEBKIT_BIN },
      },
    },
  ],
})
