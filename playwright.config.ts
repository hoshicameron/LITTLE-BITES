import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests drive the real game in Chromium. Rendering happens through
 * SwiftShader in CI containers, so every test advances the simulation with the
 * `window.__LB__.advance()` debug hook instead of waiting for real time.
 */
export default defineConfig({
  testDir: './tests/e2e',
  timeout: 180_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:12000',
    viewport: { width: 1440, height: 900 },
    launchOptions: {
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    },
    screenshot: 'only-on-failure',
    trace: 'off',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run dev -- --port 12000 --strictPort',
    url: 'http://127.0.0.1:12000',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
