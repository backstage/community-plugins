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

/**
 * Handler and scaffolder-node schema contract tests.
 * Module wiring (extension-point registration) is covered in `../module.test.ts`
 * and is not replaced by these handler-level cases.
 */
import type { AuthService, LoggerService } from '@backstage/backend-plugin-api';
import type { CatalogClient } from '@backstage/catalog-client';
import { InputError } from '@backstage/errors';
import { createMockActionContext } from '@backstage/plugin-scaffolder-node-test-utils';
import {
  KubeConfig,
  type CoreV1Api,
  type V1Namespace,
} from '@kubernetes/client-node';
import {
  getGlobalDispatcher,
  MockAgent,
  setGlobalDispatcher,
  type Dispatcher,
} from 'undici';
import type { KubernetesNamespaceSettings } from '../config';
import {
  convertLabelsToObject,
  createKubernetesNamespaceAction,
} from './createKubernetesNamespace';

const LOCAL_ADDR = 'https://kube-api:5000';
const FIXTURES_DIR = `${__dirname}/../../__fixtures__/cluster-entities`;

type NamespaceReply = {
  statusCode: number;
  data: string;
  headers: Record<string, string>;
};

function readRequestBody(body: unknown): string {
  if (typeof body === 'string') {
    return body;
  }
  if (body instanceof Uint8Array) {
    return Buffer.from(body).toString('utf8');
  }
  return '';
}

function defaultNamespaceReply(namespace: V1Namespace): NamespaceReply {
  if (namespace.metadata?.name === 'error') {
    return {
      statusCode: 401,
      data: JSON.stringify({
        kind: 'Status',
        apiVersion: 'v1',
        metadata: {},
        status: 'Failure',
        message: 'Unauthorized',
        reason: 'Unauthorized',
        code: 401,
      }),
      headers: { 'content-type': 'application/json' },
    };
  }
  return {
    statusCode: 200,
    data: JSON.stringify({}),
    headers: { 'content-type': 'application/json' },
  };
}

async function captureHandlerError(run: () => Promise<void>): Promise<Error> {
  try {
    await run();
  } catch (error) {
    if (error instanceof Error) {
      return error;
    }
    throw error;
  }
  throw new Error('expected the handler to throw');
}

/** Minimal JSON Schema required-field check (no extra validator dependency). */
function missingRequiredFields(
  schema: { required?: boolean | string[] } | undefined,
  input: Record<string, unknown>,
): string[] {
  const required = Array.isArray(schema?.required) ? schema.required : [];
  return required.filter(key => input[key] === undefined);
}

describe('kubernetes:create-namespace', () => {
  let mockAgent: MockAgent;
  let originalDispatcher: Dispatcher;
  let postedBody: V1Namespace | undefined;
  let replyOverride: ((namespace: V1Namespace) => NamespaceReply) | undefined;

  beforeAll(() => {
    originalDispatcher = getGlobalDispatcher();
  });

  beforeEach(() => {
    postedBody = undefined;
    replyOverride = undefined;
    mockAgent = new MockAgent();
    mockAgent.disableNetConnect();
    setGlobalDispatcher(mockAgent);
    mockAgent
      .get(LOCAL_ADDR)
      .intercept({ path: '/api/v1/namespaces', method: 'POST' })
      .reply(opts => {
        const namespace = JSON.parse(readRequestBody(opts.body)) as V1Namespace;
        postedBody = namespace;
        const reply = (replyOverride ?? defaultNamespaceReply)(namespace);
        return {
          statusCode: reply.statusCode,
          data: reply.data,
          responseOptions: { headers: reply.headers },
        };
      })
      .persist();
  });

  afterEach(async () => {
    jest.clearAllMocks();
    await mockAgent.close();
    setGlobalDispatcher(originalDispatcher);
  });

  const catalogClientFn = jest.fn(async (entityRef: string) => {
    switch (entityRef) {
      case 'resource:foo':
        return require(`${FIXTURES_DIR}/foo`);
      case 'resource:bar':
        return require(`${FIXTURES_DIR}/bar`);
      case 'resource:qux':
        return require(`${FIXTURES_DIR}/qux`);
      case 'resource:http':
        return {
          apiVersion: 'backstage.io/v1beta1',
          kind: 'Resource',
          metadata: {
            name: 'http',
            annotations: {
              'kubernetes.io/api-server': 'http://kube-api:5000',
            },
          },
          spec: { type: 'kubernetes-cluster' },
        };
      default:
        return undefined;
    }
  });

  const auth = {
    getPluginRequestToken: jest.fn(async () => ({ token: 'catalog-token' })),
  };

  const action = createKubernetesNamespaceAction(
    {
      getEntityByRef: catalogClientFn,
    } as unknown as CatalogClient,
    { auth: auth as unknown as AuthService },
  );

  const mockContext = createMockActionContext();

  describe('scaffolder-node input schema', () => {
    it('requires namespace in the Zod → JSON Schema contract', () => {
      const inputSchema = action.schema?.input;
      expect(inputSchema).toEqual(
        expect.objectContaining({
          type: 'object',
          required: ['namespace'],
        }),
      );
      expect(inputSchema?.required).not.toContain('token');
    });

    it('requires a bearer token at run time when user tokens are allowed', async () => {
      await expect(async () => {
        await action.handler({
          ...mockContext,
          input: {
            namespace: 'foo',
            url: LOCAL_ADDR,
            skipTLSVerify: false,
          },
        });
      }).rejects.toThrow('A Kubernetes bearer token is required');
      expect(catalogClientFn).not.toHaveBeenCalled();
    });

    it('rejects missing required namespace without invoking the handler', () => {
      const missing = missingRequiredFields(action.schema?.input, {
        token: 'test-token',
        url: LOCAL_ADDR,
      });
      expect(missing).toEqual(['namespace']);
      expect(catalogClientFn).not.toHaveBeenCalled();
    });
  });

  it('should get the api url from the correct entity', async () => {
    await action.handler({
      ...mockContext,
      input: {
        namespace: 'foo',
        clusterRef: 'resource:foo',
        token: 'TOKEN',
        skipTLSVerify: false,
      },
    });

    expect(catalogClientFn).toHaveBeenCalledTimes(1);
    expect(catalogClientFn).toHaveBeenCalledWith('resource:foo', {
      token: 'catalog-token',
    });
  });

  it('posts namespace name and labels on the happy path', async () => {
    await action.handler({
      ...mockContext,
      input: {
        namespace: 'happy-ns',
        url: LOCAL_ADDR,
        token: 'test-token',
        skipTLSVerify: false,
        labels: 'app.io/type=ns;app.io/managed-by=org',
      },
    });

    expect(postedBody?.metadata?.name).toBe('happy-ns');
    expect(postedBody?.metadata?.labels).toEqual({
      'app.io/type': 'ns',
      'app.io/managed-by': 'org',
    });
    expect(catalogClientFn).not.toHaveBeenCalled();
  });

  it('should warn and try to fix the entity name', async () => {
    const mockedWarn = jest.spyOn(mockContext.logger, 'warn');
    await action.handler({
      ...mockContext,
      input: {
        namespace: 'foo',
        clusterRef: 'foo',
        token: 'TOKEN',
        skipTLSVerify: false,
      },
    });

    expect(mockedWarn).toHaveBeenCalledWith(
      'Cluster reference in the wrong format, attempting to fix it',
    );
    expect(catalogClientFn).toHaveBeenCalledTimes(1);
    expect(catalogClientFn).toHaveBeenCalledWith('resource:foo', {
      token: 'catalog-token',
    });
  });

  it('should throw if the resource is not kubernetes-cluster', async () => {
    await expect(async () => {
      await action.handler({
        ...mockContext,
        input: {
          namespace: 'bar',
          clusterRef: 'resource:bar',
          token: 'TOKEN',
          skipTLSVerify: false,
        },
      });
    }).rejects.toThrow('Resource is not of kubernetes-cluster type');

    expect(catalogClientFn).toHaveBeenCalledWith('resource:bar', {
      token: 'catalog-token',
    });
  });

  it.each([
    {
      entityName: 'resource:missing-entity',
      error: 'Resource not found',
      name: 'should throw if the entity is not found',
    },
    {
      entityName: 'resource:qux',
      error: 'Cluster resource is missing kubernetes.io/api-server annotation',
      name: 'should throw if the api url annotation is not present',
    },
  ])('$name', async ({ entityName, error }) => {
    await expect(async () => {
      await action.handler({
        ...mockContext,
        input: {
          namespace: entityName,
          clusterRef: entityName,
          token: 'TOKEN',
          skipTLSVerify: false,
        },
      });
    }).rejects.toThrow(error);

    expect(catalogClientFn).toHaveBeenCalledTimes(1);
    expect(catalogClientFn).toHaveBeenCalledWith(entityName, {
      token: 'catalog-token',
    });
  });

  it('should throw if neither url nor clusterRef is provided', async () => {
    const error = await captureHandlerError(() =>
      action.handler({
        ...mockContext,
        input: {
          namespace: 'foo',
          token: 'TOKEN',
          skipTLSVerify: false,
        },
      }),
    );
    expect(error).toBeInstanceOf(InputError);
    expect(error.message).toBe('Cluster reference or url are required');
  });

  it('should throw if url and clusterRef are provided', async () => {
    const error = await captureHandlerError(() =>
      action.handler({
        ...mockContext,
        input: {
          namespace: 'foo',
          url: 'https://example.com',
          clusterRef: 'foo',
          token: 'TOKEN',
          skipTLSVerify: false,
        },
      }),
    );
    expect(error).toBeInstanceOf(InputError);
    expect(error.message).toBe(
      "Cluster reference and url can't be specified at the same time",
    );
  });

  it('should surface a generic client HTTP error (no string body Status JSON)', async () => {
    const token = 'TOKEN';
    const error = await captureHandlerError(() =>
      action.handler({
        ...mockContext,
        input: {
          namespace: 'error',
          url: 'https://kube-api:5000',
          token,
          skipTLSVerify: false,
        },
      }),
    );

    expect(error.message).toMatch(
      /Failed to create kubernetes namespace, HTTP-Code: 401\nMessage: Unauthorized\nBody: undefined\nHeaders: /,
    );
    expect(error.message).not.toContain(token);
  });

  it('should parse string body Status JSON into an API code error message', async () => {
    const token = 'test-token';
    const statusBody = {
      kind: 'Status',
      apiVersion: 'v1',
      metadata: {},
      status: 'Failure',
      message: 'namespaces is forbidden',
      reason: 'Forbidden',
      code: 403,
    };
    replyOverride = () => ({
      statusCode: 403,
      data: JSON.stringify(statusBody),
      headers: { 'content-type': 'text/plain' },
    });

    const error = await captureHandlerError(() =>
      action.handler({
        ...mockContext,
        input: {
          namespace: 'forbidden-ns',
          url: LOCAL_ADDR,
          token,
          skipTLSVerify: false,
        },
      }),
    );

    expect(error.message).toBe(
      'Failed to create kubernetes namespace, API code: 403 -- namespaces is forbidden',
    );
    expect(error.message).not.toContain(token);
  });

  it('should fall back to the generic failure message for unparseable string body', async () => {
    const token = 'test-token';
    replyOverride = () => ({
      statusCode: 500,
      data: 'not-json',
      headers: { 'content-type': 'text/plain' },
    });

    const error = await captureHandlerError(() =>
      action.handler({
        ...mockContext,
        input: {
          namespace: 'bad-body-ns',
          url: LOCAL_ADDR,
          token,
          skipTLSVerify: false,
        },
      }),
    );

    expect(error.message).toMatch(/^Failed to create kubernetes namespace,/);
    expect(error.message).not.toContain(token);
  });

  it('should throw an error while using an invalid api url', async () => {
    await expect(async () => {
      await action.handler({
        ...mockContext,
        input: {
          namespace: 'foo',
          token: 'TOKEN',
          url: 'bar',
          skipTLSVerify: false,
        },
      });
    }).rejects.toThrow('"bar" is an invalid url');
  });

  it('should throw Cluster reference or url are required when url is an empty string', async () => {
    await expect(async () => {
      await action.handler({
        ...mockContext,
        input: {
          namespace: 'foo',
          token: 'TOKEN',
          url: '',
          skipTLSVerify: false,
        },
      });
    }).rejects.toThrow('Cluster reference or url are required');
  });

  it('should throw when catalog credentials are missing', async () => {
    const unauthenticated = createKubernetesNamespaceAction({
      getEntityByRef: catalogClientFn,
    } as unknown as CatalogClient);

    await expect(async () => {
      await unauthenticated.handler({
        ...mockContext,
        input: {
          namespace: 'foo',
          clusterRef: 'resource:foo',
          token: 'TOKEN',
          skipTLSVerify: false,
        },
      });
    }).rejects.toThrow(
      'Catalog credentials are required to resolve a cluster reference',
    );
    expect(catalogClientFn).not.toHaveBeenCalled();
  });

  it('should reject an http API url', async () => {
    await expect(async () => {
      await action.handler({
        ...mockContext,
        input: {
          namespace: 'foo',
          url: 'http://kube-api:5000',
          token: 'TOKEN',
          skipTLSVerify: false,
        },
      });
    }).rejects.toThrow('Kubernetes API URL must use https');
  });

  it('should reject an http API url from the catalog annotation', async () => {
    await expect(async () => {
      await action.handler({
        ...mockContext,
        input: {
          namespace: 'http',
          clusterRef: 'resource:http',
          token: 'TOKEN',
          skipTLSVerify: false,
        },
      });
    }).rejects.toThrow('Kubernetes API URL must use https');
  });

  it('should warn when TLS verification is skipped', async () => {
    const mockedWarn = jest.spyOn(mockContext.logger, 'warn');
    const makeApiClient = stubNamespaceClient();
    try {
      await action.handler({
        ...mockContext,
        input: {
          namespace: 'foo',
          url: LOCAL_ADDR,
          token: 'TOKEN',
          skipTLSVerify: true,
        },
      });

      expect(mockedWarn).toHaveBeenCalledWith(
        'Skipping TLS certificate verification for Kubernetes API host kube-api:5000',
      );
    } finally {
      makeApiClient.mockRestore();
    }
  });

  it('should not warn when TLS verification is left on', async () => {
    const mockedWarn = jest.spyOn(mockContext.logger, 'warn');
    await action.handler({
      ...mockContext,
      input: {
        namespace: 'foo',
        url: LOCAL_ADDR,
        token: 'TOKEN',
        skipTLSVerify: false,
      },
    });

    expect(mockedWarn).not.toHaveBeenCalledWith(
      expect.stringContaining('Skipping TLS certificate verification'),
    );
  });

  it('should reject a template URL when allowUrl is false', async () => {
    const locked = createKubernetesNamespaceAction(
      { getEntityByRef: catalogClientFn } as unknown as CatalogClient,
      {
        auth: auth as unknown as AuthService,
        settings: settings({ allowUrl: false }),
      },
    );

    await expect(async () => {
      await locked.handler({
        ...mockContext,
        input: {
          namespace: 'foo',
          url: LOCAL_ADDR,
          token: 'TOKEN',
          skipTLSVerify: false,
        },
      });
    }).rejects.toThrow('Passing a Kubernetes API URL is disabled');
  });

  it('should reject a host that is not in allowedHosts', async () => {
    const locked = createKubernetesNamespaceAction(
      { getEntityByRef: catalogClientFn } as unknown as CatalogClient,
      {
        auth: auth as unknown as AuthService,
        settings: settings({ allowedHosts: ['api.example.com'] }),
      },
    );

    await expect(async () => {
      await locked.handler({
        ...mockContext,
        input: {
          namespace: 'foo',
          url: LOCAL_ADDR,
          token: 'TOKEN',
          skipTLSVerify: false,
        },
      });
    }).rejects.toThrow(
      'Kubernetes API host kube-api:5000 is not in scaffolder.kubernetes.allowedHosts',
    );
  });

  it('should reject skipTLSVerify when the operator disables it', async () => {
    const locked = createKubernetesNamespaceAction(
      { getEntityByRef: catalogClientFn } as unknown as CatalogClient,
      {
        auth: auth as unknown as AuthService,
        settings: settings({ allowSkipTlsVerify: false }),
      },
    );

    await expect(async () => {
      await locked.handler({
        ...mockContext,
        input: {
          namespace: 'foo',
          url: LOCAL_ADDR,
          token: 'TOKEN',
          skipTLSVerify: true,
        },
      });
    }).rejects.toThrow(
      'Skipping TLS certificate verification is disabled by scaffolder.kubernetes.allowSkipTlsVerify',
    );
  });

  it('should use the platform token, CA, and TLS skip for a matching host', async () => {
    const loadFromOptions = jest.spyOn(KubeConfig.prototype, 'loadFromOptions');
    const makeApiClient = stubNamespaceClient();
    const locked = createKubernetesNamespaceAction(
      { getEntityByRef: catalogClientFn } as unknown as CatalogClient,
      {
        auth: auth as unknown as AuthService,
        settings: settings({
          allowUserToken: false,
          clusters: [
            {
              host: 'kube-api:5000',
              token: 'platform-token',
              caData: 'Y2EtZGF0YQ==',
              skipTLSVerify: true,
            },
          ],
        }),
      },
    );

    try {
      await locked.handler({
        ...mockContext,
        input: {
          namespace: 'foo',
          url: LOCAL_ADDR,
          caData: '',
          skipTLSVerify: false,
        },
      });

      expect(loadFromOptions).toHaveBeenCalledWith(
        expect.objectContaining({
          clusters: [
            expect.objectContaining({
              server: LOCAL_ADDR,
              caData: 'Y2EtZGF0YQ==',
              skipTLSVerify: true,
            }),
          ],
          users: [expect.objectContaining({ token: 'platform-token' })],
        }),
      );
    } finally {
      loadFromOptions.mockRestore();
      makeApiClient.mockRestore();
    }
  });

  it('should reject template TLS settings in platform-token mode', async () => {
    const locked = createKubernetesNamespaceAction(
      { getEntityByRef: catalogClientFn } as unknown as CatalogClient,
      {
        auth: auth as unknown as AuthService,
        settings: settings({
          allowUserToken: false,
          clusters: [
            {
              host: 'kube-api:5000',
              token: 'platform-token',
              skipTLSVerify: false,
            },
          ],
        }),
      },
    );

    for (const tlsInput of [
      { caData: 'dGVtcGxhdGUtY2E=', skipTLSVerify: false as const },
      { skipTLSVerify: true as const },
    ]) {
      const error = await captureHandlerError(() =>
        locked.handler({
          ...mockContext,
          input: {
            namespace: 'foo',
            url: LOCAL_ADDR,
            ...tlsInput,
          },
        }),
      );
      expect(error).toBeInstanceOf(InputError);
      expect(error.message).toBe(
        'Template-provided caData/skipTLSVerify is disabled; the operator cluster configuration controls TLS',
      );
    }
  });

  it('should reject a template token when user tokens are disabled', async () => {
    const locked = createKubernetesNamespaceAction(
      { getEntityByRef: catalogClientFn } as unknown as CatalogClient,
      {
        auth: auth as unknown as AuthService,
        settings: settings({
          allowUserToken: false,
          clusters: [
            {
              host: 'kube-api:5000',
              token: 'platform-token',
              skipTLSVerify: false,
            },
          ],
        }),
      },
    );

    await expect(async () => {
      await locked.handler({
        ...mockContext,
        input: {
          namespace: 'foo',
          url: LOCAL_ADDR,
          token: 'user-token',
          skipTLSVerify: false,
        },
      });
    }).rejects.toThrow('Passing a Kubernetes bearer token is disabled');
  });

  it('should reject an unknown host in platform-token mode', async () => {
    const locked = createKubernetesNamespaceAction(
      { getEntityByRef: catalogClientFn } as unknown as CatalogClient,
      {
        auth: auth as unknown as AuthService,
        settings: settings({
          allowUserToken: false,
          clusters: [
            {
              host: 'api.example.com',
              token: 'platform-token',
              skipTLSVerify: false,
            },
          ],
        }),
      },
    );

    await expect(async () => {
      await locked.handler({
        ...mockContext,
        input: {
          namespace: 'foo',
          url: LOCAL_ADDR,
          skipTLSVerify: false,
        },
      });
    }).rejects.toThrow(
      'No serviceAccount cluster is configured for Kubernetes API host kube-api:5000',
    );
  });

  it('should fail before calling the catalog when platform-token config is unusable', async () => {
    const locked = createKubernetesNamespaceAction(
      { getEntityByRef: catalogClientFn } as unknown as CatalogClient,
      {
        auth: auth as unknown as AuthService,
        settings: settings({
          allowUserToken: false,
          configError:
            'scaffolder.kubernetes.allowUserToken is false, but kubernetes.clusterLocatorMethods has no config clusters with authProvider serviceAccount and a serviceAccountToken',
        }),
      },
    );

    await expect(async () => {
      await locked.handler({
        ...mockContext,
        input: {
          namespace: 'foo',
          clusterRef: 'resource:foo',
          skipTLSVerify: false,
        },
      });
    }).rejects.toThrow(/no config clusters with authProvider serviceAccount/);
    expect(catalogClientFn).not.toHaveBeenCalled();
  });

  it('should require a cluster reference when urls are disabled and neither input is set', async () => {
    const locked = createKubernetesNamespaceAction(
      { getEntityByRef: catalogClientFn } as unknown as CatalogClient,
      {
        auth: auth as unknown as AuthService,
        settings: settings({ allowUrl: false }),
      },
    );

    const error = await captureHandlerError(() =>
      locked.handler({
        ...mockContext,
        input: {
          namespace: 'foo',
          token: 'TOKEN',
          skipTLSVerify: false,
        },
      }),
    );
    expect(error).toBeInstanceOf(InputError);
    expect(error.message).toBe(
      'A cluster reference is required; passing a Kubernetes API URL is disabled',
    );
  });

  it('should report an input error before a platform-token config error', async () => {
    const locked = createKubernetesNamespaceAction(
      { getEntityByRef: catalogClientFn } as unknown as CatalogClient,
      {
        auth: auth as unknown as AuthService,
        settings: settings({
          allowUserToken: false,
          configError:
            'scaffolder.kubernetes.allowUserToken is false, but kubernetes.clusterLocatorMethods has no config clusters with authProvider serviceAccount and a serviceAccountToken',
        }),
      },
    );

    const error = await captureHandlerError(() =>
      locked.handler({
        ...mockContext,
        input: {
          namespace: 'foo',
          url: LOCAL_ADDR,
          clusterRef: 'resource:foo',
          skipTLSVerify: false,
        },
      }),
    );
    expect(error).toBeInstanceOf(InputError);
    expect(error.message).toBe(
      "Cluster reference and url can't be specified at the same time",
    );
    expect(catalogClientFn).not.toHaveBeenCalled();
  });

  it('should throw if undefined is provided as api url', async () => {
    await expect(async () => {
      await action.handler({
        ...mockContext,
        input: {
          namespace: 'foo',
          token: 'TOKEN',
          url: undefined,
          skipTLSVerify: false,
        },
      });
    }).rejects.toThrow('Cluster reference or url are required');
  });
});

function stubNamespaceClient() {
  return jest.spyOn(KubeConfig.prototype, 'makeApiClient').mockReturnValue({
    createNamespace: jest.fn(async () => ({})),
  } as unknown as CoreV1Api);
}

function settings(
  overrides: Partial<KubernetesNamespaceSettings> = {},
): KubernetesNamespaceSettings {
  return {
    allowUrl: true,
    allowSkipTlsVerify: true,
    allowUserToken: true,
    clusters: [],
    ...overrides,
  };
}

describe('convertLabelsToObject', () => {
  const logger = {
    warn: jest.fn(),
  } as unknown as LoggerService & { warn: jest.Mock };

  beforeEach(() => {
    logger.warn.mockClear();
  });

  test('converts labels string to object', () => {
    const labelsString = 'key1=value1;key2=value2;key3=value3';
    const expectedObject = {
      key1: 'value1',
      key2: 'value2',
      key3: 'value3',
    };
    expect(convertLabelsToObject(labelsString, logger)).toEqual(expectedObject);
  });

  test('handles empty string', () => {
    expect(convertLabelsToObject('', logger)).toEqual({});
    expect(logger.warn).toHaveBeenCalled();
  });

  test('handles invalid input', () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation();
    expect(convertLabelsToObject('key1value1;', logger)).toEqual({});
    expect(logger.warn).toHaveBeenCalled();
    expect(consoleError).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });

  test('handles invalid labels', () => {
    expect(
      convertLabelsToObject('key1value1;key2=value2;=value3', logger),
    ).toEqual({
      key2: 'value2',
    });
    expect(logger.warn).toHaveBeenCalledWith(
      "Invalid label: 'key1value1'. Label must contain at least one '=' character.",
    );
  });
});
