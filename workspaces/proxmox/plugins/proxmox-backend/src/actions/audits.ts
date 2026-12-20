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
  AuditorServiceEventSeverityLevel,
  BackstageCredentials,
  LoggerService,
} from '@backstage/backend-plugin-api';
import { ActionsRegistryService } from '@backstage/backend-plugin-api/alpha';
import { JsonObject } from '@backstage/types';
import {
  actorOf,
  isRefusal,
  ProxmoxAudit,
  ProxmoxAuditEventId,
} from '../service/audit';

/** The audit event of an action that changes Proxmox. */
export type ProxmoxActionAudit = {
  eventId: ProxmoxAuditEventId;
  severityLevel: AuditorServiceEventSeverityLevel;
};

const audited = (
  eventId: ProxmoxAuditEventId,
  severityLevel: AuditorServiceEventSeverityLevel,
): ProxmoxActionAudit => ({ eventId, severityLevel });

/**
 * The audit event of every action that is not read-only, by the name of the
 * action without the plugin prefix. The severity follows what can be lost.
 */
export const PROXMOX_ACTION_AUDITS: Record<string, ProxmoxActionAudit> = {
  'create-vm': audited('guest-create', 'medium'),
  'clone-vm': audited('guest-create', 'medium'),
  'create-container': audited('guest-create', 'medium'),

  'update-vm-config': audited('guest-update', 'medium'),
  'update-container-config': audited('guest-update', 'medium'),

  // The event of the power API of the plugin.
  'set-vm-power-state': audited('guest-power', 'medium'),
  'set-container-power-state': audited('guest-power', 'medium'),

  'delete-vm': audited('guest-delete', 'high'),
  'delete-container': audited('guest-delete', 'high'),

  'migrate-vm': audited('guest-migrate', 'medium'),
  'migrate-container': audited('guest-migrate', 'medium'),
  'drain-node': audited('node-drain', 'high'),

  'create-pool': audited('pool-create', 'medium'),
  'update-pool': audited('pool-update', 'medium'),
  'delete-pool': audited('pool-delete', 'high'),
};

/** The reading actions whose reads can be recorded, and as what. */
const READS: Record<
  string,
  'guest-fetch' | 'guest-info-fetch' | 'inventory-fetch'
> = {
  'get-vm': 'guest-fetch',
  'get-container': 'guest-fetch',
  'wait-for-guest-addresses': 'guest-info-fetch',
  'list-guests': 'inventory-fetch',
};

/**
 * What of the input of an action identifies what it is about. Never the
 * input as a whole: a configuration can hold passwords and keys.
 */
const IDENTIFYING = [
  'connection',
  'node',
  'vmid',
  'sourceVmid',
  'newVmid',
  'name',
  'hostname',
  'pool',
  'poolid',
  'target',
  'targetNode',
  'state',
] as const;

/** The fields of an audit event that say who ran which action on what. */
export function actionAuditMeta(
  action: string,
  input: Record<string, unknown>,
  credentials: BackstageCredentials,
): JsonObject {
  const meta: JsonObject = {
    actionId: `proxmox:${action}`,
    actor: actorOf(credentials),
  };
  for (const name of IDENTIFYING) {
    const value = input[name];
    if (typeof value === 'string' || typeof value === 'number') {
      meta[name] = value;
    }
  }
  return meta;
}

/** The task an action reports, to find it in Proxmox. */
function taskOf(result: unknown): JsonObject {
  const taskId = (result as { output?: { taskId?: unknown } } | undefined)
    ?.output?.taskId;
  return typeof taskId === 'string' ? { taskId } : {};
}

/**
 * A registry that audits the actions registered through it:
 *
 * - an action that changes Proxmox writes its event, created before anything
 *   else happens and settled with how the action ended;
 * - a reading action that is refused writes a failed `access-denied` event;
 * - a reading action of something sensitive writes its event, if reads are
 *   recorded.
 *
 * `before` runs after the event of a change was created, so that a refusal
 * by it fails the event; `after` runs when the action ends, however it ends.
 * Without `audit` nothing is written.
 */
export function auditedRegistry(
  registry: ActionsRegistryService,
  options: {
    audit?: ProxmoxAudit;
    logger?: LoggerService;
    before?: (request: {
      action: string;
      input: Record<string, unknown>;
      credentials: BackstageCredentials;
    }) => Promise<void>;
    after?: () => void;
  },
): ActionsRegistryService {
  const { audit, logger, before, after } = options;
  return {
    register(action) {
      const change = PROXMOX_ACTION_AUDITS[action.name];
      registry.register({
        ...action,
        action: async context => {
          const input = context.input as Record<string, unknown>;
          const { credentials } = context;
          const meta = actionAuditMeta(action.name, input, credentials);
          // Without the event of a change, the change is not made.
          const event =
            change && audit
              ? await audit.auditor.createEvent({ ...change, meta })
              : undefined;
          try {
            await before?.({ action: action.name, input, credentials });
            const result = await action.action(context);
            // Proxmox has acted; a failure to say so changes nothing.
            await event
              ?.success({ meta: taskOf(result) })
              .catch(error =>
                logger?.warn(
                  `Could not complete the audit event of proxmox:${action.name}: ${error}`,
                ),
              );
            const read = READS[action.name];
            if (read) {
              await audit?.read(read, { credentials, meta });
            }
            return result;
          } catch (error) {
            if (event) {
              await event
                .fail({ error: error as Error })
                .catch(failure =>
                  logger?.warn(
                    `Could not complete the audit event of proxmox:${action.name}: ${failure}`,
                  ),
                );
            } else if (isRefusal(error)) {
              await audit?.refused({ error, credentials, meta });
            }
            throw error;
          } finally {
            after?.();
          }
        },
      });
    },
  };
}
