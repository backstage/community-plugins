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

import { screen } from '@testing-library/react';
import {
  createExtensionTester,
  renderInTestApp,
} from '@backstage/frontend-test-utils';
import { mockApis } from '@backstage/test-utils';
import { permissionApiRef } from '@backstage/plugin-permission-react';
import { AuthorizeResult } from '@backstage/plugin-permission-common';
import plugin, { linguistDevToolsPage } from './plugin';

describe('linguist alpha plugin', () => {
  it('provides a DevTools sub-page that renders the admin page', async () => {
    expect(linguistDevToolsPage).toMatchObject({
      kind: 'sub-page',
      name: 'admin',
      attachTo: { id: 'page:devtools', input: 'pages' },
    });
    expect(plugin.getExtension('sub-page:linguist/admin')).toBeDefined();

    const apis = [
      [
        permissionApiRef,
        mockApis.permission({ authorize: AuthorizeResult.DENY }),
      ],
    ] as const;
    renderInTestApp(
      createExtensionTester(linguistDevToolsPage, { apis }).reactElement(),
      { apis },
    );

    expect(
      await screen.findByText(/don't have permission to view the Linguist/),
    ).toBeInTheDocument();
  });
});
