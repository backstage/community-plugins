/*
 * Copyright 2026 The Backstage Authors
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { defineConfig } from '@playwright/test';

const baseURL = process.env.PLAYWRIGHT_URL ?? 'http://localhost:3000';

const SCREENSHOT_UPDATE_TAG = /@screenshot-update/;
const updatesScreenshots = process.argv.some(arg =>
  SCREENSHOT_UPDATE_TAG.test(arg),
);

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: 'e2e-tests',
  testMatch: '*.test.ts',

  timeout: 60_000,

  expect: {
    timeout: 5_000,
  },

  // What is tagged `@screenshot-update` rewrites docs/screenshots, so it only
  // runs when it is asked for by its tag, as `yarn screenshots:update` does.
  // The command line cannot lift a `grepInvert` of the configuration again.
  grepInvert: updatesScreenshots ? undefined : SCREENSHOT_UPDATE_TAG,

  // Start the dev apps, or use the ones that already run. Both need one of
  // the Proxmox VE dev instances of `pve8` and `pve9`.
  webServer: [
    {
      command:
        'yarn workspace @backstage-community/plugin-proxmox-backend start',
      url: 'http://localhost:7007/.backstage/health/v1/readiness',
      reuseExistingServer: true,
      timeout: 180_000,
    },
    {
      command: 'yarn workspace @backstage-community/plugin-proxmox start',
      url: baseURL,
      reuseExistingServer: true,
      timeout: 180_000,
    },
  ],

  forbidOnly: !!process.env.CI,

  retries: process.env.CI ? 2 : 0,

  reporter: [['html', { open: 'never', outputFolder: 'e2e-test-report' }]],

  use: {
    baseURL,
    channel: 'chromium',
    actionTimeout: 0,
    screenshot: 'only-on-failure',
    trace: 'on-first-retry',
  },

  outputDir: 'node_modules/.cache/e2e-test-results',
});
