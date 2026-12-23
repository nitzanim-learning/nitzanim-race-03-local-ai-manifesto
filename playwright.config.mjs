import { defineConfig } from '@playwright/test';
const live = process.env.LIVE_URL;
const local = 'http://127.0.0.1:8123';
export default defineConfig({
  testDir: './tests/e2e', timeout: 30_000, fullyParallel: true, workers: 2,
  reporter: [['list'], ['html', {open: 'never'}]],
  use: {
    baseURL: live || local, reducedMotion: 'reduce', trace: 'retain-on-failure',
    launchOptions: process.env.CHROME_BIN ? {executablePath: process.env.CHROME_BIN} : {},
  },
  projects: [
    {name: 'mobile-320', use: {viewport: {width: 320, height: 700}, isMobile: true, hasTouch: true}},
    {name: 'mobile-375', use: {viewport: {width: 375, height: 812}, isMobile: true, hasTouch: true}},
    {name: 'desktop-1440', use: {viewport: {width: 1440, height: 1000}}},
  ],
  webServer: live ? undefined : {command: 'python3 -m http.server 8123 -d site', url: local, reuseExistingServer: !process.env.CI},
});
