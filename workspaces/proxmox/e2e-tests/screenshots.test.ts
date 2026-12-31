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

import path from 'node:path';

import { expect, test } from '@playwright/test';

/**
 * Takes the screenshots of docs/screenshots again, from the dev app and the
 * guests that `pve8` and `pve9` seed. Run it with `yarn screenshots:update`
 * while both Proxmox VE dev instances are up.
 */

const SCREENSHOTS_DIR = path.resolve(__dirname, '../docs/screenshots');

const WIDTH = 1440;
const MIN_HEIGHT = 900;
const MAX_HEIGHT = 6000;

/** The time the usage graphs get to draw their first live points. */
const SETTLE_MS = 6000;

/** The instance the detail pages are taken from, as host and as entity name. */
const HOST = 'localhost:8009';
const INSTANCE = 'localhost-8009';

const entity = (kind: string, name: string) =>
  `/catalog/default/${kind}/${name}`;
const instancePage = `/proxmox/instances/${encodeURIComponent(HOST)}`;

type Screenshot = {
  /** The file name, without its extension. */
  name: string;
  path: string;
  /** A text the page shows once it has loaded. */
  shows: string | RegExp;
};

const screenshots: Screenshot[] = [
  // The catalog integration
  {
    name: 'catalog-resources',
    path: '/?filters%5Bkind%5D=resource&filters%5Buser%5D=all',
    shows: /All Resources/i,
  },
  {
    name: 'catalog-entity-vm-overview',
    path: entity('resource', `${INSTANCE}-101`),
    shows: 'Virtual machine web-01 (101)',
  },
  {
    name: 'catalog-entity-vm-proxmox-tab',
    path: `${entity('resource', `${INSTANCE}-101`)}/proxmox`,
    shows: 'All configuration',
  },
  {
    name: 'catalog-entity-container-proxmox-tab',
    path: `${entity('resource', `${INSTANCE}-201`)}/proxmox`,
    shows: 'All configuration',
  },
  {
    name: 'catalog-entity-node-proxmox-tab',
    path: `${entity('resource', `${INSTANCE}-pve`)}/proxmox`,
    shows: 'Tasks',
  },
  {
    name: 'catalog-entity-instance-proxmox-tab',
    path: `${entity('resource', INSTANCE)}/proxmox`,
    shows: 'Quorum',
  },
  {
    name: 'catalog-entity-component-overview',
    path: entity('component', 'web-shop'),
    shows: 'Virtual machine web-01 (101)',
  },
  {
    name: 'catalog-entity-component-proxmox-tab',
    path: `${entity('component', 'web-shop')}/proxmox`,
    shows: 'All configuration',
  },
  {
    name: 'catalog-entity-missing-guest',
    path: entity('component', 'retired-service'),
    shows: '4242',
  },

  // The Proxmox page
  {
    name: 'proxmox-page-overview',
    path: '/proxmox/overview',
    shows: 'Top consumers',
  },
  { name: 'proxmox-page-guests', path: '/proxmox/guests', shows: 'web-01' },
  { name: 'proxmox-page-nodes', path: '/proxmox/nodes', shows: 'pve' },
  {
    name: 'proxmox-page-storages',
    path: '/proxmox/storages',
    shows: 'local',
  },
  {
    name: 'proxmox-page-instances',
    path: '/proxmox/instances',
    shows: 'Local Proxmox VE 9',
  },
  {
    name: 'proxmox-page-capacity',
    path: '/proxmox/capacity',
    shows: 'Local Proxmox VE 9',
  },
  {
    name: 'proxmox-page-maintenance',
    path: '/proxmox/maintenance',
    shows: 'pve',
  },
  { name: 'proxmox-page-reports', path: '/proxmox/reports', shows: 'web-01' },
  {
    name: 'proxmox-page-guest-details',
    path: `${instancePage}/guests/101`,
    shows: 'All configuration',
  },
  {
    name: 'proxmox-page-node-details',
    path: `${instancePage}/nodes/pve`,
    shows: 'Tasks',
  },
  {
    name: 'proxmox-page-instance-details',
    path: instancePage,
    shows: 'Quorum',
  },
];

test.describe('screenshots', { tag: '@screenshot-update' }, () => {
  test.use({ viewport: { width: WIDTH, height: MIN_HEIGHT } });

  for (const screenshot of screenshots) {
    test(screenshot.name, async ({ page }) => {
      await page.goto(screenshot.path);
      await expect(page.getByText(screenshot.shows).first()).toBeVisible({
        timeout: 30_000,
      });
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(SETTLE_MS);

      // Backstage scrolls inside the page, which a full page screenshot would
      // cut off. Make the viewport as tall as the tallest element instead.
      const height = await page.evaluate(() =>
        Math.max(
          ...Array.from(document.querySelectorAll('*'), e => e.scrollHeight),
        ),
      );
      await page.setViewportSize({
        width: WIDTH,
        height: Math.min(Math.max(height, MIN_HEIGHT), MAX_HEIGHT),
      });

      await page.screenshot({
        path: path.join(SCREENSHOTS_DIR, `${screenshot.name}.png`),
        animations: 'disabled',
      });
    });
  }
});
