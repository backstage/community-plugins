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
import { ConfigReader } from '@backstage/config';
import { readKubernetesNamespaceSettings } from './config';

describe('readKubernetesNamespaceSettings', () => {
  it('defaults to the historical action behavior', () => {
    expect(readKubernetesNamespaceSettings(new ConfigReader({}))).toEqual({
      allowUrl: true,
      allowSkipTlsVerify: true,
      allowUserToken: true,
      allowedHosts: undefined,
      clusters: [],
      configError: undefined,
      configWarning: undefined,
    });
  });

  it('treats an empty allowedHosts list as unset', () => {
    const settings = readKubernetesNamespaceSettings(
      new ConfigReader({
        scaffolder: { kubernetes: { allowedHosts: [] } },
      }),
    );
    expect(settings.allowedHosts).toBeUndefined();
  });

  it('reads serviceAccount config clusters and ignores other locators', () => {
    const settings = readKubernetesNamespaceSettings(
      new ConfigReader({
        kubernetes: {
          clusterLocatorMethods: [
            { type: 'catalog' },
            { type: 'gke' },
            {
              type: 'config',
              clusters: [
                {
                  name: 'prod',
                  url: 'https://api.prod.example.com:6443',
                  authProvider: 'serviceAccount',
                  serviceAccountToken: 'platform-token',
                  caData: 'Y2EtZGF0YQ==',
                  skipTLSVerify: true,
                },
                {
                  name: 'google',
                  url: 'https://api.google.example.com',
                  authProvider: 'google',
                },
                {
                  name: 'insecure',
                  url: 'http://api.insecure.example.com',
                  authProvider: 'serviceAccount',
                  serviceAccountToken: 'ignored',
                },
                {
                  name: 'missing-token',
                  url: 'https://api.missing-token.example.com',
                  authProvider: 'serviceAccount',
                },
                {
                  name: 'not-a-url',
                  url: 'not a url',
                  authProvider: 'serviceAccount',
                  serviceAccountToken: 'ignored',
                },
              ],
            },
          ],
        },
      }),
    );

    expect(settings.configError).toBeUndefined();
    expect(settings.clusters).toEqual([
      {
        host: 'api.prod.example.com:6443',
        token: 'platform-token',
        caData: 'Y2EtZGF0YQ==',
        caFile: undefined,
        skipTLSVerify: true,
      },
    ]);
  });

  it('does not lock the action when user tokens stay enabled', () => {
    const settings = readKubernetesNamespaceSettings(
      new ConfigReader({
        kubernetes: {
          clusterLocatorMethods: [{ type: 'gke' }],
        },
      }),
    );
    expect(settings.configError).toBeUndefined();
    expect(settings.clusters).toEqual([]);
  });

  it('records a config error when user tokens are disabled and no cluster is usable', () => {
    const settings = readKubernetesNamespaceSettings(
      new ConfigReader({
        scaffolder: { kubernetes: { allowUserToken: false } },
        kubernetes: {
          clusterLocatorMethods: [{ type: 'gke' }],
        },
      }),
    );
    expect(settings.configError).toMatch(
      /no config clusters with authProvider serviceAccount/,
    );
  });

  it('records a config error when TLS skip is disabled on a platform cluster', () => {
    const settings = readKubernetesNamespaceSettings(
      new ConfigReader({
        scaffolder: {
          kubernetes: { allowUserToken: false, allowSkipTlsVerify: false },
        },
        kubernetes: {
          clusterLocatorMethods: [
            {
              type: 'config',
              clusters: [
                {
                  url: 'https://api.prod.example.com',
                  authProvider: 'serviceAccount',
                  serviceAccountToken: 'platform-token',
                  skipTLSVerify: true,
                },
              ],
            },
          ],
        },
      }),
    );
    expect(settings.configError).toMatch(/disables TLS verification/);
  });

  it('records a config error when two serviceAccount clusters share a host', () => {
    const settings = readKubernetesNamespaceSettings(
      new ConfigReader({
        scaffolder: { kubernetes: { allowUserToken: false } },
        kubernetes: {
          clusterLocatorMethods: [
            {
              type: 'config',
              clusters: [
                {
                  url: 'https://api.prod.example.com',
                  authProvider: 'serviceAccount',
                  serviceAccountToken: 'one',
                },
                {
                  url: 'https://api.prod.example.com/other',
                  authProvider: 'serviceAccount',
                  serviceAccountToken: 'two',
                },
              ],
            },
          ],
        },
      }),
    );
    expect(settings.configError).toBe(
      'More than one serviceAccount cluster is configured for host api.prod.example.com',
    );
  });

  it('warns about unusable serviceAccount clusters only when user tokens are disabled', () => {
    const clusterLocatorMethods = [
      {
        type: 'config',
        clusters: [
          {
            name: 'prod',
            url: 'https://api.prod.example.com:6443',
            authProvider: 'serviceAccount',
            serviceAccountToken: 'platform-token',
          },
          {
            name: 'google',
            url: 'https://api.google.example.com',
            authProvider: 'google',
          },
          {
            name: 'kind-a',
            url: 'https://api.kind-a.example.com',
            authProvider: 'serviceAccount',
          },
          {
            name: 'kind-b',
            url: 'http://api.kind-b.example.com',
            authProvider: 'serviceAccount',
            serviceAccountToken: 'token',
          },
          {
            name: 'kind-c',
            url: 'not a url',
            authProvider: 'serviceAccount',
            serviceAccountToken: 'token',
          },
          {
            authProvider: 'serviceAccount',
          },
        ],
      },
    ];

    const open = readKubernetesNamespaceSettings(
      new ConfigReader({
        kubernetes: { clusterLocatorMethods },
      }),
    );
    expect(open.configWarning).toBeUndefined();
    expect(open.clusters).toHaveLength(1);

    const locked = readKubernetesNamespaceSettings(
      new ConfigReader({
        scaffolder: { kubernetes: { allowUserToken: false } },
        kubernetes: { clusterLocatorMethods },
      }),
    );
    expect(locked.configError).toBeUndefined();
    expect(locked.clusters.map(cluster => cluster.host)).toEqual([
      'api.prod.example.com:6443',
    ]);
    expect(locked.configWarning).toBe(
      "Ignoring 4 serviceAccount clusters from kubernetes.clusterLocatorMethods: 'kind-a' (missing serviceAccountToken), 'kind-b' (non-https url), 'kind-c' (invalid url), 'unnamed' (missing serviceAccountToken and url)",
    );
  });
});
