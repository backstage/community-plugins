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

import pluginPackageJson from '../package.json';
import buiPackageJson from '@backstage/ui/package.json';

describe('@backstage/ui semver alignment', () => {
  it('react-aria-components matches the range declared by the installed @backstage/ui', () => {
    const pluginRange =
      pluginPackageJson.devDependencies['react-aria-components'];
    const uiRange = buiPackageJson.dependencies['react-aria-components'];

    expect(pluginRange).toBe(uiRange);
  });

  it('@remixicon/react matches the range declared by the installed @backstage/ui', () => {
    const pluginRange = pluginPackageJson.dependencies['@remixicon/react'];
    const uiRange = buiPackageJson.dependencies['@remixicon/react'];

    expect(pluginRange).toBe(uiRange);
  });
});
