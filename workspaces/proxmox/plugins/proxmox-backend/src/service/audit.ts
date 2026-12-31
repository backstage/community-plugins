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
  AuditorServiceEvent,
  BackstageCredentials,
  LoggerService,
} from '@backstage/backend-plugin-api';
import { NotAllowedError } from '@backstage/errors';
import { JsonObject } from '@backstage/types';
import express from 'express';

/** The audit events of the Proxmox plugin. */
export type ProxmoxAuditEventId =
  | 'guest-create'
  | 'guest-update'
  | 'guest-power'
  | 'guest-delete'
  | 'guest-migrate'
  | 'node-drain'
  | 'pool-create'
  | 'pool-update'
  | 'pool-delete'
  | 'guest-fetch'
  | 'guest-info-fetch'
  | 'inventory-fetch'
  | 'access-denied';

/**
 * A refusal that says which permission is missing, for the audit event of
 * the refusal to name it.
 */
export function notAllowed(message: string, permission: string) {
  return Object.assign(new NotAllowedError(message), { permission });
}

/** The permission a refusal is about, when it says. */
export function permissionOf(error: unknown): string | undefined {
  const permission = (error as { permission?: unknown } | undefined)
    ?.permission;
  return typeof permission === 'string' ? permission : undefined;
}

/** Whether something failed because the caller may not do it. */
export function isRefusal(error: unknown): error is Error {
  return (
    error instanceof Error &&
    (error.name === 'NotAllowedError' || permissionOf(error) !== undefined)
  );
}

/**
 * Who acts, for an event without a request to read it from: the user, or
 * the service that called.
 */
export function actorOf(credentials: BackstageCredentials): string {
  const principal = credentials.principal as {
    type?: string;
    userEntityRef?: string;
    subject?: string;
  };
  if (principal.userEntityRef) {
    return principal.userEntityRef;
  }
  return principal.subject ? `service:${principal.subject}` : 'unknown';
}

/** How many reads are remembered at most, to not record them again. */
const MAX_REMEMBERED = 10_000;

/**
 * Writes the audit events that more than one place writes: refusals of
 * reads, and the reads that an adopter asked to have recorded.
 *
 * An event of a read that cannot be written is logged and does not fail the
 * read.
 */
export class ProxmoxAudit {
  private readonly recorded = new Map<string, number>();

  constructor(
    private readonly options: {
      auditor: AuditorService;
      logger?: LoggerService;
      /** Whether sensitive reads are recorded; they are not by default. */
      reads?: boolean;
      /**
       * How long the same read of the same caller is not recorded again,
       * in milliseconds; five minutes by default, `0` records every read.
       */
      readsRepeatMs?: number;
      now?: () => number;
    },
  ) {}

  get auditor(): AuditorService {
    return this.options.auditor;
  }

  /** Records that a read was refused. Refusals are always recorded. */
  async refused(event: {
    error: Error;
    credentials?: BackstageCredentials;
    request?: express.Request;
    meta?: JsonObject;
  }): Promise<void> {
    const permission = permissionOf(event.error);
    await this.write(
      'access-denied',
      {
        ...(permission ? { permission } : {}),
        ...(event.credentials && !event.request
          ? { actor: actorOf(event.credentials) }
          : {}),
        ...event.meta,
      },
      event.request,
      created => created.fail({ error: event.error }),
    );
  }

  /**
   * Records a read of something sensitive, if reads are recorded at all and
   * the same caller has not read the same thing a moment ago.
   */
  async read(
    eventId: 'guest-fetch' | 'guest-info-fetch' | 'inventory-fetch',
    event: {
      credentials: BackstageCredentials;
      request?: express.Request;
      meta?: JsonObject;
    },
  ): Promise<void> {
    if (!this.options.reads) {
      return;
    }
    const actor = actorOf(event.credentials);
    const repeatMs = this.options.readsRepeatMs ?? 5 * 60_000;
    if (repeatMs > 0) {
      const now = (this.options.now ?? Date.now)();
      const key = JSON.stringify([actor, eventId, event.meta ?? {}]);
      const last = this.recorded.get(key);
      if (last !== undefined && now - last < repeatMs) {
        return;
      }
      this.remember(key, now, repeatMs);
    }
    await this.write(
      eventId,
      { ...(event.request ? {} : { actor }), ...event.meta },
      event.request,
      created => created.success(),
    );
  }

  private remember(key: string, now: number, repeatMs: number) {
    // Moved to the end, so that the oldest are the first.
    this.recorded.delete(key);
    this.recorded.set(key, now);
    if (this.recorded.size <= MAX_REMEMBERED) {
      return;
    }
    for (const [other, at] of this.recorded) {
      if (now - at < repeatMs && this.recorded.size <= MAX_REMEMBERED) {
        break;
      }
      this.recorded.delete(other);
    }
  }

  private async write(
    eventId: ProxmoxAuditEventId,
    meta: JsonObject,
    request: express.Request | undefined,
    settle: (event: AuditorServiceEvent) => Promise<void>,
  ) {
    try {
      const created = await this.options.auditor.createEvent({
        eventId,
        severityLevel: 'low',
        ...(request ? { request } : {}),
        meta,
      });
      await settle(created);
    } catch (error) {
      this.options.logger?.warn(
        `Could not write the audit event "${eventId}": ${error}`,
      );
    }
  }
}
