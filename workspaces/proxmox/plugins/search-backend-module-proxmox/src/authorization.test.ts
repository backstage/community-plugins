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

import { mockServices, startTestBackend } from '@backstage/backend-test-utils';
import { ProxmoxFetch } from '@backstage-community/plugin-proxmox-node';
import { FakeProxmox } from '@backstage-community/plugin-proxmox-node/testUtils';
import {
  AuthorizeResult,
  EvaluatePermissionRequest,
  PolicyDecision,
} from '@backstage/plugin-permission-common';
import searchPlugin from '@backstage/plugin-search-backend';
import request from 'supertest';
import { createSearchModuleProxmoxCollator } from './module';

type Policy = {
  /** The decision for the permission as a whole. */
  decision: AuthorizeResult;
  /** With a conditional decision: the resources it allows. */
  allowed?: string[];
};

/**
 * The search backend with the Proxmox collator and an index that is filled
 * at once, answering the way the given policy decides.
 */
async function searchBackend(policy: Policy) {
  const proxmox = FakeProxmox.create().on('GET', '/cluster/resources', {
    data: [
      { type: 'node', node: 'pve1' },
      { type: 'qemu', vmid: 101, name: 'web-01', node: 'pve1', tags: 'web' },
      { type: 'qemu', vmid: 102, name: 'web-02', node: 'pve1', tags: 'web' },
    ],
  });
  const fetchApi: ProxmoxFetch = (url, init) => proxmox.fetch(url, init);
  const indexed: Array<Promise<unknown>> = [];
  const asked: EvaluatePermissionRequest[] = [];

  const { server } = await startTestBackend({
    features: [
      searchPlugin,
      createSearchModuleProxmoxCollator({ fetchApi }),
      mockServices.rootConfig.factory({
        data: {
          // Without it the search backend asks nobody.
          permission: { enabled: true },
          connections: [
            {
              type: 'proxmox',
              title: 'Homelab',
              baseUrl: 'https://pve.example.com:8006',
              auth: [{ method: 'token', tokenId: 'a@pve!b', secret: 'c' }],
            },
          ],
        },
      }),
      mockServices.scheduler.mock({
        createScheduledTaskRunner: () => ({
          run: async task => {
            indexed.push(
              Promise.resolve(task.fn(new AbortController().signal)),
            );
          },
        }),
      }).factory,
      mockServices.permissions.mock({
        authorizeConditional: async requests =>
          requests.map(
            () =>
              ({
                result: policy.decision,
                // The conditions are the Proxmox backend's to apply; the
                // search backend only needs to know that there are some.
                ...(policy.decision === AuthorizeResult.CONDITIONAL
                  ? {
                      pluginId: 'proxmox',
                      resourceType: 'proxmox-resource',
                      conditions: {
                        rule: 'HAS_TAG',
                        resourceType: 'proxmox-resource',
                        params: { tag: 'x' },
                      },
                    }
                  : {}),
              } as PolicyDecision),
          ),
        authorize: async requests => {
          asked.push(...requests);
          return requests.map(({ resourceRef }) => ({
            result: policy.allowed?.includes(resourceRef ?? '')
              ? AuthorizeResult.ALLOW
              : AuthorizeResult.DENY,
          }));
        },
      }).factory,
    ],
  });
  await Promise.all(indexed);

  const search = async (term: string) => {
    const response = await request(server)
      .get('/api/search/query')
      .query({ term, types: ['proxmox'] });
    expect(response.status).toBe(200);
    return (
      response.body.results as Array<{ document: { title: string } }>
    ).map(result => result.document.title);
  };
  return { search, asked };
}

describe('the Proxmox documents in the search backend', () => {
  it('are found by a user who may read the inventory', async () => {
    const { search, asked } = await searchBackend({
      decision: AuthorizeResult.ALLOW,
    });

    expect(await search('web')).toEqual(
      expect.arrayContaining(['web-01', 'web-02']),
    );
    expect(await search('')).toHaveLength(4);
    // Nothing to decide per result.
    expect(asked).toEqual([]);
  });

  it('are not found by a user who may not', async () => {
    const { search } = await searchBackend({ decision: AuthorizeResult.DENY });

    expect(await search('web')).toEqual([]);
    expect(await search('')).toEqual([]);
  });

  it('are found one by one under a conditional decision, each asked for by its resource', async () => {
    const { search, asked } = await searchBackend({
      decision: AuthorizeResult.CONDITIONAL,
      allowed: ['guest:pve.example.com:8006/102'],
    });

    expect(await search('web')).toEqual(['web-02']);
    expect(
      asked.map(({ permission, resourceRef }) => [
        permission.name,
        resourceRef,
      ]),
    ).toEqual(
      expect.arrayContaining([
        ['proxmox.inventory.read', 'guest:pve.example.com:8006/101'],
        ['proxmox.inventory.read', 'guest:pve.example.com:8006/102'],
      ]),
    );
  });
});
