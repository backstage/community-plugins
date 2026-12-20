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
import { actionsRegistryServiceMock } from '@backstage/backend-test-utils/alpha';
import { BackstageCredentials } from '@backstage/backend-plugin-api';
import { mockServices } from '@backstage/backend-test-utils';
import {
  AuthorizeResult,
  PolicyDecision,
} from '@backstage/plugin-permission-common';
import { JsonObject } from '@backstage/types';
import { ConfigReader } from '@backstage/config';
import { catalogServiceMock } from '@backstage/plugin-catalog-node/testUtils';
import {
  createActionAuthorizer,
  registerProxmoxActions,
  registerProxmoxInventoryActions,
} from '../actions';
import { clientFor } from '../actions/helpers';
import { ProxmoxAudit } from '../service/audit';
import { ProxmoxPermissionResources } from '../service/ProxmoxPermissionResources';
import { ProxmoxDetailsService } from '../service/ProxmoxDetailsService';
import { ProxmoxCapacityService } from '../service/ProxmoxCapacityService';
import { ProxmoxHealthService } from '../service/ProxmoxHealthService';
import { ProxmoxMaintenanceService } from '../service/ProxmoxMaintenanceService';
import { ProxmoxInventoryService } from '../service/ProxmoxInventoryService';
import { ProxmoxReportService } from '../service/ProxmoxReportService';
import {
  connectionHost,
  DefaultProxmoxConnectionsService,
  ProxmoxClient,
  resolveProxmoxConnections,
} from '@backstage-community/plugin-proxmox-node';
import { FakeProxmox } from '@backstage-community/plugin-proxmox-node/testUtils';

/** The single dev-style connection most action tests use. */
export const DEV_CONNECTION = {
  type: 'proxmox',
  title: 'Dev Proxmox',
  baseUrl: 'https://localhost:8006',
  skipTlsVerify: true,
  auth: [
    {
      method: 'token',
      tokenId: 'root@pam!full-access',
      secret: '00000000-0000-4000-8000-000000000001',
    },
  ],
};

/**
 * Registers every Proxmox action against a mocked actions registry, backed by
 * a fake Proxmox instance. Actions are invoked exactly the way the registry
 * invokes them, so input and output schemas are enforced.
 */
export function setupActions(options?: {
  proxmox?: FakeProxmox;
  connections?: object[];
  /** What `proxmox:drain-node` announces a drain to. */
  onDrain?: (event: any) => Promise<unknown>;
  /** Called when an action ends. */
  afterAction?: () => void;
  /**
   * What the policy says about a permission, by its name; everything is
   * allowed when left out, and what it does not answer.
   */
  decide?: (permission: string) => PolicyDecision | undefined;
  /** Whether reads are recorded in the audit log, and how often. */
  audit?: { reads?: boolean; readsRepeatMs?: number; now?: () => number };
}) {
  const proxmox = options?.proxmox ?? FakeProxmox.create();
  const registry = actionsRegistryServiceMock();

  const resolved = resolveProxmoxConnections({
    config: new ConfigReader({
      connections: options?.connections ?? [DEV_CONNECTION],
    }),
    pluginId: 'proxmox',
  });
  const connections = DefaultProxmoxConnectionsService.create(resolved);

  const logger = mockServices.logger.mock();
  const details = new ProxmoxDetailsService({
    connections,
    logger,
    createClient: clientOptions =>
      ProxmoxClient.create({ ...clientOptions, fetchApi: proxmox.fetch }),
  });
  // A caller who may do everything, unless the test decides otherwise.
  const allow: PolicyDecision = { result: AuthorizeResult.ALLOW };
  const permissions = mockServices.permissions.mock({
    authorizeConditional: jest.fn(async requests => [
      options?.decide?.(requests[0].permission.name) ?? allow,
    ]),
  });

  // Every audit event that was written, with how it ended.
  const events: Array<{
    eventId: string;
    severityLevel?: string;
    meta?: JsonObject;
    outcome?: 'success' | 'fail';
    result?: JsonObject;
    error?: Error;
  }> = [];
  const auditor = mockServices.auditor.mock({
    createEvent: jest.fn(async created => {
      const event: (typeof events)[number] = {
        eventId: created.eventId,
        severityLevel: created.severityLevel,
        meta: created.meta,
      };
      events.push(event);
      return {
        success: async (done?: { meta?: JsonObject }) => {
          event.outcome = 'success';
          event.result = done?.meta;
        },
        fail: async (failed: { error: Error }) => {
          event.outcome = 'fail';
          event.error = failed.error;
        },
      };
    }),
  });
  const audit = new ProxmoxAudit({ auditor, logger, ...options?.audit });

  const actionDeps = {
    connections,
    logger: mockServices.logger.mock(),
    createClient: ({
      connection,
    }: {
      connection: Parameters<typeof ProxmoxClient.create>[0]['connection'];
    }) => ProxmoxClient.create({ connection, fetchApi: proxmox.fetch }),
  };
  registerProxmoxActions(registry, {
    ...actionDeps,
    sleep: async () => {},
    audit,
    onDrain: options?.onDrain,
    afterAction: options?.afterAction,
    // As the plugin wires it.
    authorize: createActionAuthorizer({
      permissions,
      resources: new ProxmoxPermissionResources({ details, logger }),
      instanceOf: async connection =>
        (await clientFor(actionDeps, connection)).instance,
    }),
  });

  // The actions that read the inventory.
  const instances = resolved.map(connection => ({
    title: connection.title,
    host: connectionHost(connection),
  }));
  const inventory = new ProxmoxInventoryService({
    instances,
    details,
    catalog: catalogServiceMock({ entities: [] }),
    logger,
  });
  registerProxmoxInventoryActions(registry, {
    audit,
    permissions,
    inventory,
    reports: new ProxmoxReportService({
      inventory,
      details,
      instances,
      logger,
    }),
    health: new ProxmoxHealthService({ details }),
    capacity: new ProxmoxCapacityService({ inventory, details, logger }),
    maintenance: new ProxmoxMaintenanceService({ inventory, details, logger }),
    instances,
  });

  const invoke = (
    name: string,
    input: JsonObject = {},
    credentials?: BackstageCredentials,
  ) => registry.invoke({ id: `test:${name}`, input, credentials });

  return { registry, proxmox, invoke, permissions, auditor, events };
}

/** A task that Proxmox reports as finished successfully. */
export function completedTask(
  proxmox: FakeProxmox,
  node: string,
  taskId: string,
) {
  return proxmox.on(
    'GET',
    `/nodes/${node}/tasks/${encodeURIComponent(taskId)}/status`,
    { data: { status: 'stopped', exitstatus: 'OK' } },
  );
}
