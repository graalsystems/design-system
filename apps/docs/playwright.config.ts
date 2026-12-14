// SPDX-License-Identifier: Apache-2.0
import { defineConfig } from '@playwright/test';

const PORT = 5174;

export default defineConfig({
  testDir: './e2e',
  // Screenshots are attachments of the report, never committed baselines.
  snapshotPathTemplate: '{testDir}/__unused__/{arg}{ext}',
  outputDir: './test-results',
  reporter: [['list'], ['html', { open: 'never' }]],
  fullyParallel: true,
  retries: 0,
  timeout: 30_000,
  use: {
    baseURL: `http://localhost:${PORT}`,
    viewport: { width: 1280, height: 900 },
    deviceScaleFactor: 1,
    trace: 'off',
  },
  // Builds the app and serves the build: the workspace packages must be built first (`pnpm -r build`).
  webServer: {
    command: `pnpm exec vite build && pnpm exec vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env['CI'],
    timeout: 180_000,
  },
});
