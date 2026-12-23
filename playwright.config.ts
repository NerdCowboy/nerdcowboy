import { defineConfig, devices } from '@playwright/test'

const PORT = 4322

export default defineConfig({
  forbidOnly: true,
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  reporter: 'list',
  retries: 0,
  testDir: 'e2e',
  use: {
    baseURL: `http://localhost:${PORT}`,
    contextOptions: { reducedMotion: 'reduce' },
  },
  webServer: {
    command: `pnpm exec astro preview --port ${PORT}`,
    reuseExistingServer: true,
    url: `http://localhost:${PORT}`,
  },
})
