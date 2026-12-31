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
import { ProxmoxClient } from '@backstage-community/plugin-proxmox-node';
import { resolveProxmoxTask } from '../client/tasks';
import {
  clientFor,
  connectionField,
  connectionOutputField,
  containerFields,
  definedOnly,
  ProxmoxActionDeps,
  taskFields,
  taskOutputFields,
  vmFields,
  Zod,
} from './helpers';
import { instancePath, ProxmoxKind } from './lifecycle';

type Resource = {
  type?: string;
  node?: string;
  vmid?: number;
  name?: string;
  status?: string;
  template?: number | boolean;
  mem?: number;
  maxmem?: number;
};

const ATTRIBUTES = { readOnly: false, idempotent: false, destructive: true };

function targetField(z: Zod) {
  return {
    target: z.string().min(1).describe('Name of the node to migrate to'),
  };
}

function requireOtherNode(node: string, target: string, action: string) {
  if (node === target) {
    throw new InputError(
      `${action}: the target "${target}" is the node the guest is on`,
    );
  }
}

/** Asks Proxmox to migrate one guest, and waits for the task if asked to. */
async function migrate(options: {
  client: ProxmoxClient;
  deps: ProxmoxActionDeps;
  kind: ProxmoxKind;
  node: string;
  vmid: number;
  target: string;
  /** Whether to move it while it runs; decided by its status when left out. */
  live?: boolean;
  withLocalDisks?: boolean;
  waitForCompletion: boolean;
  timeoutSeconds: number;
}) {
  const { client, kind, node, vmid, target } = options;
  const base = instancePath(node, kind, vmid);
  const live =
    options.live ??
    (await client.get<{ status?: string }>(`${base}/status/current`))
      ?.status === 'running';

  const taskId = await client.post<string>(
    `${base}/migrate`,
    definedOnly(
      kind === 'qemu'
        ? {
            target,
            online: live,
            'with-local-disks': options.withLocalDisks || undefined,
          }
        : // A running container can only be moved by restarting it.
          { target, restart: live },
    ),
  );
  return resolveProxmoxTask({
    client,
    node,
    taskId,
    waitForCompletion: options.waitForCompletion,
    timeoutSeconds: options.timeoutSeconds,
    operation: `migrating ${
      kind === 'qemu' ? 'VM' : 'container'
    } ${vmid} to ${target}`,
    sleep: options.deps.sleep,
  });
}

function registerMigrateVm(
  actionsRegistry: ActionsRegistryService,
  deps: ProxmoxActionDeps,
) {
  actionsRegistry.register({
    name: 'migrate-vm',
    title: 'Migrate Proxmox VM',
    description:
      'Migrates a Proxmox QEMU virtual machine to another node of the cluster. A running VM is migrated online unless told otherwise.',
    attributes: ATTRIBUTES,
    schema: {
      input: z =>
        z.object({
          ...connectionField(z),
          ...vmFields(z),
          ...targetField(z),
          online: z
            .boolean()
            .optional()
            .describe(
              'Migrate while the VM runs. Left out, a running VM is migrated online and a stopped one offline.',
            ),
          withLocalDisks: z
            .boolean()
            .optional()
            .describe('Also move disks that are on storage local to the node'),
          ...taskFields(z),
        }),
      output: z =>
        z.object({
          ...connectionOutputField(z),
          node: z.string().describe('The node the VM was on'),
          vmid: z.number(),
          target: z.string().describe('The node the VM is migrated to'),
          ...taskOutputFields(z),
        }),
    },
    action: async ({ input, logger }) => {
      requireOtherNode(input.node, input.target, 'proxmox:migrate-vm');
      const client = (await clientFor(deps, input.connection)) as ProxmoxClient;
      logger.info(
        `Migrating Proxmox VM ${input.vmid} from node ${input.node} to ${input.target}`,
      );
      const task = await migrate({
        client,
        deps,
        kind: 'qemu',
        node: input.node,
        vmid: input.vmid,
        target: input.target,
        live: input.online,
        withLocalDisks: input.withLocalDisks,
        waitForCompletion: input.waitForCompletion,
        timeoutSeconds: input.timeoutSeconds,
      });
      return {
        output: {
          connectionTitle: client.connectionTitle,
          node: input.node,
          vmid: input.vmid,
          target: input.target,
          ...task,
        },
      };
    },
  });
}

function registerMigrateContainer(
  actionsRegistry: ActionsRegistryService,
  deps: ProxmoxActionDeps,
) {
  actionsRegistry.register({
    name: 'migrate-container',
    title: 'Migrate Proxmox Container',
    description:
      'Migrates a Proxmox LXC container to another node of the cluster. A running container is stopped, moved and started again.',
    attributes: ATTRIBUTES,
    schema: {
      input: z =>
        z.object({
          ...connectionField(z),
          ...containerFields(z),
          ...targetField(z),
          restart: z
            .boolean()
            .optional()
            .describe(
              'Stop the container, move it and start it again. Left out, a running container is restarted and a stopped one just moved.',
            ),
          ...taskFields(z),
        }),
      output: z =>
        z.object({
          ...connectionOutputField(z),
          node: z.string().describe('The node the container was on'),
          vmid: z.number(),
          target: z.string().describe('The node the container is migrated to'),
          ...taskOutputFields(z),
        }),
    },
    action: async ({ input, logger }) => {
      requireOtherNode(input.node, input.target, 'proxmox:migrate-container');
      const client = (await clientFor(deps, input.connection)) as ProxmoxClient;
      logger.info(
        `Migrating Proxmox container ${input.vmid} from node ${input.node} to ${input.target}`,
      );
      const task = await migrate({
        client,
        deps,
        kind: 'lxc',
        node: input.node,
        vmid: input.vmid,
        target: input.target,
        live: input.restart,
        waitForCompletion: input.waitForCompletion,
        timeoutSeconds: input.timeoutSeconds,
      });
      return {
        output: {
          connectionTitle: client.connectionTitle,
          node: input.node,
          vmid: input.vmid,
          target: input.target,
          ...task,
        },
      };
    },
  });
}

/**
 * Where each guest goes: to the node with the most free memory, counting
 * what was already sent there. The biggest guests are placed first.
 */
export function planDrain(
  guests: Array<{ vmid: number; memory: number }>,
  targets: Array<{ node: string; free: number }>,
): Map<number, string> {
  const free = new Map(targets.map(target => [target.node, target.free]));
  const plan = new Map<number, string>();
  for (const guest of [...guests].sort(
    (a, b) => b.memory - a.memory || a.vmid - b.vmid,
  )) {
    const [node] = [...free.entries()].sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
    )[0];
    plan.set(guest.vmid, node);
    free.set(node, free.get(node)! - guest.memory);
  }
  return plan;
}

function registerDrainNode(
  actionsRegistry: ActionsRegistryService,
  deps: ProxmoxActionDeps,
) {
  actionsRegistry.register({
    name: 'drain-node',
    title: 'Drain Proxmox Node',
    description: [
      'Migrates every running virtual machine and container of a Proxmox node to other nodes, one after the other, for example before the node is rebooted.',
      'Without a target, each guest goes to the online node with the most free memory.',
      'Running containers are restarted by the move. Fails when a guest could not be moved, after moving the others.',
    ].join(' '),
    attributes: ATTRIBUTES,
    schema: {
      input: z =>
        z.object({
          ...connectionField(z),
          node: z.string().min(1).describe('Name of the node to empty'),
          target: z
            .string()
            .optional()
            .describe(
              'Node to move every guest to. Left out, the guests are spread over the other online nodes by free memory.',
            ),
          includeStopped: z
            .boolean()
            .optional()
            .default(false)
            .describe('Also move guests that are not running'),
          withLocalDisks: z
            .boolean()
            .optional()
            .describe(
              'Also move disks of virtual machines that are on storage local to the node',
            ),
          timeoutSeconds: z
            .number()
            .int()
            .min(1)
            .max(14400)
            .optional()
            .default(1800)
            .describe('How long to wait for the migration of each guest'),
        }),
      output: z =>
        z.object({
          ...connectionOutputField(z),
          node: z.string(),
          guests: z
            .array(
              z.object({
                type: z.enum(['vm', 'container']),
                vmid: z.number(),
                name: z.string().optional(),
                target: z.string().describe('The node the guest was moved to'),
                taskId: z.string().describe('The Proxmox task of the move'),
              }),
            )
            .describe('The guests that were moved, in the order they were'),
        }),
    },
    action: async ({ input, logger }) => {
      const client = (await clientFor(deps, input.connection)) as ProxmoxClient;
      const resources =
        (await client.get<Resource[]>('/cluster/resources')) ?? [];

      const source = resources.find(
        resource => resource.type === 'node' && resource.node === input.node,
      );
      if (!source) {
        throw new InputError(
          `proxmox:drain-node: there is no node "${input.node}" on "${client.connectionTitle}"`,
        );
      }
      const guests = resources.filter(
        resource =>
          (resource.type === 'qemu' || resource.type === 'lxc') &&
          resource.node === input.node &&
          typeof resource.vmid === 'number' &&
          !resource.template &&
          (input.includeStopped || resource.status === 'running'),
      );
      const output = {
        connectionTitle: client.connectionTitle,
        node: input.node,
        guests: [] as Array<{
          type: 'vm' | 'container';
          vmid: number;
          name?: string;
          target: string;
          taskId: string;
        }>,
      };
      if (guests.length === 0) {
        logger.info(`Proxmox node ${input.node} has no guest to move`);
        return { output };
      }

      const targets = resources
        .filter(
          resource =>
            resource.type === 'node' &&
            resource.node &&
            resource.node !== input.node &&
            resource.status === 'online' &&
            (!input.target || resource.node === input.target),
        )
        .map(resource => ({
          node: resource.node!,
          free: (resource.maxmem ?? 0) - (resource.mem ?? 0),
        }));
      if (targets.length === 0) {
        throw new InputError(
          input.target
            ? `proxmox:drain-node: the target "${input.target}" is not another node that is online`
            : `proxmox:drain-node: no other node of "${client.connectionTitle}" is online to take the guests of "${input.node}"`,
        );
      }
      const plan = planDrain(
        guests.map(guest => ({ vmid: guest.vmid!, memory: guest.maxmem ?? 0 })),
        targets,
      );

      // Whoever listens hears before the first guest moves; the drain does
      // not depend on it.
      try {
        await deps.onDrain?.({
          instance: client.instance,
          connectionTitle: client.connectionTitle,
          node: input.node,
          guests: guests.map(guest => ({
            vmid: guest.vmid!,
            ...(guest.name ? { name: guest.name } : {}),
          })),
        });
      } catch (error) {
        logger.warn(
          `Could not announce that Proxmox node ${input.node} is emptied: ${
            error instanceof Error ? error.message : error
          }`,
        );
      }

      const stayed: string[] = [];
      for (const guest of guests.sort((a, b) => a.vmid! - b.vmid!)) {
        const kind: ProxmoxKind = guest.type === 'lxc' ? 'lxc' : 'qemu';
        const label = `${kind === 'qemu' ? 'VM' : 'container'} ${guest.vmid}`;
        const target = plan.get(guest.vmid!)!;
        logger.info(
          `Migrating Proxmox ${label} from node ${input.node} to ${target}`,
        );
        try {
          const task = await migrate({
            client,
            deps,
            kind,
            node: input.node,
            vmid: guest.vmid!,
            target,
            live: guest.status === 'running',
            withLocalDisks: input.withLocalDisks,
            waitForCompletion: true,
            timeoutSeconds: input.timeoutSeconds,
          });
          output.guests.push({
            type: kind === 'qemu' ? 'vm' : 'container',
            vmid: guest.vmid!,
            ...(guest.name ? { name: guest.name } : {}),
            target,
            taskId: task.taskId,
          });
        } catch (error) {
          const message =
            error instanceof Error ? error.message : String(error);
          logger.error(`Proxmox ${label} was not moved: ${message}`);
          stayed.push(`${label} (${message})`);
        }
      }
      if (stayed.length > 0) {
        throw new Error(
          `Proxmox node ${input.node} is not empty: ${
            output.guests.length
          } of ${guests.length} guests were moved. Still there: ${stayed.join(
            '; ',
          )}`,
        );
      }
      return { output };
    },
  });
}

export function registerMigrationActions(
  actionsRegistry: ActionsRegistryService,
  deps: ProxmoxActionDeps,
) {
  registerMigrateVm(actionsRegistry, deps);
  registerMigrateContainer(actionsRegistry, deps);
  registerDrainNode(actionsRegistry, deps);
}
