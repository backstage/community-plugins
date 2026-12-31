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
import { FakeProxmox } from '@backstage-community/plugin-proxmox-node/testUtils';
import { setupActions } from '../__testUtils__/actionHarness';

describe('proxmox:list-nodes', () => {
  it('returns one entry per node', async () => {
    const proxmox = FakeProxmox.create().on('GET', '/nodes', {
      data: [
        {
          node: 'pve',
          status: 'online',
          cpu: 0.02,
          maxcpu: 8,
          mem: 100,
          maxmem: 200,
        },
        { node: 'pve2', status: 'offline' },
      ],
    });
    const { invoke } = setupActions({ proxmox });

    const { output } = await invoke('list-nodes');

    expect(output).toEqual({
      connectionTitle: 'Dev Proxmox',
      nodes: [
        {
          node: 'pve',
          status: 'online',
          cpu: 0.02,
          maxcpu: 8,
          mem: 100,
          maxmem: 200,
        },
        { node: 'pve2', status: 'offline' },
      ],
    });
  });
});
