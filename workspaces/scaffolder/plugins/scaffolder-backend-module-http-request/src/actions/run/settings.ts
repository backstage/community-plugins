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

import { Config } from '@backstage/config';
import { InputError } from '@backstage/errors';

/**
 * Operator locks for `http:backstage:request`.
 * Empty lists mean the check is off.
 */
export type HttpActionSettings = {
  allowUserToken: boolean;
  allowedMethods: string[];
  allowedHosts: string[];
  allowedPlugins: string[];
  allowedPaths: string[];
};

const emptySettings = (): HttpActionSettings => ({
  allowUserToken: true,
  allowedMethods: [],
  allowedHosts: [],
  allowedPlugins: [],
  allowedPaths: [],
});

const configuredList = (config: Config, key: string): string[] =>
  (config.getOptionalStringArray(key) ?? [])
    .map(value => value.trim())
    .filter(value => value.length > 0);

/**
 * Reads `scaffolder.http` once. A missing config argument, or a missing
 * block, keeps today's behavior.
 */
export function readHttpActionSettings(config?: Config): HttpActionSettings {
  const http = config?.getOptionalConfig('scaffolder.http');
  if (!http) {
    return emptySettings();
  }
  const allowedPaths = configuredList(http, 'allowedPaths').map(prefix =>
    prefix.replace(/^\/+/, ''),
  );
  if (allowedPaths.some(prefix => prefix.length === 0)) {
    throw new InputError(
      "A scaffolder.http.allowedPaths entry must not be empty or only '/'.",
    );
  }
  return {
    allowUserToken: http.getOptionalBoolean('allowUserToken') ?? true,
    allowedMethods: configuredList(http, 'allowedMethods'),
    allowedHosts: configuredList(http, 'allowedHosts'),
    allowedPlugins: configuredList(http, 'allowedPlugins'),
    allowedPaths,
  };
}

/**
 * Host form used for `allowedHosts`. Case and a trailing dot on the hostname
 * are ignored, and a non-default port is kept.
 */
export function comparableHost(host: string): string {
  const value = host.trim().toLowerCase();
  if (value.startsWith('[')) {
    const end = value.indexOf(']');
    if (end === -1) {
      return value;
    }
    const name = value.slice(1, end).replace(/\.+$/, '');
    return `[${name}]${value.slice(end + 1)}`;
  }
  const portAt = value.lastIndexOf(':');
  if (portAt > -1 && /^\d+$/.test(value.slice(portAt + 1))) {
    const name = value.slice(0, portAt).replace(/\.+$/, '');
    return `${name}${value.slice(portAt)}`;
  }
  return value.replace(/\.+$/, '');
}

/** `snyk` matches `snyk` and `snyk/org/acme`, and does not match `snyk-evil`. */
export function remainderMatchesPrefix(
  remainder: string,
  prefix: string,
): boolean {
  return remainder === prefix || remainder.startsWith(`${prefix}/`);
}
