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
  definedOnly,
  instanceOutputField,
  ProxmoxActionDeps,
  requireAtLeastOneField,
  taskFields,
  taskOutputFields,
  vmFields,
} from './helpers';
import {
  deleteInstance,
  deleteOptionFields,
  deleteOutputFields,
  instancePath,
  powerOutputFields,
  readInstance,
  resolveVmid,
  setPowerState,
  VM_POWER_STATES,
} from './lifecycle';
import { addPoolMembers } from './poolMembers';

/** Every action that acts on a QEMU virtual machine. */
export function registerVmActions(
  actionsRegistry: ActionsRegistryService,
  deps: ProxmoxActionDeps,
): void {
  registerGetVm(actionsRegistry, deps);
  registerCreateVm(actionsRegistry, deps);
  registerCloneVm(actionsRegistry, deps);
  registerUpdateVmConfig(actionsRegistry, deps);
  registerSetVmPowerState(actionsRegistry, deps);
  registerDeleteVm(actionsRegistry, deps);
}

function registerGetVm(
  actionsRegistry: ActionsRegistryService,
  deps: ProxmoxActionDeps,
) {
  actionsRegistry.register({
    name: 'get-vm',
    title: 'Get Proxmox VM',
    description:
      'Reads the configuration and current status of a Proxmox QEMU virtual machine.',
    attributes: { readOnly: true, idempotent: true, destructive: false },
    schema: {
      input: z => z.object({ ...connectionField(z), ...vmFields(z) }),
      output: z =>
        z.object({
          ...connectionOutputField(z),
          node: z.string(),
          vmid: z.number(),
          name: z.string().optional().describe('Name of the virtual machine'),
          status: z
            .string()
            .describe('Current status, for example "running" or "stopped"'),
          uptime: z.number().optional().describe('Uptime in seconds'),
          config: z
            .record(z.any())
            .describe('The VM configuration as Proxmox reports it'),
        }),
    },
    action: async ({ input }) => {
      const client = await clientFor(deps, input.connection);
      const vm = await readInstance(client, input.node, 'qemu', input.vmid);
      return {
        output: { ...vm, name: vm.config.name as string | undefined },
      };
    },
  });
}

function registerCreateVm(
  actionsRegistry: ActionsRegistryService,
  deps: ProxmoxActionDeps,
) {
  actionsRegistry.register({
    name: 'create-vm',
    title: 'Create Proxmox VM',
    description:
      'Creates a QEMU virtual machine on a Proxmox node. When no VMID is given, the next free one is allocated.',
    attributes: { readOnly: false, idempotent: false, destructive: false },
    schema: {
      input: z =>
        z.object({
          ...connectionField(z),
          node: z
            .string()
            .min(1)
            .describe('Name of the Proxmox node, for example "pve"'),
          name: z.string().min(1).describe('Name of the new VM'),
          vmid: z
            .number()
            .int()
            .min(100)
            .optional()
            .describe(
              'VMID to use. Left out, the next free VMID is allocated.',
            ),
          cores: z
            .number()
            .int()
            .min(1)
            .optional()
            .describe('CPU cores per socket'),
          sockets: z.number().int().min(1).optional().describe('CPU sockets'),
          memory: z.number().int().min(16).optional().describe('Memory in MiB'),
          ostype: z
            .string()
            .optional()
            .describe(
              'Proxmox OS type, for example "l26" for Linux 6.x/5.x/4.x/3.x/2.6',
            ),
          net0: z
            .string()
            .optional()
            .describe(
              'First network device, for example "virtio,bridge=vmbr0"',
            ),
          disk: z
            .string()
            .optional()
            .describe(
              'First SCSI disk, for example "local:8" for an 8 GiB volume',
            ),
          tags: z
            .string()
            .optional()
            .describe('Semicolon separated tags, for example "web;dev"'),
          pool: z
            .string()
            .optional()
            .describe('Resource pool to add the VM to'),
          description: z
            .string()
            .optional()
            .describe('Description shown in Proxmox'),
          ...taskFields(z),
        }),
      output: z =>
        z.object({
          ...connectionOutputField(z),
          ...instanceOutputField(z),
          node: z.string(),
          vmid: z.number().describe('VMID of the created VM'),
          name: z.string(),
          ...taskOutputFields(z),
        }),
    },
    action: async ({ input, logger }) => {
      const client = await clientFor(deps, input.connection);
      const vmid = await resolveVmid(client, input.vmid);

      logger.info(
        `Creating Proxmox VM ${vmid} ("${input.name}") on node ${input.node}`,
      );

      const taskId = await client.post<string>(
        `/nodes/${encodeURIComponent(input.node)}/qemu`,
        definedOnly({
          vmid,
          name: input.name,
          cores: input.cores,
          sockets: input.sockets,
          memory: input.memory,
          ostype: input.ostype,
          net0: input.net0,
          scsi0: input.disk,
          tags: input.tags,
          pool: input.pool,
          description: input.description,
        }),
      );

      const task = await resolveProxmoxTask({
        client,
        node: input.node,
        taskId,
        waitForCompletion: input.waitForCompletion,
        timeoutSeconds: input.timeoutSeconds,
        operation: `creating VM ${vmid}`,
        sleep: deps.sleep,
      });

      return {
        output: {
          connectionTitle: client.connectionTitle,
          instance: client.instance,
          node: input.node,
          vmid,
          name: input.name,
          ...task,
        },
      };
    },
  });
}

function registerCloneVm(
  actionsRegistry: ActionsRegistryService,
  deps: ProxmoxActionDeps,
) {
  actionsRegistry.register({
    name: 'clone-vm',
    title: 'Clone Proxmox VM',
    description:
      'Clones a QEMU virtual machine or template to a new virtual machine. When no VMID is given for the clone, the next free one is allocated.',
    attributes: { readOnly: false, idempotent: false, destructive: false },
    schema: {
      input: z =>
        z.object({
          ...connectionField(z),
          node: z
            .string()
            .min(1)
            .describe('Name of the node the VM or template to clone is on'),
          vmid: z
            .number()
            .int()
            .min(100)
            .describe('VMID of the VM or template to clone'),
          name: z.string().min(1).describe('Name of the new VM'),
          newVmid: z
            .number()
            .int()
            .min(100)
            .optional()
            .describe(
              'VMID of the new VM. Left out, the next free VMID is allocated.',
            ),
          full: z
            .boolean()
            .optional()
            .describe(
              'Whether to copy all disks instead of linking to those of a template. Left out, Proxmox decides: a linked clone of a template, a full clone of anything else.',
            ),
          targetNode: z
            .string()
            .optional()
            .describe(
              'Node to create the new VM on, when not that of the source. Needs shared storage.',
            ),
          storage: z
            .string()
            .optional()
            .describe('Storage for the disks of a full clone'),
          pool: z
            .string()
            .optional()
            .describe('Resource pool to add the new VM to'),
          description: z
            .string()
            .optional()
            .describe('Description shown in Proxmox'),
          ...taskFields(z),
        }),
      output: z =>
        z.object({
          ...connectionOutputField(z),
          ...instanceOutputField(z),
          node: z.string().describe('Node the new VM is on'),
          vmid: z.number().describe('VMID of the new VM'),
          name: z.string(),
          sourceVmid: z.number().describe('VMID the new VM was cloned from'),
          ...taskOutputFields(z),
        }),
    },
    action: async ({ input, logger }) => {
      const client = await clientFor(deps, input.connection);
      const vmid = await resolveVmid(client, input.newVmid);
      const node = input.targetNode || input.node;

      logger.info(
        `Cloning Proxmox VM ${input.vmid} on node ${input.node} to ${vmid} ("${input.name}") on node ${node}`,
      );

      const taskId = await client.post<string>(
        `${instancePath(input.node, 'qemu', input.vmid)}/clone`,
        definedOnly({
          newid: vmid,
          name: input.name,
          full: input.full,
          target: input.targetNode || undefined,
          storage: input.storage,
          pool: input.pool,
          description: input.description,
        }),
      );

      // Proxmox runs the clone as a task of the node the source is on.
      const task = await resolveProxmoxTask({
        client,
        node: input.node,
        taskId,
        waitForCompletion: input.waitForCompletion,
        timeoutSeconds: input.timeoutSeconds,
        operation: `cloning VM ${input.vmid} to ${vmid}`,
        sleep: deps.sleep,
      });

      return {
        output: {
          connectionTitle: client.connectionTitle,
          instance: client.instance,
          node,
          vmid,
          name: input.name,
          sourceVmid: input.vmid,
          ...task,
        },
      };
    },
  });
}

const PUBLIC_KEY =
  /^(ssh-(rsa|dss|ed25519)|ecdsa-sha2-nistp(256|384|521)|sk-(ssh-ed25519|ecdsa-sha2-nistp256)@openssh\.com) [A-Za-z0-9+/]+={0,3}( .*)?$/;

/**
 * Public SSH keys the way Proxmox wants them for cloud-init: one per line,
 * percent-encoded. Anything that is not a public key is refused, which also
 * keeps a private key that was pasted by mistake out of Proxmox.
 */
export function encodeSshKeys(keys: string | undefined): string | undefined {
  const lines = (keys ?? '')
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean);
  if (lines.length === 0) {
    return undefined;
  }
  const invalid = lines.findIndex(line => !PUBLIC_KEY.test(line));
  if (invalid !== -1) {
    throw new InputError(
      `Line ${
        invalid + 1
      } of "sshKeys" is not a public SSH key in OpenSSH format, such as "ssh-ed25519 AAAA… user@host"`,
    );
  }
  return encodeURIComponent(`${lines.join('\n')}\n`);
}

function registerUpdateVmConfig(
  actionsRegistry: ActionsRegistryService,
  deps: ProxmoxActionDeps,
) {
  actionsRegistry.register({
    name: 'update-vm-config',
    title: 'Update Proxmox VM Configuration',
    description:
      'Changes the configuration of an existing Proxmox VM. Only the fields that are given are applied; everything else is left untouched.',
    attributes: { readOnly: false, idempotent: true, destructive: false },
    schema: {
      input: z =>
        z.object({
          ...connectionField(z),
          node: z.string().min(1).describe('Name of the Proxmox node'),
          vmid: z.number().int().min(100).describe('VMID of the VM to update'),
          name: z.string().optional().describe('New name for the VM'),
          cores: z
            .number()
            .int()
            .min(1)
            .optional()
            .describe('CPU cores per socket'),
          sockets: z.number().int().min(1).optional().describe('CPU sockets'),
          memory: z.number().int().min(16).optional().describe('Memory in MiB'),
          tags: z.string().optional().describe('Semicolon separated tags'),
          description: z
            .string()
            .optional()
            .describe('Description shown in Proxmox'),
          pool: z
            .string()
            .optional()
            .describe('Resource pool the VM should belong to'),
          ciuser: z
            .string()
            .optional()
            .describe(
              'Cloud-init: the user to set up in the VM instead of the default user of the image',
            ),
          sshKeys: z
            .string()
            .optional()
            .describe(
              'Cloud-init: public SSH keys for that user, one per line (OpenSSH format)',
            ),
          ipconfig0: z
            .string()
            .optional()
            .describe(
              'Cloud-init: network configuration of the first interface, for example "ip=dhcp" or "ip=10.0.0.5/24,gw=10.0.0.1"',
            ),
          nameserver: z
            .string()
            .optional()
            .describe('Cloud-init: DNS server of the VM'),
          searchdomain: z
            .string()
            .optional()
            .describe('Cloud-init: DNS search domain of the VM'),
          agent: z
            .boolean()
            .optional()
            .describe(
              'Whether the QEMU guest agent option is enabled, which lets Proxmox ask the VM for its addresses',
            ),
          ...taskFields(z),
        }),
      output: z =>
        z.object({
          ...connectionOutputField(z),
          node: z.string(),
          vmid: z.number(),
          config: z
            .record(z.any())
            .describe('The VM configuration after the update'),
          ...instanceOutputField(z),
          ...taskOutputFields(z),
        }),
    },
    action: async ({ input, logger }) => {
      const changes = definedOnly({
        name: input.name,
        cores: input.cores,
        sockets: input.sockets,
        memory: input.memory,
        tags: input.tags,
        description: input.description,
        // An empty string is what a template passes for a field left empty.
        ciuser: input.ciuser || undefined,
        sshkeys: encodeSshKeys(input.sshKeys),
        ipconfig0: input.ipconfig0 || undefined,
        nameserver: input.nameserver || undefined,
        searchdomain: input.searchdomain || undefined,
        agent: input.agent,
      });
      requireAtLeastOneField(
        { ...changes, pool: input.pool },
        'proxmox:update-vm-config',
      );

      const client = await clientFor(deps, input.connection);
      const base = instancePath(input.node, 'qemu', input.vmid);

      let task = { taskId: '' } as Awaited<
        ReturnType<typeof resolveProxmoxTask>
      >;
      if (Object.keys(changes).length > 0) {
        logger.info(
          `Updating configuration of Proxmox VM ${input.vmid} on node ${input.node}`,
        );
        const taskId = await client.post<string>(`${base}/config`, changes);
        task = await resolveProxmoxTask({
          client,
          node: input.node,
          taskId,
          waitForCompletion: input.waitForCompletion,
          timeoutSeconds: input.timeoutSeconds,
          operation: `updating VM ${input.vmid}`,
          sleep: deps.sleep,
        });
      }

      if (input.pool) {
        // Pool membership is not part of the VM config endpoint.
        await addPoolMembers(client as ProxmoxClient, input.pool, [input.vmid]);
      }

      const config = await client.get<Record<string, unknown>>(
        `${base}/config`,
      );

      return {
        output: {
          connectionTitle: client.connectionTitle,
          instance: client.instance,
          node: input.node,
          vmid: input.vmid,
          config: config ?? {},
          ...task,
        },
      };
    },
  });
}

function registerSetVmPowerState(
  actionsRegistry: ActionsRegistryService,
  deps: ProxmoxActionDeps,
) {
  actionsRegistry.register({
    name: 'set-vm-power-state',
    title: 'Set Proxmox VM Power State',
    description:
      'Starts, stops, shuts down, reboots, suspends or resumes a Proxmox QEMU virtual machine.',
    // Interrupting a running workload is destructive even though nothing is removed.
    attributes: { readOnly: false, idempotent: false, destructive: true },
    schema: {
      input: z =>
        z.object({
          ...connectionField(z),
          ...vmFields(z),
          state: z
            .enum(VM_POWER_STATES)
            .describe('The power state to bring the VM to'),
          ...taskFields(z),
        }),
      output: z => z.object(powerOutputFields(z, 'VM')),
    },
    action: async ({ input, logger }) => ({
      output: await setPowerState(
        await clientFor(deps, input.connection),
        deps,
        'qemu',
        'VM',
        input,
        logger,
      ),
    }),
  });
}

function registerDeleteVm(
  actionsRegistry: ActionsRegistryService,
  deps: ProxmoxActionDeps,
) {
  actionsRegistry.register({
    name: 'delete-vm',
    title: 'Delete Proxmox VM',
    description:
      'Removes a Proxmox QEMU virtual machine. A running VM is only removed when stopIfRunning is set.',
    attributes: { readOnly: false, idempotent: false, destructive: true },
    schema: {
      input: z =>
        z.object({
          ...connectionField(z),
          ...vmFields(z),
          ...deleteOptionFields(z, 'VM'),
          ...taskFields(z),
        }),
      output: z => z.object(deleteOutputFields(z)),
    },
    action: async ({ input, logger }) => ({
      output: await deleteInstance(
        await clientFor(deps, input.connection),
        deps,
        'qemu',
        'VM',
        input,
        logger,
      ),
    }),
  });
}
