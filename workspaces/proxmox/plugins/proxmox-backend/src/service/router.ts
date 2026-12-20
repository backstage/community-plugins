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
import {
  AuthorizeResult,
  PolicyDecision,
} from '@backstage/plugin-permission-common';
import {
  createConditionAuthorizer,
  PermissionRuleset,
} from '@backstage/plugin-permission-node';
import { ProxmoxPermissionResource } from '@backstage-community/plugin-proxmox-node';
import {
  PROXMOX_USAGE_TIMEFRAMES,
  proxmoxGuestPowerPermission,
  proxmoxInventoryReadPermission,
  ProxmoxUsageTimeframe,
} from '@backstage-community/plugin-proxmox-common';
import express from 'express';
import Router from 'express-promise-router';
import { decideInventoryAccess } from './inventoryAccess';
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
import { resolveProxmoxTarget } from './resolveTarget';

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
  const router = Router();
  router.use(express.json());

  router.get('/entities/:kind/:namespace/:name/details', async (req, res) => {
    const credentials = await httpAuth.credentials(req, { allow: ['user'] });
    const { kind, namespace, name } = req.params;
    const entityRef = stringifyEntityRef({ kind, namespace, name });

    const entity = await catalog.getEntityByRef(entityRef, { credentials });
    if (!entity) {
      throw new NotFoundError(`No entity "${entityRef}" was found`);
    }

    res.json(await details.getDetails(entity.metadata.annotations));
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
    const credentials = await httpAuth.credentials(req, { allow: ['user'] });
    const timeframe = timeframeOf(req);
    const { kind, namespace, name } = req.params;
    const entityRef = stringifyEntityRef({ kind, namespace, name });

    const entity = await catalog.getEntityByRef(entityRef, { credentials });
    if (!entity) {
      throw new NotFoundError(`No entity "${entityRef}" was found`);
    }

    res.json(
      await usage.getHistory(
        resolveProxmoxTarget(entity.metadata.annotations),
        {
          fromAnnotations: true,
          timeframe,
        },
      ),
    );
  });

  /**
   * A member of the guest group of an entity. Answers only for a guest that
   * belongs to the group right now, so that an entity gives access to its own
   * guests and to no others.
   */
  const memberTarget = async (
    req: express.Request,
    knownCredentials?: BackstageCredentials<BackstageUserPrincipal>,
  ) => {
    const credentials =
      knownCredentials ??
      (await httpAuth.credentials(req, { allow: ['user'] }));
    const { kind, namespace, name } = req.params;
    const vmid = guestId(req.params.vmid);
    const entityRef = stringifyEntityRef({ kind, namespace, name });

    const entity = await catalog.getEntityByRef(entityRef, { credentials });
    if (!entity) {
      throw new NotFoundError(`No entity "${entityRef}" was found`);
    }
    const target = resolveProxmoxTarget(entity.metadata.annotations);
    const notMember = new NotFoundError(
      `The entity "${entityRef}" does not refer to a group of guests that includes the id ${vmid}`,
    );
    if (target.kind !== 'guests') {
      throw notMember;
    }
    const connected = await details.connect(target.instance, {
      fromAnnotations: true,
    });
    const { guests } = await details.groupMembers(connected, target);
    if (!guests.some(guest => guest.vmid === vmid)) {
      throw notMember;
    }
    return { instance: target.instance, kind: 'guest' as const, vmid };
  };

  router.get(
    '/entities/:kind/:namespace/:name/guests/:vmid/details',
    async (req, res) => {
      res.json(
        await details.getDetailsOf(await memberTarget(req), {
          fromAnnotations: true,
        }),
      );
    },
  );

  router.get(
    '/entities/:kind/:namespace/:name/guests/:vmid/usage',
    async (req, res) => {
      const timeframe = timeframeOf(req);
      res.json(
        await usage.getHistory(await memberTarget(req), {
          fromAnnotations: true,
          timeframe,
        }),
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

  /** Who asks, and what the policy says about their view of the inventory. */
  const inventoryAccess = async (
    req: express.Request,
  ): Promise<{
    credentials: BackstageCredentials<BackstageUserPrincipal>;
    decision: PolicyDecision;
  }> => {
    const credentials = await httpAuth.credentials(req, { allow: ['user'] });
    const decision = await decideInventoryAccess(permissions, credentials);
    return { credentials, decision };
  };

  /**
   * Every inventory route about a single instance, node or guest starts
   * here, before anything else is read. With a conditional decision the
   * resource has to match; a guest that does not exist is refused like one
   * that does not match, so that the answer does not say which ids exist.
   */
  const authorizeInventory = async (
    req: express.Request,
    kind: ProxmoxResourceAddress['kind'],
  ): Promise<BackstageCredentials<BackstageUserPrincipal>> => {
    const { credentials, decision } = await inventoryAccess(req);
    if (decision.result === AuthorizeResult.CONDITIONAL) {
      const resource = await resources.find(addressOf(req, kind));
      if (!resource || !matches(decision, resource)) {
        throw new NotAllowedError(
          `You are not allowed to view this part of the Proxmox inventory; your "${proxmoxInventoryReadPermission.name}" permission does not cover it`,
        );
      }
    }
    return credentials;
  };

  router.get('/inventory', async (req, res) => {
    const { credentials, decision } = await inventoryAccess(req);
    // The refresh button of the page asks for what Proxmox says right now.
    const everything = await inventory.getInventory(credentials, {
      fresh: req.query.fresh === 'true',
    });
    res.json(
      decision.result === AuthorizeResult.CONDITIONAL
        ? filterInventory(everything, resource => matches(decision, resource))
        : everything,
    );
  });

  // The report is about what the caller may see of the inventory.
  router.get('/reports', async (req, res) => {
    const { credentials, decision } = await inventoryAccess(req);
    res.json(
      await reports.getReport(
        credentials,
        decision.result === AuthorizeResult.CONDITIONAL
          ? {
              filter: everything =>
                filterInventory(everything, resource =>
                  matches(decision, resource),
                ),
            }
          : undefined,
      ),
    );
  });

  router.get('/maintenance', async (req, res) => {
    const { credentials, decision } = await inventoryAccess(req);
    res.json(
      await maintenance.getMaintenance(
        credentials,
        decision.result === AuthorizeResult.CONDITIONAL
          ? {
              filter: everything =>
                filterInventory(everything, resource =>
                  matches(decision, resource),
                ),
            }
          : undefined,
      ),
    );
  });

  router.get('/capacity', async (req, res) => {
    const { credentials, decision } = await inventoryAccess(req);
    res.json(
      await capacity.getCapacity(
        credentials,
        decision.result === AuthorizeResult.CONDITIONAL
          ? {
              filter: everything =>
                filterInventory(everything, resource =>
                  matches(decision, resource),
                ),
            }
          : undefined,
      ),
    );
  });

  // What forms offer to choose from and the inventory does not list. Both
  // show a part of what the inventory shows, and share its permission.
  router.get('/inventory/pools', async (req, res) => {
    const { decision } = await inventoryAccess(req);
    const pools = await choices.getPools();
    res.json(
      decision.result === AuthorizeResult.CONDITIONAL
        ? filterPools(pools, resource => matches(decision, resource))
        : pools,
    );
  });

  // A container template is decided as the storage that holds it.
  router.get('/inventory/os-templates', async (req, res) => {
    const { credentials, decision } = await inventoryAccess(req);
    const templates = await choices.getOsTemplates(credentials);
    res.json(
      decision.result === AuthorizeResult.CONDITIONAL
        ? filterOsTemplates(templates, resource => matches(decision, resource))
        : templates,
    );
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
    },
  );

  /**
   * Registers the three routes of something that is read about one guest: by
   * the entity that refers to it, as a member of the group of an entity, and
   * by its address. Each has the access rules of the details route next to it.
   */
  const guestRoutes = (
    name: string,
    read: (
      target: { instance?: string; vmid: number },
      readOptions?: { fromAnnotations?: boolean },
    ) => Promise<unknown>,
  ) => {
    router.get(
      `/entities/:kind/:namespace/:name/guests/:vmid/${name}`,
      async (req, res) => {
        res.json(
          await read(await memberTarget(req), { fromAnnotations: true }),
        );
      },
    );

    router.get(`/entities/:kind/:namespace/:name/${name}`, async (req, res) => {
      const credentials = await httpAuth.credentials(req, { allow: ['user'] });
      const { kind, namespace } = req.params;
      const entityRef = stringifyEntityRef({
        kind,
        namespace,
        name: req.params.name,
      });
      const entity = await catalog.getEntityByRef(entityRef, { credentials });
      if (!entity) {
        throw new NotFoundError(`No entity "${entityRef}" was found`);
      }
      const target = resolveProxmoxTarget(entity.metadata.annotations);
      if (target.kind !== 'guest') {
        throw new InputError(
          `The entity "${entityRef}" does not refer to a single virtual machine or container, so there is no guest to ask`,
        );
      }
      res.json(await read(target, { fromAnnotations: true }));
    });

    router.get(
      `/inventory/instances/:instance/guests/:vmid/${name}`,
      async (req, res) => {
        await authorizeInventory(req, 'guest');
        const { instance, vmid } = req.params;
        res.json(await read({ instance, vmid: guestId(vmid) }));
      },
    );
  };

  guestRoutes('guest-info', (target, readOptions) =>
    guestInfo.getGuestInfo(target, readOptions),
  );
  guestRoutes('protection', (target, readOptions) =>
    protection.getProtection(target, readOptions),
  );

  router.get('/entities/:kind/:namespace/:name/health', async (req, res) => {
    const credentials = await httpAuth.credentials(req, { allow: ['user'] });
    const { kind, namespace, name } = req.params;
    const entityRef = stringifyEntityRef({ kind, namespace, name });
    const entity = await catalog.getEntityByRef(entityRef, { credentials });
    if (!entity) {
      throw new NotFoundError(`No entity "${entityRef}" was found`);
    }
    const target = resolveProxmoxTarget(entity.metadata.annotations);
    if (target.kind !== 'instance') {
      throw new InputError(
        `The entity "${entityRef}" does not refer to a Proxmox instance as a whole, so there is no health to report`,
      );
    }
    res.json(
      await health.getHealth(target.instance, { fromAnnotations: true }),
    );
  });

  router.get('/inventory/instances/:instance/health', async (req, res) => {
    await authorizeInventory(req, 'instance');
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
    const credentials = await httpAuth.credentials(req, { allow: ['user'] });
    const failures = errorsOnly(req);
    const { kind, namespace, name } = req.params;
    const entityRef = stringifyEntityRef({ kind, namespace, name });
    const entity = await catalog.getEntityByRef(entityRef, { credentials });
    if (!entity) {
      throw new NotFoundError(`No entity "${entityRef}" was found`);
    }
    const target = resolveProxmoxTarget(entity.metadata.annotations);
    if (target.kind !== 'guest' && target.kind !== 'node') {
      throw new InputError(
        `The entity "${entityRef}" refers neither to a single virtual machine or container nor to a node, so there are no tasks to list`,
      );
    }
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
        await tasks.getTasks(await memberTarget(req), {
          errorsOnly: failures,
          fromAnnotations: true,
        }),
      );
    },
  );

  router.get(
    '/inventory/instances/:instance/guests/:vmid/tasks',
    async (req, res) => {
      await authorizeInventory(req, 'guest');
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
      await authorizeInventory(req, 'node');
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
    await authorizeInventory(req, 'instance');
    const timeframe = timeframeOf(req);
    const { instance } = req.params;
    res.json(
      await usage.getHistory({ instance, kind: 'instance' }, { timeframe }),
    );
  });

  router.get(
    '/inventory/instances/:instance/nodes/:node/usage',
    async (req, res) => {
      await authorizeInventory(req, 'node');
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
      await authorizeInventory(req, 'guest');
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
        const { kind, namespace, name } = req.params;
        const entityRef = stringifyEntityRef({ kind, namespace, name });
        const entity = await catalog.getEntityByRef(entityRef, { credentials });
        if (!entity) {
          throw new NotFoundError(`No entity "${entityRef}" was found`);
        }
        const target = resolveProxmoxTarget(entity.metadata.annotations);
        if (target.kind !== 'guest') {
          throw new InputError(
            `The entity "${entityRef}" does not refer to a single virtual machine or container, so there is nothing to start or stop`,
          );
        }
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
        credentials => memberTarget(req, credentials),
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

  return router;
}
