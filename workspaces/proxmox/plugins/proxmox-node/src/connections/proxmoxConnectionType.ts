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
import { z } from 'zod/v3';

/**
 * The definition of the `proxmox` connection type.
 *
 * The shape deliberately mirrors an upstream `ConnectionType` from
 * `@backstage/connections`: a `type`, a `title`, a cardinality, a lookup
 * strategy, a strict connection config schema and a list of auth methods that
 * each carry their own schema. `@backstage/connections` does not export
 * `createConnectionType` and its type registry is closed, so the definition
 * lives here and is applied by this plugin's own resolver. When custom
 * connection types become registerable upstream, this definition can be handed
 * to the framework unchanged and the resolver dropped — the configuration
 * written by adopters stays the same either way.
 */

const connectionConfigSchema = z
  .object({
    baseUrl: z
      .string()
      .refine(
        value => {
          try {
            const url = new URL(value);
            return url.protocol === 'https:' || url.protocol === 'http:';
          } catch {
            return false;
          }
        },
        {
          message:
            'must be an absolute http(s) URL, for example https://proxmox.example.com:8006',
        },
      )
      .describe('Base URL of the Proxmox VE instance, including the port'),
    skipTlsVerify: z
      .boolean()
      .optional()
      .describe(
        'Disables TLS certificate verification for this instance. Intended for development instances with self-signed certificates only.',
      ),
    caFile: z
      .string()
      .optional()
      .describe(
        'Path to a PEM file with the certificate authority that issued the instance certificate',
      ),
  })
  .strict();

const tokenAuthSchema = z
  .object({
    tokenId: z
      .string()
      .regex(
        /^[^@!\s]+@[^@!\s]+![^@!\s]+$/,
        'must have the form user@realm!tokenName, for example root@pam!full-access',
      )
      .describe('Proxmox API token id'),
    secret: z.string().min(1).describe('Proxmox API token secret'),
  })
  .strict();

const passwordAuthSchema = z
  .object({
    username: z
      .string()
      .regex(
        /^[^@!\s]+@[^@!\s]+$/,
        'must have the form user@realm, for example alice@pve',
      )
      .describe('Proxmox user, including the realm'),
    password: z.string().min(1).describe('Password for the Proxmox user'),
  })
  .strict();

/**
 * One of the auth methods the `proxmox` connection type supports.
 *
 * @public
 */
export type ProxmoxAuthMethod = 'token' | 'password';

/** The `proxmox` connection type definition. */
export const proxmoxConnectionType = {
  type: 'proxmox',
  title: 'Proxmox VE',
  cardinality: 'multiton',
  lookupStrategy: 'host',
  configSchema: connectionConfigSchema,
  authMethods: [
    {
      method: 'token' as const,
      title: 'API Token',
      configSchema: tokenAuthSchema,
    },
    {
      method: 'password' as const,
      title: 'Username and Password',
      configSchema: passwordAuthSchema,
    },
  ],
} as const;

/**
 * The connection-level fields of a `proxmox` connection.
 *
 * @public
 */
export type ProxmoxConnectionConfig = {
  /** Base URL of the Proxmox VE instance, including the port. */
  baseUrl: string;
  /** Disables TLS certificate verification for this instance. */
  skipTlsVerify?: boolean;
  /** Path to a PEM file with the CA that issued the instance certificate. */
  caFile?: string;
};

/**
 * A resolved auth entry, with the title the connection type guarantees.
 *
 * @public
 */
export type ProxmoxAuthValue =
  | { method: 'token'; title: string; tokenId: string; secret: string }
  | { method: 'password'; title: string; username: string; password: string };

/**
 * Restricts a connection or auth entry to a set of plugins.
 *
 * @public
 */
export type ProxmoxConnectionMatch = { plugins: string[] };

/**
 * A fully resolved and validated Proxmox connection.
 *
 * @public
 */
export type ProxmoxConnection<
  TAuthMethod extends ProxmoxAuthMethod = ProxmoxAuthMethod,
> = ProxmoxConnectionConfig & {
  type: 'proxmox';
  title: string;
  match?: ProxmoxConnectionMatch;
  auth: Extract<ProxmoxAuthValue, { method: TAuthMethod }>[];
};

/** Returns the auth method definition for a method name, if it is supported. */
export function getProxmoxAuthMethod(method: string) {
  return proxmoxConnectionType.authMethods.find(m => m.method === method);
}
