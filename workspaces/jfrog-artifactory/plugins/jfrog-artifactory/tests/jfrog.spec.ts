/*
 * Copyright 2025 The Backstage Authors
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
import { expect, test } from '@playwright/test';
import { Common } from './utils/helpers';
import {
  getTranslations,
  JFrogMessages,
  replaceTemplate,
} from './utils/translations';

test.describe('JFrog Artifactory plugin', () => {
  let common: Common;
  let translations: JFrogMessages;

  test.beforeEach(async ({ page }) => {
    common = new Common(page);
    await page.goto('/catalog/default/component/backstage/jfrog-artifactory');

    const currentLocale = await page.evaluate(
      () => globalThis.navigator.language,
    );
    translations = getTranslations(currentLocale);
    await common.switchToLocale(currentLocale);
  });

  test('Heading is visible', async ({ page }, testInfo) => {
    const headingText = replaceTemplate(translations.table.title, {
      image: 'backstage',
    });

    await expect(
      page.getByRole('heading', { name: headingText }),
    ).toBeVisible();
    await common.a11yCheck(testInfo);
  });

  test('Table columns check out', async ({ page }) => {
    const header = page.locator('thead');
    for (const column of Object.values(translations.table.columns)) {
      await expect(
        header.getByRole('columnheader', { name: column }),
      ).toBeVisible();
    }
  });

  test('Filters work', async ({ page }) => {
    const filter = page.getByPlaceholder(translations.table.searchPlaceholder);
    await expect(filter).toBeVisible();

    const tableRow = page.locator('tbody tr').filter({ hasText: 'sha256' });

    await expect(tableRow).toHaveCount(6);
    await filter.fill('4.1');
    await expect(tableRow).toHaveCount(1);
    await filter.fill('');
    await expect(tableRow).toHaveCount(6);
  });
});
