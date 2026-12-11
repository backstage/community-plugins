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

import { AuthService } from '@backstage/backend-plugin-api';
import { Config } from '@backstage/config';
import { DiscoveryApi } from '@backstage/core-plugin-api';
import { InputError } from '@backstage/errors';
import { createTemplateAction } from '@backstage/plugin-scaffolder-node';
import {
  generateBackstageUrl,
  getObjFieldCaseInsensitively,
  http,
  splitBackstagePath,
} from './helpers';
import {
  comparableHost,
  HttpActionSettings,
  readHttpActionSettings,
  remainderMatchesPrefix,
} from './settings';
import { Body, HttpOptions } from './types';

/**
 * Creates a new action that sends an HTTP request to the Backstage API.
 *
 * @param options - Configuration options for the action, including the Discovery API,
 * optional Auth Service, and optional Config for `scaffolder.http` locks.
 * @returns A Scaffolder Template Action.
 * @public
 */
export function createHttpBackstageAction(options: {
  discovery: DiscoveryApi;
  auth?: AuthService;
  config?: Config;
}) {
  const { discovery, auth } = options;
  const settings = readHttpActionSettings(options.config);
  const actionId = 'http:backstage:request';

  return createTemplateAction({
    id: actionId,
    description:
      'Sends an HTTP request to the Backstage API. By default it authenticates with an on-behalf-of plugin token for the caller. A template Authorization header is sent unchanged.',
    supportsDryRun: true,
    schema: {
      input: z =>
        z.object({
          path: z.string().describe('The url path you want to query'),
          method: z
            .enum([
              'GET',
              'HEAD',
              'OPTIONS',
              'POST',
              'UPDATE',
              'DELETE',
              'PUT',
              'PATCH',
            ])
            .describe('The method type of the request'),
          headers: z
            .record(z.any())
            .optional()
            .describe('The headers you would like to pass to your request'),
          params: z
            .record(z.any())
            .optional()
            .describe(
              'The query parameters you would like to pass to your request',
            ),
          body: z
            .any()
            .optional()
            .describe('The body you would like to pass to your request'),
          logRequestPath: z
            .boolean()
            .optional()
            .describe('Option to turn request path logging off. On by default'),
          continueOnBadResponse: z
            .boolean()
            .optional()
            .describe(
              'Return response code and body and continue to next scaffolder step if the response status is 4xx or 5xx. By default the step will fail if any status code is returned 400 and above.',
            ),
          timeout: z
            .number()
            .optional()
            .describe('Timeout for the request (milliseconds)')
            .default(60000),
          useBackstageToken: z
            .boolean()
            .optional()
            .describe(
              "When true, use the backstageToken from task secrets as the Authorization header instead of exchanging initiator credentials for a plugin token. Useful when the request needs to carry the caller's token directly.",
            ),
          idempotencyKey: z
            .string()
            .optional()
            .describe(
              "When set and the scaffolder supports checkpoints (experimental task recovery), the request is wrapped in a checkpoint with this key. The HTTP request is then executed at most once per task: on a task restart/recovery the cached response is returned instead of sending the request again. Use a key that is stable and unique within the template (e.g. 'jira.create.parent'). This makes non-idempotent requests (creating tickets, issues, etc.) safe to use with recoverable templates. When omitted, behaviour is unchanged and the request is sent on every run.",
            ),
        }),
      output: z =>
        z.object({
          code: z
            .string()
            .describe('The response code of the request')
            .optional(),
          headers: z
            .record(z.any())
            .describe('The headers of the response')
            .optional(),
          body: z.any().describe('The body of the response').optional(),
        }),
    },

    async handler(ctx) {
      const { input } = ctx;
      const { method, params } = input;
      const logRequestPath = input.logRequestPath ?? true;
      const { pluginId } = splitBackstagePath(input.path);

      assertMethodAllowed(settings, method);
      assertPluginAllowed(settings, pluginId);

      const continueOnBadResponse = input.continueOnBadResponse || false;
      const url = await generateBackstageUrl(discovery, input.path);
      if (
        settings.allowedPlugins.length > 0 ||
        settings.allowedPaths.length > 0
      ) {
        const normalizedRemainder = remainderUnderPlugin(
          url,
          await discovery.getBaseUrl(pluginId),
          pluginId,
          input.path,
        );
        assertPathAllowed(settings, normalizedRemainder);
      }
      assertHostAllowed(settings, url);

      const templateAuthorization = getObjFieldCaseInsensitively(
        input.headers,
        'authorization',
      );
      const token = templateAuthorization
        ? undefined
        : await resolveRequestToken({
            settings,
            useBackstageToken: input.useBackstageToken,
            backstageToken: ctx.secrets?.backstageToken,
            auth,
            pluginId,
            getInitiatorCredentials: () => ctx.getInitiatorCredentials(),
          });
      if (logRequestPath) {
        ctx.logger.info(
          `Creating ${method} request with ${actionId} scaffolder action against ${input.path}`,
        );
      } else {
        ctx.logger.info(
          `Creating ${method} request with ${actionId} scaffolder action`,
        );
      }

      const queryParams: string = params
        ? new URLSearchParams(params).toString()
        : '';

      let inputBody: Body = undefined;

      const inputHeaders: [string, any][] | undefined =
        input.headers && Object.entries(input.headers);
      if (
        input.body &&
        typeof input.body !== 'string' &&
        inputHeaders &&
        inputHeaders.find(
          kv =>
            kv[0].toLowerCase() === 'content-type' &&
            kv[1].toLowerCase().includes('json'),
        )
      ) {
        inputBody = JSON.stringify(input.body);
      } else {
        inputBody = input.body;
      }

      const httpOptions: HttpOptions = {
        method: input.method,
        timeout: input.timeout,
        url: queryParams !== '' ? `${url}?${queryParams}` : url,
        headers: input.headers ? { ...input.headers } : {},
        body: inputBody,
      };

      if (token) {
        ctx.logger.info(`Token is defined. Setting authorization header.`);
        httpOptions.headers.authorization = `Bearer ${token}`;
      }

      const dryRunSafeMethods = new Set(['GET', 'HEAD', 'OPTIONS']);
      if (ctx.isDryRun === true && !dryRunSafeMethods.has(method)) {
        ctx.logger.info(
          `Dry run mode. Skipping non dry-run safe method '${method}' request to ${
            queryParams !== '' ? `${input.path}?${queryParams}` : input.path
          }`,
        );
        return;
      }

      const sendRequest = () =>
        http(httpOptions, ctx.logger, continueOnBadResponse);

      // When an idempotencyKey is provided and the scaffolder supports
      // checkpoints (experimental task recovery), wrap the request so it is
      // executed at most once per task: on recovery the stored response is
      // returned instead of re-sending the request. Otherwise behave exactly
      // as before and send the request on every run.
      const { code, headers, body } =
        input.idempotencyKey && ctx.checkpoint
          ? await ctx.checkpoint({
              key: input.idempotencyKey,
              fn: sendRequest,
            })
          : await sendRequest();

      ctx.output('code', code);
      ctx.output('headers', headers);
      ctx.output('body', body);
    },
  });
}

function assertMethodAllowed(
  settings: HttpActionSettings,
  method: string,
): void {
  if (
    settings.allowedMethods.length > 0 &&
    !settings.allowedMethods.includes(method)
  ) {
    throw new InputError(
      `HTTP method '${method}' is not permitted by 'scaffolder.http.allowedMethods'.`,
    );
  }
}

function assertPluginAllowed(
  settings: HttpActionSettings,
  pluginId: string,
): void {
  if (
    settings.allowedPlugins.length > 0 &&
    !settings.allowedPlugins.includes(pluginId)
  ) {
    throw new InputError(
      `Plugin '${pluginId}' is not permitted by 'scaffolder.http.allowedPlugins'.`,
    );
  }
}

function assertPathAllowed(
  settings: HttpActionSettings,
  remainder: string,
): void {
  if (
    settings.allowedPaths.length > 0 &&
    !settings.allowedPaths.some(prefix =>
      remainderMatchesPrefix(remainder, prefix),
    )
  ) {
    throw new InputError(
      `Path '${remainder}' is not permitted by 'scaffolder.http.allowedPaths'.`,
    );
  }
}

function assertHostAllowed(
  settings: HttpActionSettings,
  resolvedUrl: string,
): void {
  if (settings.allowedHosts.length === 0) {
    return;
  }
  let host: string;
  try {
    host = new URL(resolvedUrl).host;
  } catch {
    throw new InputError(
      `Resolved URL '${resolvedUrl}' cannot be checked against 'scaffolder.http.allowedHosts'.`,
    );
  }
  const target = comparableHost(host);
  if (!settings.allowedHosts.some(entry => comparableHost(entry) === target)) {
    throw new InputError(
      `Target host '${host}' is not permitted by 'scaffolder.http.allowedHosts'.`,
    );
  }
}

function remainderUnderPlugin(
  resolvedUrl: string,
  baseUrl: string,
  pluginId: string,
  requestedPath: string,
): string {
  let resolved: URL;
  let base: URL;
  try {
    resolved = new URL(resolvedUrl);
    base = new URL(baseUrl);
  } catch {
    throw new InputError(
      `Path '${requestedPath}' cannot be checked against 'scaffolder.http.allowedPlugins'.`,
    );
  }
  const basePath = base.pathname.replace(/\/+$/, '') || '/';
  const path = resolved.pathname.replace(/\/+$/, '') || '/';
  const inside =
    resolved.origin === base.origin &&
    (path === basePath || path.startsWith(`${basePath}/`));
  if (!inside) {
    throw new InputError(
      `Path '${requestedPath}' resolves outside plugin '${pluginId}' and is not permitted.`,
    );
  }
  if (path === basePath) {
    return '';
  }
  return path.slice(basePath.length).replace(/^\/+/, '');
}

async function resolveRequestToken(options: {
  settings: HttpActionSettings;
  useBackstageToken: boolean | undefined;
  backstageToken: string | undefined;
  auth: AuthService | undefined;
  pluginId: string;
  getInitiatorCredentials: () => Promise<
    Parameters<AuthService['getPluginRequestToken']>[0]['onBehalfOf']
  >;
}): Promise<string | undefined> {
  const {
    settings,
    useBackstageToken,
    backstageToken,
    auth,
    pluginId,
    getInitiatorCredentials,
  } = options;

  if (!settings.allowUserToken && useBackstageToken) {
    throw new InputError(
      `useBackstageToken is not permitted by 'scaffolder.http.allowUserToken'.`,
    );
  }

  if (settings.allowUserToken && useBackstageToken && backstageToken) {
    return backstageToken;
  }

  if (!settings.allowUserToken) {
    if (!auth) {
      throw new InputError(
        `Authentication is required when 'scaffolder.http.allowUserToken' is false.`,
      );
    }
    const pluginToken = await auth.getPluginRequestToken({
      onBehalfOf: await getInitiatorCredentials(),
      targetPluginId: pluginId,
    });
    if (!pluginToken?.token) {
      throw new InputError(
        `A plugin request token is required when 'scaffolder.http.allowUserToken' is false.`,
      );
    }
    return pluginToken.token;
  }

  const minted = await auth?.getPluginRequestToken({
    onBehalfOf: await getInitiatorCredentials(),
    targetPluginId: pluginId,
  });
  return minted?.token ?? backstageToken;
}
