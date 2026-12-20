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
  AuditorService,
  BackstageCredentials,
  BackstageUserPrincipal,
  HttpAuthService,
  PermissionsService,
} from '@backstage/backend-plugin-api';
import { stringifyEntityRef } from '@backstage/catalog-model';
import { InputError, NotAllowedError, NotFoundError } from '@backstage/errors';
import { CatalogService } from '@backstage/plugin-catalog-node';
import { JsonObject } from '@backstage/types';
import { AuthorizeResult } from '@backstage/plugin-permission-common';
import {
  createConditionAuthorizer,
  PermissionRuleset,
} from '@backstage/plugin-permission-node';
import { ProxmoxPermissionResource } from '@backstage-community/plugin-proxmox-node';
import {
  PROXMOX_USAGE_TIMEFRAMES,
  ProxmoxInventory,
  proxmoxCapacityReadPermission,
  proxmoxEntityReadPermission,
  proxmoxGuestInfoReadPermission,
  proxmoxGuestPowerPermission,
  proxmoxGuestProtectionReadPermission,
  proxmoxHealthReadPermission,
  proxmoxInventoryReadPermission,
  proxmoxMaintenanceReadPermission,
  proxmoxReportReadPermission,
  proxmoxTaskReadPermission,
  proxmoxUsageReadPermission,
  ProxmoxUsageTimeframe,
} from '@backstage-community/plugin-proxmox-common';
import express from 'express';
import Router from 'express-promise-router';
import {
  decideAccess,
  notCovered,
  ProxmoxDecision,
  ProxmoxPermission,
  summarizeAccess,
} from './access';
import { permissionOf, ProxmoxAudit } from './audit';
import { ProxmoxDetailsService } from './ProxmoxDetailsService';
import { ProxmoxInventoryService } from './ProxmoxInventoryService';
import { ProxmoxGuestInfoService } from './ProxmoxGuestInfoService';
import { ProxmoxGuestProtectionService } from './ProxmoxGuestProtectionService';
import { ProxmoxHealthService } from './ProxmoxHealthService';
import { ProxmoxCapacityService } from './ProxmoxCapacityService';
import { ProxmoxMaintenanceService } from './ProxmoxMaintenanceService';
import { ProxmoxReportService } from './ProxmoxReportService';
import {
  defaultPermissionRuleset,
  filterInventory,
  ProxmoxPermissionResources,
  ProxmoxResourceAddress,
} from './ProxmoxPermissionResources';
import { ProxmoxTasksService } from './ProxmoxTasksService';
import {
  filterOsTemplates,
  filterPools,
  ProxmoxChoicesService,
} from './ProxmoxChoicesService';
import { parsePowerAction, ProxmoxPowerService } from './ProxmoxPowerService';
import { ProxmoxUsageHistoryService } from './ProxmoxUsageHistoryService';
import { ProxmoxTarget, resolveProxmoxTarget } from './resolveTarget';

/**
 * The HTTP API of the plugin. It reads, except for the power routes.
 *
 * Entity details are addressed by catalog entity and the entity is loaded
 * with the caller's credentials, so a user can only read the Proxmox objects
 * of entities the catalog lets them see.
 *
 * The inventory shows everything in all connections, whether the catalog
 * knows it or not, and is guarded by a permission of its own instead.
 *
 * Changing the power state of a guest needs a permission of its own on top of
 * what reading that guest needs, and every attempt is audited.
 *
 * Both permissions may be decided with conditions. The inventory then lists
 * what matches them, and a request about a single resource is served only
 * when that resource matches.
 */
export function createRouter(options: {
  httpAuth: HttpAuthService;
  permissions: PermissionsService;
  catalog: CatalogService;
  details: ProxmoxDetailsService;
  inventory: ProxmoxInventoryService;
  usage: ProxmoxUsageHistoryService;
  power: ProxmoxPowerService;
  guestInfo: ProxmoxGuestInfoService;
  protection: ProxmoxGuestProtectionService;
  tasks: ProxmoxTasksService;
  health: ProxmoxHealthService;
  reports: ProxmoxReportService;
  capacity: ProxmoxCapacityService;
  maintenance: ProxmoxMaintenanceService;
  choices: ProxmoxChoicesService;
  auditor: AuditorService;
  /**
   * Writes the audit events of refusals and of reads. Left out, refusals
   * are recorded and reads are not.
   */
  audit?: ProxmoxAudit;
  resources: ProxmoxPermissionResources;
  /** The rules that conditions refer to; those of the plugin by default. */
  permissionRules?: PermissionRuleset<ProxmoxPermissionResource>;
}): express.Router {
  const {
    httpAuth,
    permissions,
    catalog,
    details,
    inventory,
    usage,
    power,
    guestInfo,
    protection,
    tasks,
    health,
    reports,
    capacity,
    maintenance,
    choices,
    auditor,
    resources,
  } = options;
  const matches = createConditionAuthorizer(
    options.permissionRules ?? defaultPermissionRuleset,
  );
  const audit = options.audit ?? new ProxmoxAudit({ auditor });
  const router = Router();
  router.use(express.json());

  /** What is read through an entity is named by its annotations. */
  const FROM_ENTITY = { fromAnnotations: true };

  /** The decisions among these that depend on the resource. */
  const conditionsOf = (asked: ProxmoxDecision[]) =>
    asked.filter(
      ({ decision }) => decision.result === AuthorizeResult.CONDITIONAL,
    );

  /**
   * What the decisions leave of a list: nothing to filter unless one of them
   * depends on the resource, and then what all of those cover.
   */
  const allowsOf = (asked: ProxmoxDecision[]) => {
    const conditional = conditionsOf(asked);
    return conditional.length > 0
      ? (resource: ProxmoxPermissionResource) =>
          conditional.every(({ decision }) => matches(decision, resource))
      : undefined;
  };

  /**
   * Refuses unless every decision covers what is asked about. A group of
   * guests has to be covered with every member. A guest that does not exist
   * is refused like one that is not covered, so that the answer does not say
   * which ids exist; whoever reached it through an entity may know.
   */
  const ensureCovered = async (
    asked: ProxmoxDecision[],
    target: ProxmoxTarget,
    findOptions?: { fromAnnotations?: boolean },
  ) => {
    const conditional = conditionsOf(asked);
    if (conditional.length === 0) {
      return;
    }
    const found =
      target.kind === 'guests'
        ? await resources.findGroup(target, findOptions)
        : [await resources.find(target, findOptions)];
    if (findOptions?.fromAnnotations && target.kind === 'guest' && !found[0]) {
      throw new NotFoundError(
        `Proxmox has no virtual machine or container with the id ${target.vmid}`,
      );
    }
    for (const { permission, decision } of conditional) {
      if (found.some(resource => !resource || !matches(decision, resource))) {
        throw notCovered(permission);
      }
    }
  };

  /** What a request is about, as far as the parameters of its path say. */
  const aboutOf = (params: Record<string, string | undefined>): JsonObject => {
    const { kind, namespace, name, instance, node, vmid } = params;
    return {
      ...(kind && name
        ? { entityRef: stringifyEntityRef({ kind, namespace, name }) }
        : {}),
      ...(instance ? { instance } : {}),
      ...(node ? { node } : {}),
      ...(vmid ? { vmid } : {}),
    };
  };
  // Kept for the record of a refusal: the parameters of a route are gone by
  // the time its error is handled.
  for (const param of [
    'kind',
    'namespace',
    'name',
    'instance',
    'node',
    'vmid',
  ]) {
    router.param(param, (_req, res, next, value) => {
      res.locals.proxmoxParams = {
        ...res.locals.proxmoxParams,
        [param]: value,
      };
      next();
    });
  }

  /**
   * Every route below /entities starts here: the caller needs the permission
   * to see the Proxmox resource of an entity, whatever else the route asks
   * for, and has to be able to read the entity. Whether the decisions cover
   * what the entity refers to is for the route to check, once it knows what
   * it reads.
   */
  const entityAccess = async (
    req: express.Request,
    extra: ProxmoxPermission[] = [],
    knownCredentials?: BackstageCredentials<BackstageUserPrincipal>,
  ) => {
    const credentials =
      knownCredentials ??
      (await httpAuth.credentials(req, { allow: ['user'] }));
    const asked = await decideAccess(permissions, credentials, [
      proxmoxEntityReadPermission,
      ...extra,
    ]);
    const { kind, namespace, name } = req.params;
    const entityRef = stringifyEntityRef({ kind, namespace, name });

    const entity = await catalog.getEntityByRef(entityRef, { credentials });
    if (!entity) {
      throw new NotFoundError(`No entity "${entityRef}" was found`);
    }
    return {
      credentials,
      entityRef,
      asked,
      target: resolveProxmoxTarget(entity.metadata.annotations),
    };
  };

  // What the caller may do at all, for a view to leave out what would be
  // refused. It names permissions, and nothing of Proxmox.
  router.get('/access', async (req, res) => {
    const credentials = await httpAuth.credentials(req, { allow: ['user'] });
    res.json(await summarizeAccess(permissions, credentials));
  });

  router.get('/entities/:kind/:namespace/:name/details', async (req, res) => {
    const { target, asked, credentials } = await entityAccess(req);
    await ensureCovered(asked, target, FROM_ENTITY);
    res.json(await details.getDetailsOf(target, FROM_ENTITY));
    if (target.kind === 'guest') {
      await audit.read('guest-fetch', {
        credentials,
        request: req,
        meta: aboutOf(req.params),
      });
    }
  });

  /** The timeframe a usage history is asked for; the last hour by default. */
  const timeframeOf = (req: express.Request): ProxmoxUsageTimeframe => {
    const { timeframe } = req.query;
    if (timeframe === undefined) {
      return 'hour';
    }
    if (
      !PROXMOX_USAGE_TIMEFRAMES.includes(timeframe as ProxmoxUsageTimeframe)
    ) {
      throw new InputError(
        `The timeframe of a usage history must be one of ${PROXMOX_USAGE_TIMEFRAMES.join(
          ', ',
        )}, but is "${timeframe}"`,
      );
    }
    return timeframe as ProxmoxUsageTimeframe;
  };

  const guestId = (vmid: string): number => {
    if (!/^[1-9][0-9]*$/.test(vmid)) {
      throw new InputError(
        `The guest id must be a positive integer, but is "${vmid}"`,
      );
    }
    return Number(vmid);
  };

  router.get('/entities/:kind/:namespace/:name/usage', async (req, res) => {
    const { target, asked } = await entityAccess(req, [
      proxmoxUsageReadPermission,
    ]);
    const timeframe = timeframeOf(req);
    await ensureCovered(asked, target, FROM_ENTITY);
    res.json(
      await usage.getHistory(target, { fromAnnotations: true, timeframe }),
    );
  });

  /**
   * A member of the guest group of an entity. Answers only for a guest that
   * belongs to the group right now, so that an entity gives access to its own
   * guests and to no others, and only when the permissions cover that guest.
   */
  const memberTarget = async (
    req: express.Request,
    extra: ProxmoxPermission[] = [],
    knownCredentials?: BackstageCredentials<BackstageUserPrincipal>,
  ) => {
    const credentials =
      knownCredentials ??
      (await httpAuth.credentials(req, { allow: ['user'] }));
    const vmid = guestId(req.params.vmid);
    const { entityRef, asked, target } = await entityAccess(
      req,
      extra,
      credentials,
    );
    const notMember = new NotFoundError(
      `The entity "${entityRef}" does not refer to a group of guests that includes the id ${vmid}`,
    );
    if (target.kind !== 'guests') {
      throw notMember;
    }
    const connected = await details.connect(target.instance, FROM_ENTITY);
    const { guests } = await details.groupMembers(connected, target);
    if (!guests.some(guest => guest.vmid === vmid)) {
      throw notMember;
    }
    const member = { instance: target.instance, kind: 'guest' as const, vmid };
    await ensureCovered(asked, member, FROM_ENTITY);
    return member;
  };

  router.get(
    '/entities/:kind/:namespace/:name/guests/:vmid/details',
    async (req, res) => {
      const credentials = await httpAuth.credentials(req, {
        allow: ['user'],
      });
      res.json(
        await details.getDetailsOf(await memberTarget(req, [], credentials), {
          fromAnnotations: true,
        }),
      );
      await audit.read('guest-fetch', {
        credentials,
        request: req,
        meta: aboutOf(req.params),
      });
    },
  );

  router.get(
    '/entities/:kind/:namespace/:name/guests/:vmid/usage',
    async (req, res) => {
      const timeframe = timeframeOf(req);
      res.json(
        await usage.getHistory(
          await memberTarget(req, [proxmoxUsageReadPermission]),
          { fromAnnotations: true, timeframe },
        ),
      );
    },
  );

  /** What the route of a single instance, node or guest is about. */
  const addressOf = (
    req: express.Request,
    kind: ProxmoxResourceAddress['kind'],
  ): ProxmoxResourceAddress => {
    const { instance, node, vmid } = req.params;
    switch (kind) {
      case 'guest':
        return { kind, instance, vmid: guestId(vmid) };
      case 'node':
        return { kind, instance, node };
      default:
        return { kind: 'instance', instance };
    }
  };

  /**
   * Who asks for a list of the inventory, and what the policy leaves of it.
   * The caller needs the permission to view the inventory, whatever else the
   * route asks for.
   */
  const listAccess = async (
    req: express.Request,
    extra: ProxmoxPermission[] = [],
  ) => {
    const credentials = await httpAuth.credentials(req, { allow: ['user'] });
    const asked = await decideAccess(permissions, credentials, [
      proxmoxInventoryReadPermission,
      ...extra,
    ]);
    return { credentials, allows: allowsOf(asked) };
  };

  /**
   * Every inventory route about a single instance, node or guest starts
   * here, before anything else is read. The caller needs the permission to
   * view the inventory, whatever else the route asks for, and with a
   * conditional decision the resource has to match.
   */
  const authorizeInventory = async (
    req: express.Request,
    kind: ProxmoxResourceAddress['kind'],
    extra: ProxmoxPermission[] = [],
  ): Promise<BackstageCredentials<BackstageUserPrincipal>> => {
    const credentials = await httpAuth.credentials(req, { allow: ['user'] });
    const asked = await decideAccess(permissions, credentials, [
      proxmoxInventoryReadPermission,
      ...extra,
    ]);
    await ensureCovered(asked, addressOf(req, kind));
    return credentials;
  };

  router.get('/inventory', async (req, res) => {
    const { credentials, allows } = await listAccess(req);
    // The refresh button of the page asks for what Proxmox says right now.
    const everything = await inventory.getInventory(credentials, {
      fresh: req.query.fresh === 'true',
    });
    res.json(allows ? filterInventory(everything, allows) : everything);
    await audit.read('inventory-fetch', { credentials, request: req });
  });

  /** Cuts the inventory a list is made from down to what the caller may see. */
  const filterOf = (
    allows: ReturnType<typeof allowsOf>,
  ):
    | { filter: (everything: ProxmoxInventory) => ProxmoxInventory }
    | undefined =>
    allows
      ? { filter: everything => filterInventory(everything, allows) }
      : undefined;

  // The report is about what the caller may see of the inventory.
  router.get('/reports', async (req, res) => {
    const { credentials, allows } = await listAccess(req, [
      proxmoxReportReadPermission,
    ]);
    res.json(await reports.getReport(credentials, filterOf(allows)));
  });

  router.get('/maintenance', async (req, res) => {
    const { credentials, allows } = await listAccess(req, [
      proxmoxMaintenanceReadPermission,
    ]);
    res.json(await maintenance.getMaintenance(credentials, filterOf(allows)));
  });

  router.get('/capacity', async (req, res) => {
    const { credentials, allows } = await listAccess(req, [
      proxmoxCapacityReadPermission,
    ]);
    res.json(await capacity.getCapacity(credentials, filterOf(allows)));
  });

  // What forms offer to choose from and the inventory does not list. Both
  // show a part of what the inventory shows, and share its permission.
  router.get('/inventory/pools', async (req, res) => {
    const { allows } = await listAccess(req);
    const pools = await choices.getPools();
    res.json(allows ? filterPools(pools, allows) : pools);
  });

  // A container template is decided as the storage that holds it.
  router.get('/inventory/os-templates', async (req, res) => {
    const { credentials, allows } = await listAccess(req);
    const templates = await choices.getOsTemplates(credentials);
    res.json(allows ? filterOsTemplates(templates, allows) : templates);
  });

  router.get('/inventory/instances/:instance', async (req, res) => {
    const credentials = await authorizeInventory(req, 'instance');
    const { instance } = req.params;
    res.json(
      await inventory.getDetails({ instance, kind: 'instance' }, credentials),
    );
  });

  router.get('/inventory/instances/:instance/nodes/:node', async (req, res) => {
    const credentials = await authorizeInventory(req, 'node');
    const { instance, node } = req.params;
    res.json(
      await inventory.getDetails({ instance, kind: 'node', node }, credentials),
    );
  });

  router.get(
    '/inventory/instances/:instance/guests/:vmid',
    async (req, res) => {
      const credentials = await authorizeInventory(req, 'guest');
      const { instance, vmid } = req.params;
      res.json(
        await inventory.getDetails(
          { instance, kind: 'guest', vmid: guestId(vmid) },
          credentials,
        ),
      );
      await audit.read('guest-fetch', {
        credentials,
        request: req,
        meta: aboutOf(req.params),
      });
    },
  );

  /**
   * Registers the three routes of something that is read about one guest: by
   * the entity that refers to it, as a member of the group of an entity, and
   * by its address. Each has the access rules of the details route next to it.
   */
  const guestRoutes = (
    name: string,
    permission: ProxmoxPermission,
    read: (
      target: { instance?: string; vmid: number },
      readOptions?: { fromAnnotations?: boolean },
    ) => Promise<unknown>,
    /** The audit event of the read, if it is one that can be recorded. */
    eventId?: 'guest-info-fetch',
  ) => {
    const recordRead = async (
      req: express.Request,
      credentials: BackstageCredentials,
    ) => {
      if (eventId) {
        await audit.read(eventId, {
          credentials,
          request: req,
          meta: aboutOf(req.params),
        });
      }
    };

    router.get(
      `/entities/:kind/:namespace/:name/guests/:vmid/${name}`,
      async (req, res) => {
        const credentials = await httpAuth.credentials(req, {
          allow: ['user'],
        });
        res.json(
          await read(
            await memberTarget(req, [permission], credentials),
            FROM_ENTITY,
          ),
        );
        await recordRead(req, credentials);
      },
    );

    router.get(`/entities/:kind/:namespace/:name/${name}`, async (req, res) => {
      const { entityRef, asked, target, credentials } = await entityAccess(
        req,
        [permission],
      );
      if (target.kind !== 'guest') {
        throw new InputError(
          `The entity "${entityRef}" does not refer to a single virtual machine or container, so there is no guest to ask`,
        );
      }
      await ensureCovered(asked, target, FROM_ENTITY);
      res.json(await read(target, FROM_ENTITY));
      await recordRead(req, credentials);
    });

    router.get(
      `/inventory/instances/:instance/guests/:vmid/${name}`,
      async (req, res) => {
        const credentials = await authorizeInventory(req, 'guest', [
          permission,
        ]);
        const { instance, vmid } = req.params;
        res.json(await read({ instance, vmid: guestId(vmid) }));
        await recordRead(req, credentials);
      },
    );
  };

  guestRoutes(
    'guest-info',
    proxmoxGuestInfoReadPermission,
    (target, readOptions) => guestInfo.getGuestInfo(target, readOptions),
    'guest-info-fetch',
  );
  guestRoutes(
    'protection',
    proxmoxGuestProtectionReadPermission,
    (target, readOptions) => protection.getProtection(target, readOptions),
  );

  router.get('/entities/:kind/:namespace/:name/health', async (req, res) => {
    const { entityRef, asked, target } = await entityAccess(req, [
      proxmoxHealthReadPermission,
    ]);
    if (target.kind !== 'instance') {
      throw new InputError(
        `The entity "${entityRef}" does not refer to a Proxmox instance as a whole, so there is no health to report`,
      );
    }
    await ensureCovered(asked, target, FROM_ENTITY);
    res.json(await health.getHealth(target.instance, FROM_ENTITY));
  });

  router.get('/inventory/instances/:instance/health', async (req, res) => {
    await authorizeInventory(req, 'instance', [proxmoxHealthReadPermission]);
    res.json(await health.getHealth(req.params.instance));
  });

  /** Whether only the tasks that did not succeed are asked for. */
  const errorsOnly = (req: express.Request): boolean => {
    const { errors } = req.query;
    if (errors !== undefined && errors !== 'true' && errors !== 'false') {
      throw new InputError(
        `The parameter "errors" must be "true" or "false", but is "${errors}"`,
      );
    }
    return errors === 'true';
  };

  router.get('/entities/:kind/:namespace/:name/tasks', async (req, res) => {
    const { entityRef, asked, target } = await entityAccess(req, [
      proxmoxTaskReadPermission,
    ]);
    const failures = errorsOnly(req);
    if (target.kind !== 'guest' && target.kind !== 'node') {
      throw new InputError(
        `The entity "${entityRef}" refers neither to a single virtual machine or container nor to a node, so there are no tasks to list`,
      );
    }
    await ensureCovered(asked, target, FROM_ENTITY);
    res.json(
      await tasks.getTasks(target, {
        errorsOnly: failures,
        fromAnnotations: true,
      }),
    );
  });

  router.get(
    '/entities/:kind/:namespace/:name/guests/:vmid/tasks',
    async (req, res) => {
      const failures = errorsOnly(req);
      res.json(
        await tasks.getTasks(
          await memberTarget(req, [proxmoxTaskReadPermission]),
          { errorsOnly: failures, fromAnnotations: true },
        ),
      );
    },
  );

  router.get(
    '/inventory/instances/:instance/guests/:vmid/tasks',
    async (req, res) => {
      await authorizeInventory(req, 'guest', [proxmoxTaskReadPermission]);
      const { instance, vmid } = req.params;
      res.json(
        await tasks.getTasks(
          { instance, kind: 'guest', vmid: guestId(vmid) },
          { errorsOnly: errorsOnly(req) },
        ),
      );
    },
  );

  router.get(
    '/inventory/instances/:instance/nodes/:node/tasks',
    async (req, res) => {
      await authorizeInventory(req, 'node', [proxmoxTaskReadPermission]);
      const { instance, node } = req.params;
      res.json(
        await tasks.getTasks(
          { instance, kind: 'node', node },
          { errorsOnly: errorsOnly(req) },
        ),
      );
    },
  );

  router.get('/inventory/instances/:instance/usage', async (req, res) => {
    await authorizeInventory(req, 'instance', [proxmoxUsageReadPermission]);
    const timeframe = timeframeOf(req);
    const { instance } = req.params;
    res.json(
      await usage.getHistory({ instance, kind: 'instance' }, { timeframe }),
    );
  });

  router.get(
    '/inventory/instances/:instance/nodes/:node/usage',
    async (req, res) => {
      await authorizeInventory(req, 'node', [proxmoxUsageReadPermission]);
      const timeframe = timeframeOf(req);
      const { instance, node } = req.params;
      res.json(
        await usage.getHistory({ instance, kind: 'node', node }, { timeframe }),
      );
    },
  );

  router.get(
    '/inventory/instances/:instance/guests/:vmid/usage',
    async (req, res) => {
      await authorizeInventory(req, 'guest', [proxmoxUsageReadPermission]);
      const timeframe = timeframeOf(req);
      const { instance, vmid } = req.params;
      res.json(
        await usage.getHistory(
          { instance, kind: 'guest', vmid: guestId(vmid) },
          { timeframe },
        ),
      );
    },
  );

  /**
   * A request to change the power state of a guest. `resolve` says which
   * guest, after checking that the caller may see it; it is only asked once
   * the caller is known to be allowed to change power states at all. Whether
   * that includes this guest is checked last, when the decision depends on
   * the guest.
   */
  const handlePower = async (
    req: express.Request,
    res: express.Response,
    resolve: (
      credentials: BackstageCredentials<BackstageUserPrincipal>,
    ) => Promise<{ instance?: string; vmid: number }>,
    powerOptions?: { fromAnnotations?: boolean },
  ) => {
    const credentials = await httpAuth.credentials(req, { allow: ['user'] });
    const { kind, namespace, name, instance, vmid } = req.params;
    const requested = req.body?.action;
    const event = await auditor.createEvent({
      eventId: 'guest-power',
      severityLevel: 'medium',
      request: req,
      meta: {
        ...(typeof requested === 'string' ? { action: requested } : {}),
        ...(kind
          ? { entityRef: stringifyEntityRef({ kind, namespace, name }) }
          : {}),
        ...(instance ? { instance } : {}),
        ...(vmid ? { vmid } : {}),
      },
    });
    // Its own event says how the request ended, also when it is refused.
    res.locals.proxmoxAudited = true;

    try {
      const [decision] = await permissions.authorizeConditional(
        [{ permission: proxmoxGuestPowerPermission }],
        { credentials },
      );
      if (decision.result === AuthorizeResult.DENY) {
        throw new NotAllowedError(
          `You are not allowed to change the power state of Proxmox guests; it requires the "${proxmoxGuestPowerPermission.name}" permission`,
        );
      }
      const action = parsePowerAction(requested);
      const target = await resolve(credentials);
      if (decision.result === AuthorizeResult.CONDITIONAL) {
        const resource = await resources.find(
          { kind: 'guest', ...target },
          powerOptions,
        );
        // Whoever reached the guest through an entity may know that it is
        // gone; by address that is not told apart from "not yours".
        if (!resource && powerOptions?.fromAnnotations) {
          throw new NotFoundError(
            `Proxmox has no virtual machine or container with the id ${target.vmid}`,
          );
        }
        if (!resource || !matches(decision, resource)) {
          throw new NotAllowedError(
            `You are not allowed to change the power state of this guest; your "${proxmoxGuestPowerPermission.name}" permission does not cover it`,
          );
        }
      }
      const result = await power.setPower(target, action, powerOptions);
      // The lists are to show what was just done.
      inventory.forget();
      await event.success({
        meta: { vmid: result.vmid, node: result.node, taskId: result.taskId },
      });
      res.json(result);
    } catch (error) {
      await event.fail({ error: error as Error });
      throw error;
    }
  };

  router.post('/entities/:kind/:namespace/:name/power', async (req, res) => {
    await handlePower(
      req,
      res,
      async credentials => {
        const { entityRef, asked, target } = await entityAccess(
          req,
          [],
          credentials,
        );
        if (target.kind !== 'guest') {
          throw new InputError(
            `The entity "${entityRef}" does not refer to a single virtual machine or container, so there is nothing to start or stop`,
          );
        }
        await ensureCovered(asked, target, FROM_ENTITY);
        return target;
      },
      { fromAnnotations: true },
    );
  });

  router.post(
    '/entities/:kind/:namespace/:name/guests/:vmid/power',
    async (req, res) => {
      await handlePower(
        req,
        res,
        credentials => memberTarget(req, [], credentials),
        {
          fromAnnotations: true,
        },
      );
    },
  );

  // Not below /inventory, whose routes only read.
  router.post('/instances/:instance/guests/:vmid/power', async (req, res) => {
    await handlePower(req, res, async () => {
      await authorizeInventory(req, 'guest');
      return {
        instance: req.params.instance,
        vmid: guestId(req.params.vmid),
      };
    });
  });

  // A refusal leaves a trace, whatever was asked for. The error goes on to
  // whoever answers the request.
  router.use(
    async (
      error: Error,
      req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ) => {
      if (permissionOf(error) && !res.locals.proxmoxAudited) {
        await audit.refused({
          error,
          request: req,
          meta: {
            ...(req.route?.path ? { route: String(req.route.path) } : {}),
            ...aboutOf(res.locals.proxmoxParams ?? {}),
          },
        });
      }
      next(error);
    },
  );

  return router;
}
