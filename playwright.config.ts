import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  workers: 2,
  reporter: 'list',
  use: {
    channel: process.env.BROWSER_CHANNEL || 'chrome',
    baseURL: 'http://127.0.0.1:4189',
    viewport: { width: 1440, height: 900 },
    locale: 'ru-RU',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'node server/index.ts',
    url: 'http://127.0.0.1:4189',
    env: { HOST: '127.0.0.1', PORT: '4189', BOOKINGS_DIR: 'test-results/bookings' },
  },
})
