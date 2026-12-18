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
import { proxmoxPlugin } from './plugin';

describe('proxmoxPlugin', () => {
  it('starts without a Proxmox connection configured', async () => {
    await expect(
      startTestBackend({
        features: [
          proxmoxPlugin,
          mockServices.rootConfig.factory({ data: {} }),
        ],
      }),
    ).resolves.toBeDefined();
  });

  it('starts with a connection configured', async () => {
    await expect(
      startTestBackend({
        features: [
          proxmoxPlugin,
          mockServices.rootConfig.factory({
            data: {
              connections: [
                {
                  type: 'proxmox',
                  title: 'Dev Proxmox',
                  baseUrl: 'https://localhost:8006',
                  skipTlsVerify: true,
                  auth: [
                    {
                      method: 'token',
                      tokenId: 'root@pam!full-access',
                      secret: '00000000-0000-4000-8000-000000000001',
                    },
                  ],
                },
              ],
            },
          }),
        ],
      }),
    ).resolves.toBeDefined();
  });

  it('fails to start when a Proxmox connection is invalid', async () => {
    await expect(
      startTestBackend({
        features: [
          proxmoxPlugin,
          mockServices.rootConfig.factory({
            data: {
              connections: [
                { type: 'proxmox', baseUrl: 'not-a-url', auth: [] },
              ],
            },
          }),
        ],
      }),
    ).rejects.toThrow(/Invalid Proxmox connection/);
  });
});
