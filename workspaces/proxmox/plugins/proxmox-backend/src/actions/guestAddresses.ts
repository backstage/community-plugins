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

import { ActionsRegistryService } from '@backstage/backend-plugin-api/alpha';
import { InputError } from '@backstage/errors';
import { toInterfaces } from '../service/ProxmoxGuestInfoService';
import {
  clientFor,
  connectionField,
  connectionOutputField,
  ProxmoxActionDeps,
} from './helpers';
import { instancePath } from './lifecycle';
import { DRY_RUN_PLACEHOLDERS } from './waitForTasks';

const POLL_INTERVAL_MS = 5_000;

const withoutPrefix = (address: string) => address.split('/')[0];
const isLinkLocal = (address: string) =>
  address.startsWith('169.254.') || /^fe[89ab][0-9a-f]:/i.test(address);

/** Errors that waiting does not cure. */
const isFinal = (error: unknown) =>
  ['NotAllowedError', 'NotFoundError', 'AuthenticationError'].includes(
    (error as Error | undefined)?.name ?? '',
  );

/**
 * The addresses somebody could reach the guest at, IPv4 first: without
 * loopback, which {@link toInterfaces} drops, and without link-local ones.
 */
export function usableAddresses(interfaces: unknown): string[] {
  const addresses = toInterfaces(
    interfaces as Parameters<typeof toInterfaces>[0],
  )
    .flatMap(item => item.addresses)
    .map(withoutPrefix)
    .filter(address => address && !isLinkLocal(address));
  const unique = [...new Set(addresses)];
  return [
    ...unique.filter(address => !address.includes(':')),
    ...unique.filter(address => address.includes(':')),
  ];
}

export function registerWaitForGuestAddresses(
  actionsRegistry: ActionsRegistryService,
  deps: ProxmoxActionDeps,
) {
  actionsRegistry.register({
    name: 'wait-for-guest-addresses',
    title: 'Wait for the Addresses of a Proxmox Guest',
    description: [
      'Waits until a Proxmox virtual machine or container reports an IP address, and returns its addresses.',
      'A virtual machine is asked through the QEMU guest agent, which has to be installed in it and enabled in its options.',
      'Use it after starting a guest, to hand out where it can be reached.',
    ].join(' '),
    attributes: { readOnly: true, idempotent: true, destructive: false },
    schema: {
      input: z =>
        z.object({
          ...connectionField(z),
          node: z
            .string()
            .min(1)
            .describe('Name of the Proxmox node, for example "pve"'),
          // No minimum here: a dry run hands over 0 for a guest that a
          // skipped step would have created.
          vmid: z.number().int().describe('Numeric id of the guest'),
          type: z
            .enum(['vm', 'container'])
            .optional()
            .default('vm')
            .describe('Whether the guest is a virtual machine or a container'),
          timeoutSeconds: z
            .number()
            .int()
            .min(1)
            .max(3600)
            .optional()
            .default(300)
            .describe('How long to wait for an address'),
        }),
      output: z =>
        z.object({
          ...connectionOutputField(z),
          node: z.string(),
          vmid: z.number(),
          ipAddress: z
            .string()
            .describe(
              'The address to reach the guest at: its first IPv4 address, or its first IPv6 address when it has none',
            ),
          ipAddresses: z
            .array(z.string())
            .describe(
              'Every address the guest reports, without loopback and link-local addresses',
            ),
        }),
    },
    action: async ({ input, logger }) => {
      if (DRY_RUN_PLACEHOLDERS.includes(input.node)) {
        // A dry run of a template whose creating step was skipped: there is
        // no guest to ask, and the run must not fail for it.
        return {
          output: {
            connectionTitle: input.node,
            node: input.node,
            vmid: input.vmid,
            ipAddress: input.node,
            ipAddresses: [],
          },
        };
      }
      if (input.vmid < 100) {
        throw new InputError(
          `"vmid" must be the id of a Proxmox guest, 100 or above; got ${input.vmid}`,
        );
      }
      const client = await clientFor(deps, input.connection);
      const isVm = input.type !== 'container';
      const label = `${isVm ? 'VM' : 'container'} ${input.vmid}`;
      const base = instancePath(input.node, isVm ? 'qemu' : 'lxc', input.vmid);
      const sleep =
        deps.sleep ??
        ((ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms)));

      const read = async (): Promise<unknown> =>
        isVm
          ? (
              await client.get<{ result?: unknown }>(
                `${base}/agent/network-get-interfaces`,
              )
            )?.result
          : client.get<unknown>(`${base}/interfaces`);

      logger.info(
        `Waiting for Proxmox ${label} on node ${input.node} to report an address`,
      );
      const attempts = Math.max(
        1,
        Math.ceil((input.timeoutSeconds * 1000) / POLL_INTERVAL_MS),
      );
      let lastError: Error | undefined;
      for (let attempt = 0; attempt < attempts; attempt++) {
        if (attempt > 0) {
          await sleep(POLL_INTERVAL_MS);
        }
        try {
          const ipAddresses = usableAddresses(await read());
          lastError = undefined;
          if (ipAddresses.length > 0) {
            return {
              output: {
                connectionTitle: client.connectionTitle,
                node: input.node,
                vmid: input.vmid,
                ipAddress: ipAddresses[0],
                ipAddresses,
              },
            };
          }
        } catch (error) {
          if (isFinal(error)) {
            throw error;
          }
          // A machine that is still booting answers with all kinds of
          // agent errors; they pass.
          lastError = error as Error;
        }
      }

      throw new Error(
        [
          `Proxmox ${label} on node ${input.node} did not report an IP address within ${input.timeoutSeconds} seconds.`,
          isVm
            ? 'A virtual machine reports its addresses through the QEMU guest agent: it has to be installed in the machine and enabled in its options, and the machine has to be running.'
            : 'The container has to be running and to have a network interface with an address.',
          lastError ? `Last answer of Proxmox: ${lastError.message}` : '',
        ]
          .filter(Boolean)
          .join(' '),
      );
    },
  });
}
