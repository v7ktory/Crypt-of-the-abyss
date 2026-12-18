import { defineConfig, devices } from '@playwright/test'
const port = Number(process.env.PREVIEW_PORT || 4173)
const baseURL = `http://127.0.0.1:${port}/Crypt-of-the-abyss/`
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 90000,
  expect: { timeout: 12000 },
  workers: 1,
  use: { baseURL, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  webServer: {
    command: `npm run preview -- --port ${port} --host 127.0.0.1 --strictPort`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], launchOptions: { args: ['--enable-unsafe-swiftshader'] } },
    },
    { name: 'firefox', testIgnore: '**/extended.spec.ts', use: { ...devices['Desktop Firefox'] } },
    {
      name: 'webkit',
      testIgnore: '**/extended.spec.ts',
      use: { ...devices['Desktop Safari'], launchOptions: { executablePath: process.env.WEBKIT_BIN } },
    },
    { name: 'touch', testIgnore: '**/extended.spec.ts', use: { ...devices['Pixel 7'] } },
    {
      name: 'mobile-webkit',
      testIgnore: '**/extended.spec.ts',
      use: { ...devices['iPhone 13'], launchOptions: { executablePath: process.env.WEBKIT_BIN } },
    },
  ],
})
