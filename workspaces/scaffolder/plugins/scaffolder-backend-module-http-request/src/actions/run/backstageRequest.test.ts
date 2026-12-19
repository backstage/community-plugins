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
// Copyright 2021 Larder Software Limited
// Migrated from https://github.com/RoadieHQ/roadie-backstage-plugins in 2026.
import os from 'os'; // eslint-disable-line

import { PassThrough } from 'stream'; // eslint-disable-line
import { mockServices } from '@backstage/backend-test-utils';
import { ConfigReader } from '@backstage/config';
import { UrlPatternDiscovery } from '@backstage/core-app-api';
import { InputError } from '@backstage/errors';
import { createHttpBackstageAction } from './backstageRequest';
import { http } from './helpers';

jest.mock('./helpers', () => ({
  ...jest.requireActual('./helpers.ts'),
  http: jest.fn(),
}));

describe('http:backstage:request', () => {
  let action: any;
  const mockBaseUrl = 'http://backstage.tests';
  const logger = mockServices.logger.mock();
  const loggerSpy = jest.spyOn(logger, 'info');
  const discovery = UrlPatternDiscovery.compile(`${mockBaseUrl}/{{pluginId}}`);

  beforeEach(() => {
    jest.resetAllMocks();
    action = createHttpBackstageAction({ discovery });
  });

  const mockContext = {
    workspacePath: os.tmpdir(),
    logger: logger,
    logStream: new PassThrough(),
    output: jest.fn(),
    createTemporaryDirectory: jest.fn(),
    isDryRun: false,
  };

  describe('when the action runs correctly', () => {
    describe('with path simple request', () => {
      it('should create a request and add baseurl of app', async () => {
        (http as jest.Mock).mockReturnValue({
          code: 200,
          headers: {},
          body: {},
        });
        await action.handler({
          ...mockContext,
          input: {
            path: '/api/proxy/foo',
            method: 'GET',
          },
        });
        expect(http).toHaveBeenCalledWith(
          {
            url: 'http://backstage.tests/api/proxy/foo',
            method: 'GET',
            headers: {},
          },
          logger,
          false,
        );
      });
    });

    describe('with body defined as application/json', () => {
      it('should create a request and pass body parameter', async () => {
        (http as jest.Mock).mockReturnValue({
          code: 200,
          headers: {},
          body: {},
        });
        await action.handler({
          ...mockContext,
          input: {
            path: '/api/proxy/foo',
            method: 'POST',
            headers: {
              'content-type': 'application/json',
            },
            body: {
              name: 'test',
            },
          },
        });
        expect(http).toHaveBeenCalledWith(
          {
            url: 'http://backstage.tests/api/proxy/foo',
            method: 'POST',
            headers: {
              'content-type': 'application/json',
            },
            body: '{"name":"test"}',
          },
          logger,
          false,
        );
      });
    });

    describe('with body defined as application/json and passing a string', () => {
      it('should create a request and pass body parameter', async () => {
        (http as jest.Mock).mockReturnValue({
          code: 200,
          headers: {},
          body: {},
        });
        await action.handler({
          ...mockContext,
          input: {
            path: '/api/proxy/foo',
            method: 'POST',
            headers: {
              'content-type': 'application/json',
            },
            body: JSON.stringify({
              name: 'test',
            }),
          },
        });
        expect(http).toHaveBeenCalledWith(
          {
            url: 'http://backstage.tests/api/proxy/foo',
            method: 'POST',
            headers: {
              'content-type': 'application/json',
            },
            body: '{"name":"test"}',
          },
          logger,
          false,
        );
      });
    });

    describe('with body defined as a string', () => {
      it('should create a request and pass body parameter', async () => {
        (http as jest.Mock).mockReturnValue({
          code: 200,
          headers: {},
          body: {},
        });
        await action.handler({
          ...mockContext,
          input: {
            path: '/api/proxy/foo',
            method: 'POST',
            body: 'test',
          },
        });
        expect(http).toHaveBeenCalledWith(
          {
            url: 'http://backstage.tests/api/proxy/foo',
            method: 'POST',
            headers: {},
            body: 'test',
          },
          logger,
          false,
        );
      });
    });

    describe('with body defined as a string xml', () => {
      it('should create a request and pass body parameter', async () => {
        (http as jest.Mock).mockReturnValue({
          code: 200,
          headers: {},
          body: {},
        });
        await action.handler({
          ...mockContext,
          input: {
            path: '/api/proxy/foo',
            method: 'POST',
            body: '<?xml version="1.0" encoding="UTF-8"><node>asdf</node>',
          },
        });
        expect(http).toHaveBeenCalledWith(
          {
            url: 'http://backstage.tests/api/proxy/foo',
            method: 'POST',
            headers: {},
            body: '<?xml version="1.0" encoding="UTF-8"><node>asdf</node>',
          },
          logger,
          false,
        );
      });
    });

    describe('with body defined as application/json and passing an array', () => {
      it('should create a request and pass body parameter', async () => {
        (http as jest.Mock).mockReturnValue({
          code: 200,
          headers: {},
          body: {},
        });
        await action.handler({
          ...mockContext,
          input: {
            path: '/api/proxy/foo',
            method: 'POST',
            headers: {
              'content-type': 'application/json',
            },
            body: JSON.stringify([
              {
                name: 'test',
              },
            ]),
          },
        });
        expect(http).toHaveBeenCalledWith(
          {
            url: 'http://backstage.tests/api/proxy/foo',
            method: 'POST',
            headers: {
              'content-type': 'application/json',
            },
            body: '[{"name":"test"}]',
          },
          logger,
          false,
        );
      });
      it('should create a request and pass body parameter regardless of the header casing', async () => {
        (http as jest.Mock).mockReturnValue({
          code: 200,
          headers: {},
          body: {},
        });
        await action.handler({
          ...mockContext,
          input: {
            path: '/api/proxy/foo',
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify([
              {
                name: 'test',
              },
            ]),
          },
        });
        expect(http).toHaveBeenCalledWith(
          {
            url: 'http://backstage.tests/api/proxy/foo',
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: '[{"name":"test"}]',
          },
          logger,
          false,
        );
      });
    });

    describe('with authorization header', () => {
      const BACKSTAGE_TOKEN = 'BACKSTAGE_TOKEN';
      it('should create a request and pass backstage token as authorization header', async () => {
        (http as jest.Mock).mockReturnValue({
          code: 200,
          headers: {},
          body: {},
        });
        await action.handler({
          ...mockContext,
          secrets: {
            backstageToken: BACKSTAGE_TOKEN,
          },
          input: {
            path: '/api/proxy/foo',
            method: 'POST',
            body: 'test',
            headers: {},
          },
        });
        expect(http).toHaveBeenCalledWith(
          {
            url: 'http://backstage.tests/api/proxy/foo',
            method: 'POST',
            headers: {
              authorization: `Bearer ${BACKSTAGE_TOKEN}`,
            },
            body: 'test',
          },
          logger,
          false,
        );
      });

      it('should create a request and pass custom authorization header from input', async () => {
        const HEADERS = {
          Authorization: '123',
          Test: 'some-test',
        };

        (http as jest.Mock).mockReturnValue({
          code: 200,
          headers: {},
          body: {},
        });
        await action.handler({
          ...mockContext,
          secrets: {
            backstageToken: BACKSTAGE_TOKEN,
          },
          input: {
            path: '/api/proxy/foo',
            method: 'POST',
            body: 'test',
            headers: HEADERS,
          },
        });
        expect(http).toHaveBeenCalledWith(
          {
            url: 'http://backstage.tests/api/proxy/foo',
            method: 'POST',
            headers: HEADERS,
            body: 'test',
          },
          logger,
          false,
        );
      });
    });

    describe('with body undefined', () => {
      it('should create a request and body should be undefined', async () => {
        (http as jest.Mock).mockReturnValue({
          code: 200,
          headers: {},
          body: {},
        });
        await action.handler({
          ...mockContext,
          input: {
            path: '/api/proxy/foo',
            method: 'POST',
            headers: {
              'content-type': 'application/json',
            },
          },
        });
        expect(http).toHaveBeenCalledWith(
          {
            url: 'http://backstage.tests/api/proxy/foo',
            method: 'POST',
            headers: {
              'content-type': 'application/json',
            },
            body: undefined,
          },
          logger,
          false,
        );
      });
    });

    describe('with useBackstageToken: true and auth service defined', () => {
      it('should use backstageToken from secrets instead of plugin token exchange', async () => {
        const BACKSTAGE_TOKEN = 'caller-token';
        const mockAuth = {
          getPluginRequestToken: jest
            .fn()
            .mockResolvedValue({ token: 'plugin-token' }),
        };
        const actionWithAuth = createHttpBackstageAction({
          discovery,
          auth: mockAuth as any,
        });
        (http as jest.Mock).mockReturnValue({
          code: 200,
          headers: {},
          body: {},
        });
        await actionWithAuth.handler({
          ...mockContext,
          secrets: { backstageToken: BACKSTAGE_TOKEN },
          input: {
            path: '/api/proxy/foo',
            method: 'GET',
            timeout: 60000,
            useBackstageToken: true,
          },
        } as any);
        expect(mockAuth.getPluginRequestToken).not.toHaveBeenCalled();
        expect(http).toHaveBeenCalledWith(
          {
            url: 'http://backstage.tests/api/proxy/foo',
            method: 'GET',
            timeout: 60000,
            headers: { authorization: `Bearer ${BACKSTAGE_TOKEN}` },
            body: undefined,
          },
          logger,
          false,
        );
      });

      it('should fall back to plugin token exchange when useBackstageToken is not set', async () => {
        const mockAuth = {
          getPluginRequestToken: jest
            .fn()
            .mockResolvedValue({ token: 'plugin-token' }),
        };
        const actionWithAuth = createHttpBackstageAction({
          discovery,
          auth: mockAuth as any,
        });
        (http as jest.Mock).mockReturnValue({
          code: 200,
          headers: {},
          body: {},
        });
        await actionWithAuth.handler({
          ...mockContext,
          getInitiatorCredentials: jest.fn().mockResolvedValue({}),
          secrets: { backstageToken: 'caller-token' },
          input: {
            path: '/api/proxy/foo',
            method: 'GET',
            timeout: 60000,
          },
        } as any);
        expect(mockAuth.getPluginRequestToken).toHaveBeenCalled();
        expect(http).toHaveBeenCalledWith(
          {
            url: 'http://backstage.tests/api/proxy/foo',
            method: 'GET',
            timeout: 60000,
            headers: { authorization: 'Bearer plugin-token' },
            body: undefined,
          },
          logger,
          false,
        );
      });
    });

    describe('with a token request', () => {
      it('should create a request', async () => {
        (http as jest.Mock).mockReturnValue({
          code: 200,
          headers: {},
          body: {},
        });
        await action.handler({
          ...mockContext,
          secrets: { backstageToken: 'some-token' },
          input: {
            path: `/api/proxy/foo`,
            method: 'GET',
          },
        });
        expect(http).toHaveBeenCalledWith(
          {
            url: `${mockBaseUrl}/api/proxy/foo`,
            method: 'GET',
            headers: {
              authorization: 'Bearer some-token',
            },
          },
          logger,
          false,
        );
      });
    });

    describe('with logging enabled', () => {
      it('should create a request with logging', async () => {
        (http as jest.Mock).mockReturnValue({
          code: 200,
          headers: {},
          body: {},
        });
        const expectedLog =
          'Creating GET request with http:backstage:request scaffolder action against /api/proxy/foo';
        await action.handler({
          ...mockContext,
          input: {
            path: '/api/proxy/foo',
            method: 'GET',
          },
        });
        expect(loggerSpy).toHaveBeenCalledTimes(1);
        expect(loggerSpy.mock.calls[0]).toContain(expectedLog);
        expect(http).toHaveBeenCalledWith(
          {
            url: 'http://backstage.tests/api/proxy/foo',
            method: 'GET',
            headers: {},
          },
          logger,
          false,
        );
      });
    });

    describe('with logging turned off', () => {
      it('should create a request without logging', async () => {
        (http as jest.Mock).mockReturnValue({
          code: 200,
          headers: {},
          body: {},
        });
        const expectedLog =
          'Creating GET request with http:backstage:request scaffolder action';
        await action.handler({
          ...mockContext,
          input: {
            path: '/api/proxy/foo',
            method: 'GET',
            logRequestPath: false,
          },
        });
        expect(loggerSpy).toHaveBeenCalledTimes(1);
        expect(loggerSpy.mock.calls[0]).toContain(expectedLog);
        expect(http).toHaveBeenCalledWith(
          {
            url: 'http://backstage.tests/api/proxy/foo',
            method: 'GET',
            headers: {},
          },
          logger,
          false,
        );
      });
    });

    describe('with dry run enabled', () => {
      beforeEach(() => {
        mockContext.isDryRun = true;
      });

      afterEach(() => {
        mockContext.isDryRun = false;
      });

      it('should call http when a safe method is passed', async () => {
        (http as jest.Mock).mockReturnValue({
          code: 200,
          headers: {},
          body: {},
        });
        const expectedLog =
          'Creating GET request with http:backstage:request scaffolder action';
        await action.handler({
          ...mockContext,
          input: {
            path: '/api/proxy/foo',
            method: 'GET',
            logRequestPath: false,
          },
        });
        expect(loggerSpy).toHaveBeenCalledTimes(1);
        expect(loggerSpy.mock.calls[0]).toContain(expectedLog);
        expect(http).toHaveBeenCalledWith(
          {
            url: 'http://backstage.tests/api/proxy/foo',
            method: 'GET',
            headers: {},
          },
          logger,
          false,
        );
      });

      it('should skip when an unsafe method is passed', async () => {
        (http as jest.Mock).mockReturnValue({
          code: 200,
          headers: {},
          body: {},
        });
        const expectedLog =
          "Dry run mode. Skipping non dry-run safe method 'POST' request to /api/proxy/foo";
        await action.handler({
          ...mockContext,
          input: {
            path: '/api/proxy/foo',
            method: 'POST',
            logRequestPath: false,
          },
        });
        expect(loggerSpy).toHaveBeenCalledTimes(2);
        expect(loggerSpy.mock.calls[1]).toContain(expectedLog);
        expect(http).not.toHaveBeenCalled();
      });
    });
  });

  describe('with idempotencyKey (checkpoint / task recovery)', () => {
    const makeCheckpointContext = () => {
      const checkpoint = jest.fn(
        async ({ fn }: { key: string; fn: () => Promise<any> }) => fn(),
      );
      return { ...mockContext, checkpoint };
    };

    it('wraps the request in ctx.checkpoint when idempotencyKey is set and checkpoint is available', async () => {
      (http as jest.Mock).mockResolvedValue({
        code: 201,
        headers: {},
        body: { id: 'PROJ-1' },
      });
      const ctx: any = makeCheckpointContext();
      await action.handler({
        ...ctx,
        input: {
          path: '/api/proxy/jira/issue',
          method: 'POST',
          idempotencyKey: 'jira.create.parent',
        },
      });
      expect(ctx.checkpoint).toHaveBeenCalledWith({
        key: 'jira.create.parent',
        fn: expect.any(Function),
      });
      expect(http).toHaveBeenCalledTimes(1);
      expect(ctx.output).toHaveBeenCalledWith('code', 201);
      expect(ctx.output).toHaveBeenCalledWith('body', { id: 'PROJ-1' });
    });

    it('falls back to sending the request directly when idempotencyKey is set but checkpoint is unavailable', async () => {
      (http as jest.Mock).mockResolvedValue({
        code: 200,
        headers: {},
        body: {},
      });
      await action.handler({
        ...mockContext,
        input: {
          path: '/api/proxy/jira/issue',
          method: 'POST',
          idempotencyKey: 'jira.create.parent',
        },
      });
      expect(http).toHaveBeenCalledTimes(1);
    });

    it('does not use checkpoint when idempotencyKey is not provided', async () => {
      (http as jest.Mock).mockResolvedValue({
        code: 200,
        headers: {},
        body: {},
      });
      const ctx: any = makeCheckpointContext();
      await action.handler({
        ...ctx,
        input: {
          path: '/api/proxy/foo',
          method: 'POST',
        },
      });
      expect(ctx.checkpoint).not.toHaveBeenCalled();
      expect(http).toHaveBeenCalledTimes(1);
    });
  });

  describe('operator locks', () => {
    const httpConfig = (httpSettings: {
      allowUserToken?: boolean;
      allowedMethods?: string[];
      allowedHosts?: string[];
      allowedPlugins?: string[];
      allowedPaths?: string[];
    }) => new ConfigReader({ scaffolder: { http: httpSettings } });

    const okResponse = { code: 200, headers: {}, body: {} };

    const run = (
      locked: ReturnType<typeof createHttpBackstageAction>,
      input: Record<string, unknown>,
      extra: Record<string, unknown> = {},
    ) =>
      locked.handler({
        ...mockContext,
        ...extra,
        input,
      } as any);

    beforeEach(() => {
      (http as jest.Mock).mockResolvedValue(okResponse);
    });

    it('allows /catalog/entities when no config is set and when host lists are empty', async () => {
      const empty = createHttpBackstageAction({
        discovery,
        config: httpConfig({ allowedHosts: [] }),
      });
      await action.handler({
        ...mockContext,
        input: { path: '/catalog/entities', method: 'GET' },
      });
      await run(empty, { path: '/catalog/entities', method: 'GET' });
      expect(http).toHaveBeenCalledTimes(2);
      expect(http).toHaveBeenCalledWith(
        expect.objectContaining({
          url: 'http://backstage.tests/catalog/entities',
        }),
        logger,
        false,
      );
    });

    it('allows a resolved host that is listed', async () => {
      const locked = createHttpBackstageAction({
        discovery,
        config: httpConfig({ allowedHosts: ['backstage.tests'] }),
      });
      await run(locked, { path: '/catalog/entities', method: 'GET' });
      expect(http).toHaveBeenCalledWith(
        expect.objectContaining({
          url: 'http://backstage.tests/catalog/entities',
        }),
        logger,
        false,
      );
    });

    it('rejects a host that is not listed before minting a token', async () => {
      const getPluginRequestToken = jest.fn();
      const locked = createHttpBackstageAction({
        discovery,
        auth: { getPluginRequestToken } as any,
        config: httpConfig({ allowedHosts: ['other.example.com'] }),
      });
      await expect(
        run(locked, { path: '/catalog/entities', method: 'GET' }),
      ).rejects.toThrow(InputError);
      await expect(
        run(locked, { path: '/catalog/entities', method: 'GET' }),
      ).rejects.toThrow(
        "Target host 'backstage.tests' is not permitted by 'scaffolder.http.allowedHosts'.",
      );
      expect(getPluginRequestToken).not.toHaveBeenCalled();
      expect(http).not.toHaveBeenCalled();
    });

    it('treats a non-default port as part of the host', async () => {
      const portDiscovery = UrlPatternDiscovery.compile(
        'http://127.0.0.1:7007/{{pluginId}}',
      );
      const rejected = createHttpBackstageAction({
        discovery: portDiscovery,
        config: httpConfig({ allowedHosts: ['127.0.0.1'] }),
      });
      await expect(
        run(rejected, { path: '/catalog/entities', method: 'GET' }),
      ).rejects.toThrow(
        "Target host '127.0.0.1:7007' is not permitted by 'scaffolder.http.allowedHosts'.",
      );

      const allowed = createHttpBackstageAction({
        discovery: portDiscovery,
        config: httpConfig({ allowedHosts: ['127.0.0.1:7007'] }),
      });
      await run(allowed, { path: '/catalog/entities', method: 'GET' });
      expect(http).toHaveBeenCalledWith(
        expect.objectContaining({
          url: 'http://127.0.0.1:7007/catalog/entities',
        }),
        logger,
        false,
      );

      const localDiscovery = UrlPatternDiscovery.compile(
        'http://localhost:7007/{{pluginId}}',
      );
      const cased = createHttpBackstageAction({
        discovery: localDiscovery,
        config: httpConfig({ allowedHosts: ['LocalHost.:7007'] }),
      });
      await run(cased, { path: '/catalog/entities', method: 'GET' });
      expect(http).toHaveBeenCalledWith(
        expect.objectContaining({
          url: 'http://localhost:7007/catalog/entities',
        }),
        logger,
        false,
      );
    });

    it('rejects methods outside allowedMethods and ignores an empty list', async () => {
      const locked = createHttpBackstageAction({
        discovery,
        config: httpConfig({ allowedMethods: ['GET'] }),
      });
      await expect(
        run(locked, { path: '/catalog/entities', method: 'POST' }),
      ).rejects.toThrow(
        "HTTP method 'POST' is not permitted by 'scaffolder.http.allowedMethods'.",
      );
      expect(http).not.toHaveBeenCalled();

      const open = createHttpBackstageAction({
        discovery,
        config: httpConfig({ allowedMethods: [] }),
      });
      await run(open, { path: '/catalog/entities', method: 'POST' });
      expect(http).toHaveBeenCalledTimes(1);
    });

    it('allows a listed plugin and rejects any other plugin id', async () => {
      const locked = createHttpBackstageAction({
        discovery,
        config: httpConfig({ allowedPlugins: ['catalog'] }),
      });
      await run(locked, { path: '/catalog/entities', method: 'GET' });

      const getPluginRequestToken = jest.fn();
      const withAuth = createHttpBackstageAction({
        discovery,
        auth: { getPluginRequestToken } as any,
        config: httpConfig({ allowedPlugins: ['catalog'] }),
      });
      await expect(
        run(withAuth, { path: '/permission/policies', method: 'POST' }),
      ).rejects.toThrow(
        "Plugin 'permission' is not permitted by 'scaffolder.http.allowedPlugins'.",
      );
      expect(getPluginRequestToken).not.toHaveBeenCalled();
      expect(http).toHaveBeenCalledTimes(1);
    });

    it('matches path prefixes on a segment boundary and ignores a leading slash', async () => {
      const locked = createHttpBackstageAction({
        discovery,
        config: httpConfig({ allowedPaths: ['/snyk'] }),
      });
      await run(locked, { path: '/proxy/snyk/org/acme', method: 'GET' });
      await expect(
        run(locked, { path: '/proxy/snyk-evil', method: 'GET' }),
      ).rejects.toThrow(
        "Path 'snyk-evil' is not permitted by 'scaffolder.http.allowedPaths'.",
      );
      await expect(
        run(locked, { path: '/proxy/other', method: 'GET' }),
      ).rejects.toThrow(
        "Path 'other' is not permitted by 'scaffolder.http.allowedPaths'.",
      );
      expect(http).toHaveBeenCalledTimes(1);
      expect(http).toHaveBeenCalledWith(
        expect.objectContaining({
          url: 'http://backstage.tests/proxy/snyk/org/acme',
        }),
        logger,
        false,
      );
    });

    it('rejects a resolved path that leaves the plugin or the allowed prefix', async () => {
      const getPluginRequestToken = jest.fn();
      const locked = createHttpBackstageAction({
        discovery,
        auth: { getPluginRequestToken } as any,
        config: httpConfig({
          allowedPlugins: ['proxy'],
          allowedPaths: ['snyk'],
        }),
      });
      for (const path of [
        '/proxy/snyk/a/../../../catalog/entities',
        '/proxy/snyk/a/%2e%2e/%2e%2e/%2e%2e/catalog/entities',
        '/proxy/snyk/../other',
      ]) {
        await expect(run(locked, { path, method: 'GET' })).rejects.toThrow(
          InputError,
        );
      }
      await expect(
        run(locked, { path: '/proxy/snyk/../other', method: 'GET' }),
      ).rejects.toThrow(
        "Path 'other' is not permitted by 'scaffolder.http.allowedPaths'.",
      );
      await expect(
        run(locked, {
          path: '/proxy/snyk/a/../../../catalog/entities',
          method: 'GET',
        }),
      ).rejects.toThrow(/resolves outside plugin 'proxy'/);
      expect(getPluginRequestToken).not.toHaveBeenCalled();
      expect(http).not.toHaveBeenCalled();

      await run(
        locked,
        { path: '/proxy/snyk/org/acme', method: 'GET' },
        { getInitiatorCredentials: jest.fn().mockResolvedValue({}) },
      );
      expect(http).toHaveBeenCalledTimes(1);
    });

    it('rejects a path prefix that is only a slash', () => {
      expect(() =>
        createHttpBackstageAction({
          discovery,
          config: httpConfig({ allowedPaths: ['/'] }),
        }),
      ).toThrow(
        "A scaffolder.http.allowedPaths entry must not be empty or only '/'.",
      );
    });

    it('treats empty plugin and path lists as unset, and ignores one leading slash on the path', async () => {
      const locked = createHttpBackstageAction({
        discovery,
        config: httpConfig({ allowedPlugins: [], allowedPaths: [] }),
      });
      await run(locked, { path: '/permission/policies', method: 'GET' });
      await run(locked, { path: 'catalog/entities', method: 'GET' });

      const plugins = createHttpBackstageAction({
        discovery,
        config: httpConfig({ allowedPlugins: ['catalog'] }),
      });
      await run(plugins, { path: 'catalog/entities', method: 'GET' });
      await run(plugins, { path: '/catalog/entities', method: 'GET' });
      expect(http).toHaveBeenCalledTimes(4);
    });

    it('rejects raw user tokens when user tokens are disabled', async () => {
      const getPluginRequestToken = jest.fn();
      const locked = createHttpBackstageAction({
        discovery,
        auth: { getPluginRequestToken } as any,
        config: httpConfig({ allowUserToken: false }),
      });
      const credentials = {
        secrets: { backstageToken: 'caller-token' },
        getInitiatorCredentials: jest.fn().mockResolvedValue({}),
      };

      await expect(
        run(
          locked,
          { path: '/catalog/entities', method: 'GET', useBackstageToken: true },
          credentials,
        ),
      ).rejects.toThrow(
        "useBackstageToken is not permitted by 'scaffolder.http.allowUserToken'.",
      );
      expect(getPluginRequestToken).not.toHaveBeenCalled();

      const noAuth = createHttpBackstageAction({
        discovery,
        config: httpConfig({ allowUserToken: false }),
      });
      await expect(
        run(noAuth, { path: '/catalog/entities', method: 'GET' }, credentials),
      ).rejects.toThrow(
        "Authentication is required when 'scaffolder.http.allowUserToken' is false.",
      );

      getPluginRequestToken.mockResolvedValue({});
      await expect(
        run(locked, { path: '/catalog/entities', method: 'GET' }, credentials),
      ).rejects.toThrow(
        "A plugin request token is required when 'scaffolder.http.allowUserToken' is false.",
      );
      expect(http).not.toHaveBeenCalled();
    });

    it('sends the plugin token unless the template sets Authorization', async () => {
      const getPluginRequestToken = jest
        .fn()
        .mockResolvedValue({ token: 'plugin-token' });
      const locked = createHttpBackstageAction({
        discovery,
        auth: { getPluginRequestToken } as any,
        config: httpConfig({ allowUserToken: false }),
      });
      const credentials = {
        secrets: { backstageToken: 'caller-token' },
        getInitiatorCredentials: jest.fn().mockResolvedValue({}),
      };

      await run(
        locked,
        { path: '/catalog/entities', method: 'GET' },
        credentials,
      );
      expect(getPluginRequestToken).toHaveBeenCalledTimes(1);
      expect(http).toHaveBeenCalledWith(
        expect.objectContaining({
          headers: { authorization: 'Bearer plugin-token' },
        }),
        logger,
        false,
      );

      await run(
        locked,
        {
          path: '/catalog/entities',
          method: 'GET',
          headers: { Authorization: 'Bearer template-token' },
        },
        credentials,
      );
      expect(getPluginRequestToken).toHaveBeenCalledTimes(1);
      expect(http).toHaveBeenCalledWith(
        expect.objectContaining({
          headers: { Authorization: 'Bearer template-token' },
        }),
        logger,
        false,
      );

      const noAuth = createHttpBackstageAction({
        discovery,
        config: httpConfig({ allowUserToken: false }),
      });
      await run(noAuth, {
        path: '/catalog/entities',
        method: 'GET',
        headers: { Authorization: 'Bearer template-token' },
      });
      expect(http).toHaveBeenCalledTimes(3);
    });
  });
});
