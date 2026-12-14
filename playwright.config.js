// Browser checks for the Advent House: the built-in ?selftest across all 24 scenes, and the gift link round trip,
// on desktop Chrome; plus the touch paths (Play menu, gift dialog, door taps, caption fold, village pinch) on an emulated iPad.
// WebGL runs on SwiftShader in headless Chromium, so the scenes really render, just slowly.
const { defineConfig, devices } = require('@playwright/test');
const PORT = 8124;
module.exports = defineConfig({
  snapshotPathTemplate: '{testDir}/screenshots/{arg}{ext}',
  testDir: 'tests',
  timeout: 240_000,
  expect: { timeout: 15_000 },
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: process.env.PW_CHANNEL || 'chromium', // the full browser in new headless mode: closer to real Chrome's WebGL
    launchOptions: { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] }, testIgnore: /tablet\.spec/ },
    // an iPad's size, touch screen and coarse pointer, in Chromium. Pixel ratio 1: software WebGL manages 0.25 fps at 2,
    // and the GPU (and Safari itself) can't be emulated anyway
    { name: 'tablet', use: { ...devices['iPad Pro 11 landscape'], browserName: 'chromium', deviceScaleFactor: 1 }, testMatch: /(play-menu|tablet)\.spec/ }, // the gift round trip is heavy and not touch-specific: it runs on desktop only
  ],
  webServer: { command: 'node server.js', env: { PORT: String(PORT) }, url: `http://localhost:${PORT}`, reuseExistingServer: !process.env.CI },
});
