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

import {
  BackstageCredentials,
  LoggerService,
  PermissionsService,
} from '@backstage/backend-plugin-api';
import { ActionsRegistryService } from '@backstage/backend-plugin-api/alpha';
import { InputError } from '@backstage/errors';
import { AuthorizeResult } from '@backstage/plugin-permission-common';
import {
  createConditionAuthorizer,
  PermissionRuleset,
} from '@backstage/plugin-permission-node';
import {
  PROXMOX_REPORT_FINDING_KINDS,
  proxmoxCapacityReadPermission,
  proxmoxHealthReadPermission,
  ProxmoxInventory,
  proxmoxInventoryReadPermission,
  proxmoxMaintenanceReadPermission,
  proxmoxReportReadPermission,
  ProxmoxReportFindingKind,
} from '@backstage-community/plugin-proxmox-common';
import { ProxmoxPermissionResource } from '@backstage-community/plugin-proxmox-node';
import { ProxmoxInstanceIdentity } from '../service/entityLinks';
import { decideAccess, ProxmoxPermission } from '../service/access';
import { ProxmoxCapacityService } from '../service/ProxmoxCapacityService';
import { ProxmoxHealthService } from '../service/ProxmoxHealthService';
import { ProxmoxInventoryService } from '../service/ProxmoxInventoryService';
import { ProxmoxMaintenanceService } from '../service/ProxmoxMaintenanceService';
import {
  defaultPermissionRuleset,
  filterInventory,
} from '../service/ProxmoxPermissionResources';
import { ProxmoxReportService } from '../service/ProxmoxReportService';
import { auditedRegistry } from './audits';
import { Zod } from './helpers';
import { ProxmoxAudit } from '../service/audit';

/** What the actions that read the inventory need from the plugin. */
export type ProxmoxInventoryActionDeps = {
  /** Writes the audit events of the actions. Left out, none are written. */
  audit?: ProxmoxAudit;
  logger?: LoggerService;
  permissions: PermissionsService;
  inventory: ProxmoxInventoryService;
  reports: ProxmoxReportService;
  health: ProxmoxHealthService;
  capacity: ProxmoxCapacityService;
  maintenance: ProxmoxMaintenanceService;
  /** The configured instances, by title and host. */
  instances: ProxmoxInstanceIdentity[];
  /** The rules that conditions refer to; those of the plugin by default. */
  permissionRules?: PermissionRuleset<ProxmoxPermissionResource>;
};

const ATTRIBUTES = { readOnly: true, idempotent: true, destructive: false };
/** Says which permissions an action needs, on top of that for the inventory. */
const permissionNote = (extra?: ProxmoxPermission) =>
  extra
    ? `Requires the ${proxmoxInventoryReadPermission.name} and ${extra.name} permissions of whoever invokes it, and answers about what both cover.`
    : `Requires the ${proxmoxInventoryReadPermission.name} permission of whoever invokes it, and answers about what that permission covers.`;

function instanceField(z: Zod) {
  return {
    connection: z
      .string()
      .optional()
      .describe(
        'Title or host of one Proxmox connection to ask. Left out, all configured connections are asked.',
      ),
  };
}

function commonOutput(z: Zod) {
  return {
    connectionTitle: z
      .string()
      .describe('Titles of the Proxmox connections that were asked'),
    limited: z
      .boolean()
      .describe(
        'Whether the permission of the caller covers a part of the inventory only, and the answer is about that part',
      ),
  };
}

/** The instances an action is about: the one that is named, or all. */
function selectInstances(
  instances: ProxmoxInstanceIdentity[],
  connection: string | undefined,
): ProxmoxInstanceIdentity[] {
  const wanted = connection?.trim().toLocaleLowerCase('en-US');
  if (!wanted) {
    return instances;
  }
  const selected = instances.filter(
    instance =>
      instance.title.toLocaleLowerCase('en-US') === wanted ||
      instance.host.toLocaleLowerCase('en-US') === wanted,
  );
  if (selected.length === 0) {
    throw new InputError(
      `There is no Proxmox connection "${connection}". Configured are: ${
        instances.map(i => `"${i.title}" (${i.host})`).join(', ') || 'none'
      }`,
    );
  }
  return selected;
}

export function registerProxmoxInventoryActions(
  registry: ActionsRegistryService,
  deps: ProxmoxInventoryActionDeps,
) {
  // A refusal leaves a trace, and so does listing the guests when reads
  // are recorded.
  const actionsRegistry = auditedRegistry(registry, {
    audit: deps.audit,
    logger: deps.logger,
  });
  const matches = createConditionAuthorizer(
    deps.permissionRules ?? defaultPermissionRuleset,
  );
  /**
   * What the caller may see: the inventory, and whatever else the action
   * asks for on top. Throws when one of the permissions is denied.
   */
  const accessOf = async (
    credentials: BackstageCredentials,
    extra: ProxmoxPermission[] = [],
  ) => {
    const asked = await decideAccess(deps.permissions, credentials, [
      proxmoxInventoryReadPermission,
      ...extra,
    ]);
    const conditional = asked.filter(
      ({ decision }) => decision.result === AuthorizeResult.CONDITIONAL,
    );
    if (conditional.length === 0) {
      return { limited: false, allows: () => true, filter: undefined };
    }
    const allows = (resource: ProxmoxPermissionResource) =>
      conditional.every(({ decision }) => matches(decision, resource));
    return {
      limited: true,
      allows,
      /** Cuts an inventory down to what the decisions cover. */
      filter: (everything: ProxmoxInventory) =>
        filterInventory(everything, allows),
    };
  };
  const titles = (instances: ProxmoxInstanceIdentity[]) =>
    instances.map(instance => instance.title).join(', ');

  actionsRegistry.register({
    name: 'list-guests',
    title: 'List Proxmox Guests',
    description: [
      'Lists the virtual machines and containers of the configured Proxmox instances, with where they run, their status, their size and the catalog entities that refer to them.',
      'The filters narrow the list together.',
      permissionNote(),
    ].join(' '),
    attributes: ATTRIBUTES,
    schema: {
      input: z =>
        z.object({
          ...instanceField(z),
          status: z
            .string()
            .optional()
            .describe('Only guests in this status, for example "running"'),
          guestType: z
            .enum(['vm', 'container'])
            .optional()
            .describe('Only virtual machines, or only containers'),
          node: z.string().optional().describe('Only guests on this node'),
          pool: z
            .string()
            .optional()
            .describe('Only guests in this resource pool'),
          tag: z.string().optional().describe('Only guests with this tag'),
          name: z
            .string()
            .optional()
            .describe('Only guests whose name contains this, or with this id'),
          includeTemplates: z
            .boolean()
            .optional()
            .default(false)
            .describe('Also list templates'),
          limit: z
            .number()
            .int()
            .min(1)
            .max(1000)
            .optional()
            .default(200)
            .describe('How many guests to list at most'),
        }),
      output: z =>
        z.object({
          ...commonOutput(z),
          total: z
            .number()
            .describe('How many guests match, also when fewer are listed'),
          guests: z.array(
            z.object({
              connectionTitle: z.string(),
              instance: z
                .string()
                .describe('Host and port of the Proxmox instance'),
              type: z.enum(['vm', 'container']),
              vmid: z.number(),
              name: z.string().optional(),
              node: z.string(),
              status: z.string(),
              template: z.boolean().optional(),
              tags: z.array(z.string()),
              pool: z.string().optional(),
              cpus: z.number().optional(),
              memory: z.number().optional().describe('Memory in bytes'),
              entityRefs: z
                .array(z.string())
                .describe('The catalog entities that refer to the guest'),
            }),
          ),
          warnings: z
            .array(z.string())
            .describe('The instances that could not be read, and why'),
        }),
    },
    action: async ({ input, credentials }) => {
      const selected = selectInstances(deps.instances, input.connection);
      const access = await accessOf(credentials);
      const everything = await deps.inventory.getInventory(credentials);
      const inventory = access.filter?.(everything) ?? everything;
      const hosts = selected.map(instance => instance.host);
      const name = input.name?.trim().toLocaleLowerCase('en-US');
      const tag = input.tag?.trim().toLocaleLowerCase('en-US');

      const guests = inventory.guests
        .filter(
          guest =>
            hosts.includes(guest.instance) &&
            (input.includeTemplates || !guest.template) &&
            (!input.status || guest.status === input.status) &&
            (!input.guestType || guest.type === input.guestType) &&
            (!input.node || guest.node === input.node) &&
            (!input.pool || guest.pool === input.pool) &&
            (!tag ||
              guest.tags.some(t => t.toLocaleLowerCase('en-US') === tag)) &&
            (!name ||
              String(guest.vmid) === name ||
              (guest.name ?? '').toLocaleLowerCase('en-US').includes(name)),
        )
        .sort(
          (a, b) =>
            a.connectionTitle.localeCompare(b.connectionTitle) ||
            a.vmid - b.vmid,
        );

      return {
        output: {
          connectionTitle: titles(selected),
          limited: access.limited,
          total: guests.length,
          guests: guests.slice(0, input.limit).map(guest => ({
            connectionTitle: guest.connectionTitle,
            instance: guest.instance,
            type: guest.type,
            vmid: guest.vmid,
            ...(guest.name ? { name: guest.name } : {}),
            node: guest.node,
            status: guest.status,
            ...(guest.template ? { template: true } : {}),
            tags: guest.tags,
            ...(guest.pool ? { pool: guest.pool } : {}),
            ...(guest.cpus === undefined ? {} : { cpus: guest.cpus }),
            ...(guest.memory ? { memory: guest.memory.total } : {}),
            entityRefs: guest.entityRefs,
          })),
          warnings: inventory.instances
            .filter(
              instance => instance.error && hosts.includes(instance.instance),
            )
            .map(
              instance =>
                `Proxmox instance "${
                  instance.connectionTitle
                }" could not be read: ${instance.error!.message}`,
            ),
        },
      };
    },
  });

  actionsRegistry.register({
    name: 'get-report',
    title: 'Get Proxmox Report',
    description: [
      'Reports where Proxmox and the catalog have drifted apart and which guests deserve a look: guests without a catalog entity, entities that point at nothing, stopped guests that hold disk, oversized guests, guests without a backup job and guests without a recent backup.',
      permissionNote(proxmoxReportReadPermission),
    ].join(' '),
    attributes: ATTRIBUTES,
    schema: {
      input: z =>
        z.object({
          ...instanceField(z),
          kinds: z
            .array(
              z.enum(
                PROXMOX_REPORT_FINDING_KINDS as [
                  ProxmoxReportFindingKind,
                  ...ProxmoxReportFindingKind[],
                ],
              ),
            )
            .optional()
            .describe(
              'Only findings of these kinds. Left out, all are listed.',
            ),
        }),
      output: z =>
        z.object({
          ...commonOutput(z),
          generatedAt: z.string().describe('When the report was made'),
          counts: z
            .record(z.number())
            .describe('How many findings there are of each kind'),
          findings: z.array(
            z
              .object({
                kind: z.string(),
                message: z.string().describe('The finding in a sentence'),
                connectionTitle: z.string().optional(),
                instance: z.string().optional(),
                guest: z
                  .object({
                    type: z.enum(['vm', 'container']),
                    vmid: z.number(),
                    name: z.string().optional(),
                    node: z.string(),
                    status: z.string(),
                  })
                  .passthrough()
                  .optional(),
                entityRef: z.string().optional(),
              })
              .passthrough(),
          ),
          warnings: z
            .array(z.string())
            .describe('What could not be checked, and why'),
        }),
    },
    action: async ({ input, credentials }) => {
      const selected = selectInstances(deps.instances, input.connection);
      const access = await accessOf(credentials, [proxmoxReportReadPermission]);
      const report = await deps.reports.getReport(credentials, {
        filter: access.filter,
      });
      const hosts = selected.map(instance => instance.host);
      // An entity that names an instance that is not configured belongs to
      // none, and is reported when all instances are asked.
      const findings = report.findings.filter(finding =>
        finding.instance ? hosts.includes(finding.instance) : !input.connection,
      );
      const counts = Object.fromEntries(
        PROXMOX_REPORT_FINDING_KINDS.map(kind => [
          kind,
          findings.filter(finding => finding.kind === kind).length,
        ]),
      );
      return {
        output: {
          connectionTitle: titles(selected),
          limited: access.limited,
          generatedAt: report.generatedAt,
          counts,
          findings: findings.filter(
            finding => !input.kinds || input.kinds.includes(finding.kind),
          ),
          warnings: report.warnings,
        },
      };
    },
  });

  actionsRegistry.register({
    name: 'get-health',
    title: 'Get Proxmox Health',
    description: [
      'Says how the Proxmox instances are doing: the overall level (ok, warning or critical), whether the cluster has quorum, the nodes with their status and pending updates, the HA services and the health of Ceph.',
      permissionNote(proxmoxHealthReadPermission),
    ].join(' '),
    attributes: ATTRIBUTES,
    schema: {
      input: z => z.object({ ...instanceField(z) }),
      output: z =>
        z.object({
          ...commonOutput(z),
          instances: z.array(
            z
              .object({
                connectionTitle: z.string(),
                instance: z
                  .string()
                  .describe('Host and port of the Proxmox instance'),
                level: z
                  .string()
                  .optional()
                  .describe('"ok", "warning" or "critical"'),
                error: z
                  .string()
                  .optional()
                  .describe('Why the instance could not be read'),
              })
              .passthrough(),
          ),
        }),
    },
    action: async ({ input, credentials }) => {
      const selected = selectInstances(deps.instances, input.connection);
      const access = await accessOf(credentials, [proxmoxHealthReadPermission]);
      // Health is about an instance as a whole, as on the Proxmox page.
      const visible = selected.filter(instance =>
        access.allows({
          kind: 'instance',
          instance: instance.host,
          tags: [],
        }),
      );
      const instances = await Promise.all(
        visible.map(async instance => {
          const identity = {
            connectionTitle: instance.title,
            instance: instance.host,
          };
          try {
            return {
              ...identity,
              ...(await deps.health.getHealth(instance.host)),
            };
          } catch (error) {
            return {
              ...identity,
              error: error instanceof Error ? error.message : String(error),
            };
          }
        }),
      );
      return {
        output: {
          connectionTitle: titles(selected),
          limited: access.limited,
          instances,
        },
      };
    },
  });

  actionsRegistry.register({
    name: 'get-capacity',
    title: 'Get Proxmox Capacity',
    description: [
      'Says how much room the Proxmox instances have: per instance and node the CPUs and memory that are there, assigned to running guests and configured for all guests, and per storage its usage, its growth per day and when it is full at that rate.',
      'Reads a month of history per storage, so it is not meant to be called in a loop.',
      permissionNote(proxmoxCapacityReadPermission),
    ].join(' '),
    attributes: ATTRIBUTES,
    schema: {
      input: z => z.object({ ...instanceField(z) }),
      output: z => {
        const figures = {
          connectionTitle: z.string(),
          instance: z
            .string()
            .describe('Host and port of the Proxmox instance'),
          cpus: z.number().optional(),
          memory: z
            .object({ used: z.number(), total: z.number() })
            .optional()
            .describe('Memory in bytes'),
          guests: z.number(),
          runningGuests: z.number(),
          assignedCpus: z.number().describe('CPUs of the running guests'),
          assignedMemory: z
            .number()
            .describe('Memory of the running guests, in bytes'),
          configuredCpus: z.number().describe('CPUs of all guests'),
          configuredMemory: z
            .number()
            .describe('Memory of all guests, in bytes'),
        };
        return z.object({
          ...commonOutput(z),
          generatedAt: z.string(),
          instances: z.array(z.object(figures).passthrough()),
          nodes: z.array(
            z
              .object({ ...figures, node: z.string(), status: z.string() })
              .passthrough(),
          ),
          storages: z.array(
            z
              .object({
                connectionTitle: z.string(),
                instance: z.string(),
                storage: z.string(),
                nodes: z.array(z.string()),
                shared: z.boolean(),
                usage: z.object({ used: z.number(), total: z.number() }),
                growthPerDay: z
                  .number()
                  .optional()
                  .describe('Bytes per day over the last month'),
                fullAt: z
                  .number()
                  .optional()
                  .describe('When it is full at that rate, in epoch seconds'),
              })
              .passthrough(),
          ),
          warnings: z
            .array(z.string())
            .describe('What could not be read, and why'),
        });
      },
    },
    action: async ({ input, credentials }) => {
      const selected = selectInstances(deps.instances, input.connection);
      const access = await accessOf(credentials, [
        proxmoxCapacityReadPermission,
      ]);
      const capacity = await deps.capacity.getCapacity(credentials, {
        filter: access.filter,
      });
      const hosts = selected.map(instance => instance.host);
      const ofSelected = <T extends { instance: string }>(entries: T[]) =>
        entries.filter(entry => hosts.includes(entry.instance));
      return {
        output: {
          connectionTitle: titles(selected),
          limited: access.limited,
          generatedAt: capacity.generatedAt,
          instances: ofSelected(capacity.instances),
          nodes: ofSelected(capacity.nodes),
          storages: ofSelected(capacity.storages),
          warnings: capacity.warnings,
        },
      };
    },
  });

  actionsRegistry.register({
    name: 'get-maintenance',
    title: 'Get Proxmox Maintenance',
    description: [
      'Says what is pending on the Proxmox nodes: the Proxmox VE version, the kernel a node runs, a newer installed kernel that waits for a reboot, the number of pending package updates, and how many guests are on the node and run, which would have to move before a reboot.',
      permissionNote(proxmoxMaintenanceReadPermission),
    ].join(' '),
    attributes: ATTRIBUTES,
    schema: {
      input: z => z.object({ ...instanceField(z) }),
      output: z =>
        z.object({
          ...commonOutput(z),
          generatedAt: z.string(),
          nodes: z.array(
            z
              .object({
                connectionTitle: z.string(),
                instance: z
                  .string()
                  .describe('Host and port of the Proxmox instance'),
                node: z.string(),
                status: z.string(),
                version: z.string().optional(),
                uptime: z.number().optional().describe('In seconds'),
                runningKernel: z.string().optional(),
                newerKernel: z
                  .string()
                  .optional()
                  .describe(
                    'A newer installed kernel: the node waits for a reboot',
                  ),
                pendingUpdates: z
                  .number()
                  .optional()
                  .describe('Left out when they could not be read'),
                guests: z.number(),
                runningGuests: z.number(),
              })
              .passthrough(),
          ),
          warnings: z
            .array(z.string())
            .describe('What could not be read, and why'),
        }),
    },
    action: async ({ input, credentials }) => {
      const selected = selectInstances(deps.instances, input.connection);
      const access = await accessOf(credentials, [
        proxmoxMaintenanceReadPermission,
      ]);
      const maintenance = await deps.maintenance.getMaintenance(credentials, {
        filter: access.filter,
      });
      const hosts = selected.map(instance => instance.host);
      return {
        output: {
          connectionTitle: titles(selected),
          limited: access.limited,
          generatedAt: maintenance.generatedAt,
          nodes: maintenance.nodes.filter(node =>
            hosts.includes(node.instance),
          ),
          warnings: maintenance.warnings,
        },
      };
    },
  });
}
