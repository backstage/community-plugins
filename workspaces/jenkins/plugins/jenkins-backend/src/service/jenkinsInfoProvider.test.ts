/*
 * Copyright 2021 The Backstage Authors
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

import { Entity, CompoundEntityRef } from '@backstage/catalog-model';
import { ConfigReader } from '@backstage/config';
import {
  DefaultJenkinsInfoProvider,
  JenkinsConfig,
  JenkinsInfo,
} from './jenkinsInfoProvider';
import { mockServices } from '@backstage/backend-test-utils';
import { catalogServiceMock } from '@backstage/plugin-catalog-node/testUtils';

describe('JenkinsConfig', () => {
  it('Reads empty config', async () => {
    const config = JenkinsConfig.fromConfig(new ConfigReader({}));
    expect(config.instances).toEqual([]);
  });

  it('Reads simple config and annotation', async () => {
    const config = JenkinsConfig.fromConfig(
      new ConfigReader({
        jenkins: {
          baseUrl: 'https://jenkins.example.com',
          username: 'backstage - bot',
          apiKey: '123456789abcdef0123456789abcedf012',
        },
      }),
    );

    expect(config.instances).toEqual([
      {
        name: 'default',
        baseUrl: 'https://jenkins.example.com',
        username: 'backstage - bot',
        apiKey: '123456789abcdef0123456789abcedf012',
      },
    ]);
  });

  it('Reads named default config and annotation', async () => {
    const config = JenkinsConfig.fromConfig(
      new ConfigReader({
        jenkins: {
          instances: [
            {
              name: 'default',
              baseUrl: 'https://jenkins.example.com',
              username: 'backstage - bot',
              apiKey: '123456789abcdef0123456789abcedf012',
              extraRequestHeaders: {
                myHeader: 'my-value',
              },
            },
          ],
        },
      }),
    );

    expect(config.instances).toEqual([
      {
        name: 'default',
        baseUrl: 'https://jenkins.example.com',
        username: 'backstage - bot',
        apiKey: '123456789abcdef0123456789abcedf012',
        extraRequestHeaders: {
          myHeader: 'my-value',
        },
      },
    ]);
  });

  it('Parses named default config (amongst named other configs)', async () => {
    const config = JenkinsConfig.fromConfig(
      new ConfigReader({
        jenkins: {
          instances: [
            {
              name: 'default',
              baseUrl: 'https://jenkins.example.com',
              username: 'backstage - bot',
              apiKey: '123456789abcdef0123456789abcedf012',
            },
            {
              name: 'other',
              baseUrl: 'https://jenkins-other.example.com',
              username: 'backstage - bot',
              apiKey: '123456789abcdef0123456789abcedf012',
            },
          ],
        },
      }),
    );

    expect(config.instances).toEqual([
      {
        name: 'default',
        baseUrl: 'https://jenkins.example.com',
        username: 'backstage - bot',
        apiKey: '123456789abcdef0123456789abcedf012',
      },
      {
        name: 'other',
        baseUrl: 'https://jenkins-other.example.com',
        username: 'backstage - bot',
        apiKey: '123456789abcdef0123456789abcedf012',
      },
    ]);
  });

  it('Gets default Jenkins instance', async () => {
    const config = new JenkinsConfig([
      {
        name: 'default',
        baseUrl: 'https://jenkins.example.com',
        username: 'backstage - bot',
        apiKey: '123456789abcdef0123456789abcedf012',
      },
      {
        name: 'other',
        baseUrl: 'https://jenkins-other.example.com',
        username: 'backstage - bot',
        apiKey: '123456789abcdef0123456789abcedf012',
      },
    ]);

    expect(config.getInstanceConfig()).toEqual({
      name: 'default',
      baseUrl: 'https://jenkins.example.com',
      username: 'backstage - bot',
      apiKey: '123456789abcdef0123456789abcedf012',
    });
  });

  it('Gets named Jenkins instance', async () => {
    const config = new JenkinsConfig([
      {
        name: 'default',
        baseUrl: 'https://jenkins.example.com',
        username: 'backstage - bot',
        apiKey: '123456789abcdef0123456789abcedf012',
      },
      {
        name: 'other',
        baseUrl: 'https://jenkins-other.example.com',
        username: 'backstage - bot',
        apiKey: '123456789abcdef0123456789abcedf012',
      },
    ]);

    expect(config.getInstanceConfig('other')).toEqual({
      name: 'other',
      baseUrl: 'https://jenkins-other.example.com',
      username: 'backstage - bot',
      apiKey: '123456789abcdef0123456789abcedf012',
    });
  });
});

describe('DefaultJenkinsInfoProvider', () => {
  const mockCatalog = catalogServiceMock.mock();

  const entityRef: CompoundEntityRef = {
    kind: 'Component',
    namespace: 'foo',
    name: 'bar',
  };

  function configureProvider(configData: any, entityData: any) {
    const config = new ConfigReader(configData);
    mockCatalog.getEntityByRef.mockReturnValueOnce(
      Promise.resolve(entityData as Entity),
    );

    return DefaultJenkinsInfoProvider.fromConfig({
      config,
      catalog: mockCatalog,
      discovery: mockServices.discovery(),
      auth: mockServices.auth(),
      logger: mockServices.rootLogger(),
    });
  }

  it('Handles entity not found', async () => {
    const provider = configureProvider({ jenkins: {} }, undefined);
    await expect(provider.getInstance({ entityRef })).rejects.toThrow();

    expect(mockCatalog.getEntityByRef).toHaveBeenCalledWith(
      entityRef,
      expect.objectContaining({
        credentials: expect.anything(),
      }),
    );
  });

  it('Reads simple config and annotation', async () => {
    const provider = configureProvider(
      {
        jenkins: {
          baseUrl: 'https://jenkins.example.com',
          username: 'backstage - bot',
          apiKey: '123456789abcdef0123456789abcedf012',
          extraRequestHeaders: {
            ['extra-header']: 'extra-value',
          },
        },
      },
      {
        metadata: {
          annotations: {
            'jenkins.io/job-full-name': 'teamA/artistLookup-build',
          },
        },
      },
    );
    const info: JenkinsInfo = await provider.getInstance({ entityRef });

    expect(mockCatalog.getEntityByRef).toHaveBeenCalledWith(
      entityRef,
      expect.objectContaining({
        credentials: expect.anything(),
      }),
    );
    expect(info).toStrictEqual({
      instanceName: 'default',
      baseUrl: 'https://jenkins.example.com',
      crumbIssuer: undefined,
      headers: {
        Authorization:
          'Basic YmFja3N0YWdlIC0gYm90OjEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNlZGYwMTI=',
        'extra-header': 'extra-value',
      },
      fullJobNames: ['teamA/artistLookup-build'],
      projectCountLimit: 50,
    });
  });

  it('resolves identical job names independently for multiple instances', async () => {
    const entity = {
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'Component',
      metadata: {
        name: 'bar',
        annotations: {
          'jenkins.io/job-full-name':
            'prod:teamA/shared-build, dev:teamA/shared-build, teamA/default-build',
        },
      },
    };
    const provider = configureProvider(
      {
        jenkins: {
          instances: [
            {
              name: 'default',
              baseUrl: 'https://jenkins-default.example.com',
              username: 'backstage-bot',
              apiKey: 'default-token',
            },
            {
              name: 'prod',
              baseUrl: 'https://jenkins-prod.example.com',
              username: 'backstage-bot',
              apiKey: 'prod-token',
            },
            {
              name: 'dev',
              baseUrl: 'https://jenkins-dev.example.com',
              username: 'backstage-bot',
              apiKey: 'dev-token',
            },
          ],
        },
      },
      entity,
    );

    const instances = await provider.getInstances({ entityRef });

    expect(instances).toHaveLength(3);
    expect(instances).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          instanceName: 'prod',
          baseUrl: 'https://jenkins-prod.example.com',
          fullJobNames: ['teamA/shared-build'],
        }),
        expect.objectContaining({
          instanceName: 'dev',
          baseUrl: 'https://jenkins-dev.example.com',
          fullJobNames: ['teamA/shared-build'],
        }),
        expect.objectContaining({
          instanceName: 'default',
          baseUrl: 'https://jenkins-default.example.com',
          fullJobNames: ['teamA/default-build'],
        }),
      ]),
    );

    mockCatalog.getEntityByRef.mockReturnValueOnce(Promise.resolve(entity));
    await expect(
      provider.getInstance({ entityRef, instanceName: 'dev' }),
    ).resolves.toMatchObject({
      instanceName: 'dev',
      baseUrl: 'https://jenkins-dev.example.com',
      fullJobNames: ['teamA/shared-build'],
    });

    mockCatalog.getEntityByRef.mockReturnValueOnce(Promise.resolve(entity));
    await expect(provider.getInstance({ entityRef })).resolves.toMatchObject({
      instanceName: 'default',
      baseUrl: 'https://jenkins-default.example.com',
      fullJobNames: ['teamA/default-build'],
    });
  });

  describe('with jobs on several named instances', () => {
    const config = {
      jenkins: {
        instances: [
          {
            name: 'prod',
            baseUrl: 'https://jenkins-prod.example.com',
            username: 'backstage-bot',
            apiKey: 'prod-token',
          },
          {
            name: 'dev',
            baseUrl: 'https://jenkins-dev.example.com',
            username: 'backstage-bot',
            apiKey: 'dev-token',
          },
          {
            name: 'other',
            baseUrl: 'https://jenkins-other.example.com',
            username: 'backstage-bot',
            apiKey: 'other-token',
          },
        ],
      },
    };
    const entity = {
      metadata: {
        annotations: {
          'jenkins.io/job-full-name': 'prod:teamA/build,dev:teamA/build',
        },
      },
    };

    it('rejects an instance the entity does not reference', async () => {
      const provider = configureProvider(config, entity);

      await expect(
        provider.getInstance({ entityRef, instanceName: 'other' }),
      ).rejects.toThrow(
        "Couldn't find Jenkins instance 'other' in the Jenkins annotations on entity with name: component:foo/bar",
      );
    });

    it('requires instanceName when there is no default instance', async () => {
      const provider = configureProvider(config, entity);

      await expect(provider.getInstance({ entityRef })).rejects.toThrow(
        "Couldn't find a default Jenkins instance in the Jenkins annotations on entity with name: component:foo/bar",
      );
    });
  });

  it('rejects an annotation that contains no job names', async () => {
    const provider = configureProvider(
      {
        jenkins: {
          baseUrl: 'https://jenkins.example.com',
          username: 'backstage-bot',
          apiKey: '123456789abcdef0123456789abcedf012',
        },
      },
      {
        metadata: {
          annotations: { 'jenkins.io/job-full-name': ' , ' },
        },
      },
    );

    await expect(provider.getInstances({ entityRef })).rejects.toThrow(
      "Couldn't find jenkins annotation (jenkins.io/job-full-name) on entity with name: component:foo/bar",
    );
  });

  it('Reads named default config and annotation', async () => {
    const provider = configureProvider(
      {
        jenkins: {
          instances: [
            {
              name: 'default',
              baseUrl: 'https://jenkins.example.com',
              username: 'backstage - bot',
              apiKey: '123456789abcdef0123456789abcedf012',
            },
          ],
        },
      },
      {
        metadata: {
          annotations: {
            'jenkins.io/job-full-name': 'teamA/artistLookup-build',
          },
        },
      },
    );
    const info: JenkinsInfo = await provider.getInstance({ entityRef });

    expect(mockCatalog.getEntityByRef).toHaveBeenCalledWith(
      entityRef,
      expect.objectContaining({
        credentials: expect.anything(),
      }),
    );
    expect(info).toMatchObject({
      baseUrl: 'https://jenkins.example.com',
      fullJobNames: ['teamA/artistLookup-build'],
    });
  });

  it('Reads named default config (amongst named other configs) and annotation', async () => {
    const provider = configureProvider(
      {
        jenkins: {
          instances: [
            {
              name: 'default',
              baseUrl: 'https://jenkins.example.com',
              username: 'backstage - bot',
              apiKey: '123456789abcdef0123456789abcedf012',
            },
            {
              name: 'other',
              baseUrl: 'https://jenkins-other.example.com',
              username: 'backstage - bot',
              apiKey: '123456789abcdef0123456789abcedf012',
            },
          ],
        },
      },
      {
        metadata: {
          annotations: {
            'jenkins.io/job-full-name': 'teamA/artistLookup-build',
          },
        },
      },
    );
    const info: JenkinsInfo = await provider.getInstance({ entityRef });

    expect(mockCatalog.getEntityByRef).toHaveBeenCalledWith(
      entityRef,
      expect.objectContaining({
        credentials: expect.anything(),
      }),
    );
    expect(info).toMatchObject({
      baseUrl: 'https://jenkins.example.com',
      fullJobNames: ['teamA/artistLookup-build'],
    });
  });

  it('Reads named other config and named annotation', async () => {
    const provider = configureProvider(
      {
        jenkins: {
          instances: [
            {
              name: 'default',
              baseUrl: 'https://jenkins.example.com',
              username: 'backstage - bot',
              apiKey: '123456789abcdef0123456789abcedf012',
            },
            {
              name: 'other',
              baseUrl: 'https://jenkins-other.example.com',
              username: 'backstage - bot',
              apiKey: '123456789abcdef0123456789abcedf012',
            },
          ],
        },
      },
      {
        metadata: {
          annotations: {
            'jenkins.io/job-full-name': 'other:teamA/artistLookup-build',
          },
        },
      },
    );
    const info: JenkinsInfo = await provider.getInstance({ entityRef });

    expect(mockCatalog.getEntityByRef).toHaveBeenCalledWith(
      entityRef,
      expect.objectContaining({
        credentials: expect.anything(),
      }),
    );
    expect(info).toMatchObject({
      baseUrl: 'https://jenkins-other.example.com',
      fullJobNames: ['teamA/artistLookup-build'],
    });
  });

  it('Reads simple config and default named annotation', async () => {
    const provider = configureProvider(
      {
        jenkins: {
          baseUrl: 'https://jenkins.example.com',
          username: 'backstage - bot',
          apiKey: '123456789abcdef0123456789abcedf012',
        },
      },
      {
        metadata: {
          annotations: {
            'jenkins.io/job-full-name': 'default:teamA/artistLookup-build',
          },
        },
      },
    );
    const info: JenkinsInfo = await provider.getInstance({ entityRef });

    expect(mockCatalog.getEntityByRef).toHaveBeenCalledWith(
      entityRef,
      expect.objectContaining({
        credentials: expect.anything(),
      }),
    );
    expect(info).toMatchObject({
      baseUrl: 'https://jenkins.example.com',
      fullJobNames: ['teamA/artistLookup-build'],
    });
  });

  it('Reads simple config and old annotation', async () => {
    const provider = configureProvider(
      {
        jenkins: {
          baseUrl: 'https://jenkins.example.com',
          username: 'backstage - bot',
          apiKey: '123456789abcdef0123456789abcedf012',
        },
      },
      {
        metadata: {
          annotations: {
            'jenkins.io/github-folder': 'teamA/artistLookup-build',
          },
        },
      },
    );
    const info: JenkinsInfo = await provider.getInstance({ entityRef });

    expect(mockCatalog.getEntityByRef).toHaveBeenCalledWith(
      entityRef,
      expect.objectContaining({
        credentials: expect.anything(),
      }),
    );
    expect(info).toMatchObject({
      baseUrl: 'https://jenkins.example.com',
      fullJobNames: ['teamA/artistLookup-build'],
    });
  });

  it('Reads simple config and default named annotation containing multiple values', async () => {
    const provider = configureProvider(
      {
        jenkins: {
          baseUrl: 'https://jenkins.example.com',
          username: 'backstage - bot',
          apiKey: '123456789abcdef0123456789abcedf012',
        },
      },
      {
        metadata: {
          annotations: {
            'jenkins.io/job-full-name':
              'default:teamA/artistLookup-build,default:teamA/artistLookup-test',
          },
        },
      },
    );
    const info: JenkinsInfo = await provider.getInstance({ entityRef });

    expect(mockCatalog.getEntityByRef).toHaveBeenCalledWith(
      entityRef,
      expect.objectContaining({
        credentials: expect.anything(),
      }),
    );
    expect(info).toMatchObject({
      baseUrl: 'https://jenkins.example.com',
      fullJobNames: ['teamA/artistLookup-build', 'teamA/artistLookup-test'],
    });
  });

  it('Reads named other config (with on default config) and named annotation', async () => {
    const provider = configureProvider(
      {
        jenkins: {
          instances: [
            {
              name: 'other',
              baseUrl: 'https://jenkins-other.example.com',
              username: 'backstage - bot',
              apiKey: '123456789abcdef0123456789abcedf012',
            },
          ],
        },
      },
      {
        metadata: {
          annotations: {
            'jenkins.io/job-full-name': 'other:teamA/artistLookup-build',
          },
        },
      },
    );
    const info: JenkinsInfo = await provider.getInstance({ entityRef });

    expect(mockCatalog.getEntityByRef).toHaveBeenCalledWith(
      entityRef,
      expect.objectContaining({
        credentials: expect.anything(),
      }),
    );
    expect(info).toMatchObject({
      baseUrl: 'https://jenkins-other.example.com',
      fullJobNames: ['teamA/artistLookup-build'],
    });
  });

  it('Reads named other config (with on default config) and named annotation containing multiple values', async () => {
    const provider = configureProvider(
      {
        jenkins: {
          instances: [
            {
              name: 'other',
              baseUrl: 'https://jenkins-other.example.com',
              username: 'backstage - bot',
              apiKey: '123456789abcdef0123456789abcedf012',
            },
          ],
        },
      },
      {
        metadata: {
          annotations: {
            'jenkins.io/job-full-name':
              'other:teamA/artistLookup-build,other:teamA/artistLookup-test',
          },
        },
      },
    );
    const info: JenkinsInfo = await provider.getInstance({ entityRef });

    expect(mockCatalog.getEntityByRef).toHaveBeenCalledWith(
      entityRef,
      expect.objectContaining({
        credentials: expect.anything(),
      }),
    );
    expect(info).toMatchObject({
      baseUrl: 'https://jenkins-other.example.com',
      fullJobNames: ['teamA/artistLookup-build', 'teamA/artistLookup-test'],
    });
  });

  it('Override Base URL to a matching regex', async () => {
    const provider = configureProvider(
      {
        jenkins: {
          instances: [
            {
              name: 'other',
              baseUrl: 'https://jenkins.example.com',
              username: 'backstage - bot',
              apiKey: '123456789abcdef0123456789abcedf012',
              allowedBaseUrlOverrideRegex: 'https://.*.example.com',
            },
          ],
        },
      },
      {
        metadata: {
          annotations: {
            'jenkins.io/job-full-name': 'other:teamA/artistLookup-build',
            'jenkins.io/override-base-url':
              'https://jenkinsOverriden.example.com',
          },
        },
      },
    );
    const info: JenkinsInfo = await provider.getInstance({ entityRef });

    expect(mockCatalog.getEntityByRef).toHaveBeenCalledWith(
      entityRef,
      expect.objectContaining({
        credentials: expect.anything(),
      }),
    );
    expect(info).toMatchObject({
      baseUrl: 'https://jenkinsOverriden.example.com',
      fullJobNames: ['teamA/artistLookup-build'],
    });

    // The override must not leak into other entities on the same instance.
    mockCatalog.getEntityByRef.mockResolvedValueOnce({
      metadata: { annotations: { 'jenkins.io/job-full-name': 'other:teamB' } },
    } as unknown as Entity);
    await expect(provider.getInstance({ entityRef })).resolves.toMatchObject({
      baseUrl: 'https://jenkins.example.com',
      fullJobNames: ['teamB'],
    });
  });

  it('Override Base URL set to a non matching regex', async () => {
    const provider = configureProvider(
      {
        jenkins: {
          instances: [
            {
              name: 'other',
              baseUrl: 'https://jenkins.example.com',
              username: 'backstage - bot',
              apiKey: '123456789abcdef0123456789abcedf012',
              allowedBaseUrlOverrideRegex: 'https://.*.example.com',
            },
          ],
        },
      },
      {
        metadata: {
          annotations: {
            'jenkins.io/job-full-name': 'other:teamA/artistLookup-build',
            'jenkins.io/override-base-url': 'https://jenkinsOverriden.test.com',
          },
        },
      },
    );
    const info: JenkinsInfo = await provider.getInstance({ entityRef });

    expect(mockCatalog.getEntityByRef).toHaveBeenCalledWith(
      entityRef,
      expect.objectContaining({
        credentials: expect.anything(),
      }),
    );
    expect(info).toMatchObject({
      baseUrl: 'https://jenkins.example.com',
      fullJobNames: ['teamA/artistLookup-build'],
    });
  });

  it('Override Base URL set to a list but no override value given', async () => {
    const provider = configureProvider(
      {
        jenkins: {
          instances: [
            {
              name: 'other',
              baseUrl: 'https://jenkins.example.com',
              username: 'backstage - bot',
              apiKey: '123456789abcdef0123456789abcedf012',
              allowedBaseUrlOverrideRegex: 'https://.*.test.com',
            },
          ],
        },
      },
      {
        metadata: {
          annotations: {
            'jenkins.io/job-full-name': 'other:teamA/artistLookup-build',
          },
        },
      },
    );
    const info: JenkinsInfo = await provider.getInstance({ entityRef });

    expect(mockCatalog.getEntityByRef).toHaveBeenCalledWith(
      entityRef,
      expect.objectContaining({
        credentials: expect.anything(),
      }),
    );
    expect(info).toMatchObject({
      baseUrl: 'https://jenkins.example.com',
      fullJobNames: ['teamA/artistLookup-build'],
    });
  });

  it('Override Base URL test invalid regex skip', async () => {
    const provider = configureProvider(
      {
        jenkins: {
          instances: [
            {
              name: 'other',
              baseUrl: 'https://jenkins.example.com',
              username: 'backstage - bot',
              apiKey: '123456789abcdef0123456789abcedf012',
              allowedBaseUrlOverrideRegex: '(abc',
            },
          ],
        },
      },
      {
        metadata: {
          annotations: {
            'jenkins.io/job-full-name': 'other:teamA/artistLookup-build',
            'jenkins.io/override-base-url': 'https://jenkinsOverriden.test.com',
          },
        },
      },
    );
    const info: JenkinsInfo = await provider.getInstance({ entityRef });

    expect(mockCatalog.getEntityByRef).toHaveBeenCalledWith(
      entityRef,
      expect.objectContaining({
        credentials: expect.anything(),
      }),
    );
    expect(info).toMatchObject({
      baseUrl: 'https://jenkins.example.com',
      fullJobNames: ['teamA/artistLookup-build'],
    });
  });
});
