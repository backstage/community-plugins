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
import { expect, type Locator, type Page } from '@playwright/test';

export type MultiInstanceScenario =
  | 'multi-selector'
  | 'multi-app-name'
  | 'multi-one-app-name';

const multiInstanceEntities: Record<MultiInstanceScenario, string> = {
  'multi-selector': 'backstage-argocd-multi-selector',
  'multi-app-name': 'backstage-argocd-multi-app-name',
  'multi-one-app-name': 'backstage-argocd-multi-one-app-name',
};

/** Locator for the Argo CD deployment lifecycle entity tab. */
export function argocdEntityTab(page: Page) {
  return page.getByRole('link', { name: 'Deployment Lifecycle' });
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

  async waitForSideBarVisible() {
    // Prefer the explicit Catalog link from the NFS sidebar; fall back to any
    // nav anchor (Tekton-compatible).
    await this.page
      .getByRole('link', { name: 'Catalog' })
      .or(this.page.locator('nav a'))
      .first()
      .waitFor({ state: 'visible', timeout: 120000 });
  }

  async loginAsGuest() {
    await this.page.goto('/');
    // TODO - Remove it after https://issues.redhat.com/browse/RHIDP-2043. A Dynamic plugin for Guest Authentication Provider needs to be created
    this.page.on('dialog', async dialog => {
      await dialog.accept();
    });

    const enter = this.page.getByRole('button', { name: 'Enter' });
    await enter.waitFor({ state: 'visible', timeout: 60000 });
    await enter.click();
    await this.waitForSideBarVisible();
  }

  async navigateToMissingPermissions() {
    await this.page.goto('/catalog');
    await this.page
      .getByRole('row', { name: /permission-denied/ })
      .getByRole('link')
      .first()
      .click();
    await expect(
      this.page.getByRole('heading', { name: 'permission-denied' }),
    ).toBeVisible({ timeout: 30000 });
  }

  async navigateToDeploymentLifecycle(entity = 'backstage') {
    await this.page.goto(
      `/catalog/default/component/${entity}/deployment-lifecycle`,
    );
  }

  async navigateToDeploymentSummary(entity = 'backstage') {
    await this.page.goto(
      `/catalog/default/component/${entity}/deployment-summary`,
    );
  }

  async navigateToMultiInstanceScenario(scenario: MultiInstanceScenario) {
    await this.page.goto(
      `/catalog/default/component/${multiInstanceEntities[scenario]}/deployment-lifecycle`,
    );
  }

  async navigateToMultiInstanceSummary(scenario: MultiInstanceScenario) {
    await this.page.goto(
      `/catalog/default/component/${multiInstanceEntities[scenario]}/deployment-summary`,
    );
  }

  async switchToLocale(locale: string): Promise<void> {
    if (locale !== 'en') {
      const names = new Intl.DisplayNames([locale], { type: 'language' });
      const localeString = names.of(locale) || locale;
      await this.page.getByRole('button', { name: 'Language' }).click();
      await this.page.getByRole('menuitem', { name: localeString }).click();
    }
  }
}
