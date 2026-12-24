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

import { mockServices } from '@backstage/backend-test-utils';
import { isAnyTypeEnabled, readProxmoxProviderConfig } from './config';

function read(proxmox?: object) {
  return readProxmoxProviderConfig(
    mockServices.rootConfig({
      data: proxmox ? { catalog: { providers: { proxmox } } } : {},
    }),
  );
}

describe('readProxmoxProviderConfig', () => {
  it('disables every type and applies the defaults when the block is absent', () => {
    const config = read();

    expect(config).toEqual({
      instances: false,
      nodes: false,
      vms: false,
      containers: false,
      owner: 'unknown',
      ownership: { description: false, pools: {} },
      schedule: {
        frequency: { minutes: 30 },
        timeout: { minutes: 3 },
        initialDelay: { seconds: 3 },
      },
    });
    expect(isAnyTypeEnabled(config)).toBe(false);
    expect(isAnyTypeEnabled(read({ vms: false, owner: 'me' }))).toBe(false);
  });

  it('reads where the owner of a guest comes from, and rejects a pool owner that is no reference', () => {
    expect(
      read({
        ownership: {
          tagPrefix: ' Owner- ',
          description: true,
          pools: { 'pool-dev': 'dev-team', ops: 'User:default/Jane' },
        },
      }).ownership,
    ).toEqual({
      // Proxmox tags are lower case.
      tagPrefix: 'owner-',
      description: true,
      // Full references; a name alone is a group.
      pools: { 'pool-dev': 'group:default/dev-team', ops: 'user:default/jane' },
    });
    expect(read({ ownership: { description: false } }).ownership).toEqual({
      description: false,
      pools: {},
    });

    expect(() =>
      read({ ownership: { pools: { 'pool-dev': 'a:b:c/d/e' } } }),
    ).toThrow(
      'Invalid value for config key \'catalog.providers.proxmox.ownership.pools.pool-dev\': expected an entity reference such as group:default/team-a, got "a:b:c/d/e"',
    );
  });

  it('reads the enabled types, the owner and the schedule', () => {
    const config = read({
      vms: true,
      containers: false,
      owner: 'group:default/infrastructure',
      schedule: { frequency: { hours: 1 }, timeout: { minutes: 5 } },
    });

    expect(config).toMatchObject({
      instances: false,
      nodes: false,
      vms: true,
      containers: false,
      owner: 'group:default/infrastructure',
      schedule: { frequency: { hours: 1 }, timeout: { minutes: 5 } },
    });
    expect(isAnyTypeEnabled(config)).toBe(true);
  });

  it('reads a list of tags for virtual machines and containers', () => {
    const config = read({ vms: ['prod', ' Web '], containers: ['cache'] });

    expect(config).toMatchObject({
      instances: false,
      nodes: false,
      vms: ['prod', 'Web'],
      containers: ['cache'],
    });
    expect(isAnyTypeEnabled(config)).toBe(true);

    // An empty list selects nothing, like false.
    const empty = read({ vms: [], containers: [] });
    expect(empty).toMatchObject({ vms: false, containers: false });
    expect(isAnyTypeEnabled(empty)).toBe(false);
  });

  it.each([
    ['vms', ['prod', 5]],
    ['containers', ['']],
    ['vms', 'prod'],
    ['containers', { tags: ['prod'] }],
    ['instances', ['prod']],
    ['nodes', ['prod']],
  ])('rejects %s set to %j, naming the key', (key, value) => {
    expect(() => read({ [key]: value })).toThrow(
      `catalog.providers.proxmox.${key}`,
    );
  });

  it.each(['instances', 'nodes', 'vms', 'containers'])(
    'rejects a non-boolean value for %s, naming the key',
    key => {
      expect(() => read({ [key]: 'sometimes' })).toThrow(
        `catalog.providers.proxmox.${key}`,
      );
    },
  );
});
