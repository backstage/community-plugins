/*
 * Copyright 2024 The Backstage Authors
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
import AxeBuilder from '@axe-core/playwright';
import { expect, TestInfo, type Locator, type Page } from '@playwright/test';

const isLegacy = process.env.APP_MODE === 'legacy';

/**
 * Locator for the Quay entity tab.
 * NFS 1.54+ uses the BUI header nav (`Content navigation` links) instead of
 * `role="tab"`. Match the `/quay` path so the locator stays valid if the tab
 * title is translated later.
 */
export function quayEntityTab(page: Page) {
  return page
    .getByRole('navigation', { name: 'Content navigation' })
    .locator('a[href$="/quay"]');
}

export class Common {
  page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async verifyHeading(heading: string) {
    const headingLocator = this.page
      .locator('h1, h2, h3, h4, h5, h6')
      .filter({ hasText: heading })
      .first();
    await headingLocator.waitFor({ state: 'visible', timeout: 30000 });
    await expect(headingLocator).toBeVisible();
  }

  async clickButton(
    label: string,
    clickOpts?: Parameters<Locator['click']>[0],
    getByTextOpts: Parameters<Locator['getByText']>[1] = { exact: true },
  ) {
    const muiButtonLabel = 'span[class^="MuiButton-label"]';
    const selector = `${muiButtonLabel}:has-text("${label}")`;
    const button = this.page
      .locator(selector)
      .getByText(label, getByTextOpts)
      .first();
    await button.waitFor({ state: 'visible' });
    await button.click(clickOpts);
  }

  async waitForAppReady() {
    if (isLegacy) {
      await this.page.waitForSelector('nav a', { timeout: 120000 });
    } else {
      await this.page.waitForLoadState('networkidle', { timeout: 120000 });
    }
  }

  async loginAsGuest() {
    this.page.on('dialog', async dialog => {
      await dialog.accept();
    });
    await this.page.goto('/');
    await this.page
      .getByRole('button', { name: 'Enter' })
      .click({ timeout: 30000 });
    await this.waitForAppReady();
  }

  getVisibleQuayTable() {
    return this.page.locator('[data-testid="quay-repo-table"]:visible').last();
  }

  async expectTagCells(table: Locator, tagNames: string[]) {
    for (const tag of tagNames) {
      await expect(
        table.getByRole('rowheader', { name: tag, exact: true }),
      ).toHaveCount(1);
    }
  }

  async navigateToQuay(instance: 'default' | 'multi-instance' = 'default') {
    if (isLegacy) {
      const path =
        instance === 'multi-instance' ? '/quay/multi-instance' : '/quay';
      await this.page.goto(path);
    } else {
      const entityName =
        instance === 'multi-instance' ? 'quay-instance-devel' : 'quay-instance';
      await this.page.goto(`/catalog/default/component/${entityName}/quay`);
      await expect(quayEntityTab(this.page)).toBeVisible({ timeout: 30000 });
    }
  }

  async a11yCheck(testInfo: TestInfo) {
    const page = this.page;
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    await testInfo.attach('accessibility-scan-results.json', {
      body: JSON.stringify(accessibilityScanResults.violations, null, 2),
      contentType: 'application/json',
    });

    expect(
      accessibilityScanResults.violations,
      `Accessibility check (${accessibilityScanResults.violations.length} violations)`,
    ).toEqual([]);
  }
}
