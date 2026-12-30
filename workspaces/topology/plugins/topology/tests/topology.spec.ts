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
import { expect, Page, test, type BrowserContext } from '@playwright/test';

import { Common, isNfsAppMode } from './utils/topologyHelper';
import { getTranslations, TopologyMessages } from './utils/translations';

const TOPOLOGY_NODES = {
  deployments: [
    'test-deployment',
    'daemonset-testing',
    'hello-world-45',
    'pi',
    'hello-world',
    'example-ss',
  ],
  virtualMachines: ['fedora-turquoise-rooster-85', 'win2k22-purple-aphid-31'],
  example: 'example',
} as const;

test.describe('Topology plugin', () => {
  let context: BrowserContext;
  let page: Page;
  let common: Common;
  let translations: TopologyMessages;

  test.beforeAll(async ({ browser }, testInfo) => {
    const locale = testInfo.project.use.locale as string | undefined;
    context = await browser.newContext(locale ? { locale } : {});
    page = await context.newPage();
    common = new Common(page);
    await common.loginAsGuest();

    const currentLocale =
      locale ?? (await page.evaluate(() => globalThis.navigator.language));

    translations = getTranslations(currentLocale);
    await common.switchToLocale(currentLocale);
  });

  test.afterAll(async () => {
    await context?.close();
  });

  test.describe('Missing permissions page', () => {
    test('shows missing permissions error', async ({}, testInfo) => {
      await common.navigateToMissingPermissions();

      if (isNfsAppMode()) {
        await expect(
          page.getByRole('heading', { name: 'permission-denied' }),
        ).toBeVisible({ timeout: 30000 });
        return;
      }

      await expect(
        page.getByText(translations.permissions.missingPermission, {
          exact: true,
        }),
      ).toBeVisible({ timeout: 60000 });
      await expect(page.getByText('kubernetes.clusters.read')).toBeVisible();
      await expect(page.getByText('kubernetes.resources.read')).toBeVisible();
      await expect(
        page.getByRole('button', { name: translations.permissions.goBack }),
      ).toBeVisible();
      await common.a11yCheck(testInfo);
    });
  });

  test.describe('Topology view', () => {
    test.beforeEach(async () => {
      await common.navigateToTopologyView();
    });

    test('displays header and cluster controls', async ({}, testInfo) => {
      await expect(
        page.getByRole('heading', { name: 'backstage' }),
      ).toBeVisible();
      const topology = page.locator('.pf-ri__topology');
      await expect(topology).toBeVisible();
      const box = await topology.boundingBox();
      const viewport = page.viewportSize();
      expect(box?.height).toBeGreaterThan(200);
      expect(viewport).toBeTruthy();
      // Legacy harness uses @backstage/ui PluginHeader + Header (taller chrome
      // than NFS), so allow a larger bottom gap there.
      const maxBottomGap = isNfsAppMode() ? 120 : 250;
      expect(viewport!.height - (box!.y + box!.height)).toBeLessThan(
        maxBottomGap,
      );
      const topologyToolbar = page.locator('.pf-topology-view__view-toolbar');
      await expect(
        topologyToolbar.getByRole('button', {
          name: translations.toolbar.selectCluster,
        }),
      ).toBeVisible();
      await expect(topologyToolbar).toMatchAriaSnapshot(`
        - button "${translations.toolbar.selectCluster}"
        - button "${translations.toolbar.displayOptions}"
        `);
      await common.a11yCheck(testInfo);
    });

    test('shows available clusters in selector', async () => {
      await page
        .getByRole('button', { name: translations.toolbar.selectCluster })
        .click();
      await expect(
        page.getByRole('option', { name: 'mock-cluster' }),
      ).toBeVisible();
      await page.keyboard.press('Escape');
    });

    test('displays zoom and view controls', async () => {
      const controlBar = page.locator('.pf-topology-control-bar');
      const controlBarButtons = [
        translations.controlBar.zoomIn,
        translations.controlBar.zoomOut,
        translations.controlBar.fitToScreen,
        translations.controlBar.resetView,
      ];

      for (const buttonName of controlBarButtons) {
        await expect(
          controlBar.getByRole('button', {
            name: buttonName,
            exact: true,
          }),
        ).toBeVisible();
      }
      await controlBar
        .getByRole('button', {
          name: translations.controlBar.fitToScreen,
          exact: true,
        })
        .click();
    });

    test('toggles pod count display option', async () => {
      await page
        .getByRole('button', { name: translations.toolbar.displayOptions })
        .click();
      await expect(page.locator('label')).toMatchAriaSnapshot(`
        - checkbox "${translations.filters.showPodCount}"
        - text: ${translations.filters.showPodCount}
        `);
      await page
        .getByRole('button', { name: translations.toolbar.displayOptions })
        .click();
    });

    test('renders deployment nodes', async () => {
      for (const deployment of TOPOLOGY_NODES.deployments) {
        await expect(
          page.locator(`[data-test-id="${deployment}"]`),
        ).toHaveCount(1);
      }
      const exampleNodeCount = await page
        .locator(`[data-test-id="${TOPOLOGY_NODES.example}"]`)
        .count();
      expect(exampleNodeCount).toEqual(2);
    });

    test('renders virtual machine nodes', async () => {
      for (const vm of TOPOLOGY_NODES.virtualMachines) {
        await expect(page.locator(`[data-test-id="${vm}"]`)).toHaveCount(1);
      }
    });

    test('opens sidebar with deployment details and resources', async ({}, testInfo) => {
      await expect(
        page.getByRole('separator', { name: 'Resize' }),
      ).not.toBeVisible();
      await expect(page.getByRole('dialog')).not.toBeVisible();

      await page.locator('[data-test-id="test-deployment"]').click();

      await expect(page.getByRole('dialog')).toBeVisible();
      await expect(page.getByRole('dialog')).toMatchAriaSnapshot(`
        - tablist:
          - tab "${translations.sideBar.details}"
          - tab "${translations.sideBar.resources}"
        `);
      await expect(page.getByRole('dialog')).toContainText('test-deployment');
      await expect(
        page.getByRole('separator', { name: 'Resize' }),
      ).toBeVisible();

      await common.verifyDeploymentDetails(translations);
      await common.verifyDeploymentResources(translations);
      await common.a11yCheck(testInfo);
    });

    test('shows consistent pod count in node and sidebar', async () => {
      await page
        .getByRole('button', { name: translations.toolbar.displayOptions })
        .click();
      await page
        .getByRole('checkbox', { name: translations.filters.showPodCount })
        .check();
      await page.keyboard.press('Escape');

      const testDeploymentNode = page.locator(
        '[data-test-id="test-deployment"]',
      );
      const podCount = await testDeploymentNode
        .locator('text')
        .last()
        .textContent();
      expect(podCount).toBeTruthy();

      await testDeploymentNode.click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await expect(page.getByTestId('details-tab')).toContainText(
        'test-deployment',
      );
      await expect(page.getByTestId('details-tab')).toContainText(podCount!);
    });
  });

  test.describe('Global styles', () => {
    const otherPagePath = isNfsAppMode()
      ? '/catalog/default/component/backstage'
      : '/missing-permissions';

    const readHostStyles = () =>
      page.evaluate(() => {
        const body = window.getComputedStyle(document.body);
        const heading = document.querySelector('h1');
        return {
          bodyFontFamily: body.fontFamily,
          bodyLineHeight: body.lineHeight,
          bodyColor: body.color,
          headingFontSize: heading
            ? window.getComputedStyle(heading).fontSize
            : '',
          headingFontWeight: heading
            ? window.getComputedStyle(heading).fontWeight
            : '',
        };
      });

    test('does not leak PatternFly global styles into other pages', async () => {
      await page.goto(otherPagePath);
      await page.waitForLoadState('networkidle');
      const before = await readHostStyles();
      expect(before.bodyFontFamily).not.toContain('Red Hat Text');

      await common.navigateToTopologyView();
      await expect(page.locator('.pf-ri__topology')).toBeVisible();

      // Client-side navigation keeps whatever stylesheets Topology injected.
      await page.locator(`a[href="${otherPagePath}"]`).first().click();
      await page.waitForURL(url => url.pathname === otherPagePath);
      await expect(page.locator('h1').first()).toBeVisible();

      expect(await readHostStyles()).toEqual(before);
    });
  });
});
