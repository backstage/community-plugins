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

import { AuthService, LoggerService } from '@backstage/backend-plugin-api';
import { NotificationService } from '@backstage/plugin-notifications-node';
import { ProxmoxInventory } from '@backstage-community/plugin-proxmox-common';
import { ProxmoxInventoryService } from './ProxmoxInventoryService';
import { ProxmoxReportService } from './ProxmoxReportService';

/** How many guests a notification names before it counts the rest. */
const NAMED_GUESTS = 5;

/** What the Proxmox page is mounted at, as far as links are concerned. */
const PAGE = '/proxmox';

/** What `proxmox:drain-node` is about to do. */
export type ProxmoxDrainEvent = {
  /** Host and port of the instance. */
  instance: string;
  connectionTitle: string;
  /** The node that is emptied. */
  node: string;
  /** The guests that are about to move. */
  guests: Array<{ vmid: number; name?: string }>;
};

/** What a run of the notifier did. */
export type ProxmoxNotifyResult = {
  /** Owners that were sent a notification. */
  notified: number;
  /** Owners that could not be told. */
  failed: number;
  /** Guests that nobody was told about, as nobody owns them. */
  unowned: number;
};

type Guest = { vmid: number; name?: string; connectionTitle: string };

type Message = {
  title: string;
  description: string;
  link: string;
  severity: 'high' | 'normal';
  topic: string;
  /** Renewed by the next notification with the same scope. */
  scope: string;
};

/** "web-01 (100 on Homelab), db-01 (101 on Homelab) and 3 more". */
function list(guests: Guest[]): string {
  const named = guests
    .slice(0, NAMED_GUESTS)
    .map(
      guest =>
        `${guest.name ?? 'Guest'} (${guest.vmid} on ${guest.connectionTitle})`,
    );
  const more = guests.length - named.length;
  if (more > 0) {
    return `${named.join(', ')} and ${more} more`;
  }
  return named.length > 1
    ? `${named.slice(0, -1).join(', ')} and ${named[named.length - 1]}`
    : named.join('');
}

const count = (guests: Guest[]) =>
  `${guests.length} Proxmox guest${guests.length === 1 ? '' : 's'}`;

/** As the catalog shows references: without the default namespace. */
const label = (owner: string) => owner.replace(':default/', ':');

/**
 * Tells the owners of Proxmox guests, through Backstage notifications, what
 * happens to their guests. Who owns a guest is what the inventory says: the
 * owners of the catalog entities that refer to it.
 */
export class ProxmoxOwnerNotifier {
  constructor(
    private readonly options: {
      inventory: ProxmoxInventoryService;
      reports: ProxmoxReportService;
      notifications: NotificationService;
      auth: AuthService;
      logger: LoggerService;
      /** Who is told about guests that nobody owns; nobody when left out. */
      fallbackOwner?: string;
    },
  ) {}

  /**
   * Tells every owner which of their guests have no recent backup. Meant to
   * run on a schedule: a later notification renews the earlier one.
   */
  async notifyStaleBackups(): Promise<ProxmoxNotifyResult> {
    const credentials = await this.options.auth.getOwnServiceCredentials();
    // The report reads the inventory; its filter hands it over, so that the
    // owners do not take a second read.
    let inventory: ProxmoxInventory | undefined;
    const report = await this.options.reports.getReport(credentials, {
      filter: everything => {
        inventory = everything;
        return everything;
      },
    });
    const stale = new Set(
      report.findings
        .filter(finding => finding.kind === 'stale-backup' && finding.guest)
        .map(finding => `${finding.instance}/${finding.guest!.vmid}`),
    );
    const guests = (inventory?.guests ?? []).filter(guest =>
      stale.has(`${guest.instance}/${guest.vmid}`),
    );

    return this.send(guests, (owner, own, fallback) => ({
      title: fallback
        ? `${count(own)} that nobody owns ${
            own.length === 1 ? 'has' : 'have'
          } no recent backup`
        : `${count(own)} owned by ${label(owner)} ${
            own.length === 1 ? 'has' : 'have'
          } no recent backup`,
      description: `${list(
        own,
      )}. Without a recent backup a guest cannot be restored to how it was.`,
      link: fallback ? `${PAGE}/reports` : `${PAGE}/guests?owner=mine`,
      severity: 'high',
      topic: 'Proxmox backups',
      scope: `proxmox:stale-backup:${owner}`,
    }));
  }

  /** Tells the owners of the guests of a node that these are about to move. */
  async notifyDrain(event: ProxmoxDrainEvent): Promise<ProxmoxNotifyResult> {
    if (event.guests.length === 0) {
      return { notified: 0, failed: 0, unowned: 0 };
    }
    const credentials = await this.options.auth.getOwnServiceCredentials();
    const inventory = await this.options.inventory.getInventory(credentials);
    const moving = new Set(event.guests.map(guest => guest.vmid));
    const guests = inventory.guests.filter(
      guest => guest.instance === event.instance && moving.has(guest.vmid),
    );
    // A guest the inventory does not list has no owner to tell.
    const unlisted = event.guests.length - guests.length;

    const result = await this.send(guests, (owner, own, fallback) => ({
      title: `Proxmox node ${event.node} of ${event.connectionTitle} is being emptied`,
      description: `${list(own)}${
        fallback ? ', which nobody owns,' : ` of ${label(owner)}`
      } ${
        own.length === 1 ? 'is' : 'are'
      } moved to another node. Virtual machines keep running; running containers are restarted.`,
      link: fallback
        ? `${PAGE}/instances/${encodeURIComponent(
            event.instance,
          )}/nodes/${encodeURIComponent(event.node)}`
        : `${PAGE}/guests?owner=mine`,
      severity: 'normal',
      topic: 'Proxmox maintenance',
      scope: `proxmox:drain:${event.instance}/${event.node}:${owner}`,
    }));
    return { ...result, unowned: result.unowned + unlisted };
  }

  /** One notification per owner, about the guests that owner owns. */
  private async send(
    guests: Array<Guest & { ownerRefs?: string[] }>,
    message: (owner: string, own: Guest[], fallback: boolean) => Message,
  ): Promise<ProxmoxNotifyResult> {
    const { fallbackOwner, notifications, logger } = this.options;
    const byOwner = new Map<string, Guest[]>();
    const unowned: Guest[] = [];
    for (const guest of guests) {
      const owners = guest.ownerRefs ?? [];
      if (owners.length === 0) {
        unowned.push(guest);
      }
      for (const owner of owners) {
        byOwner.set(owner, [...(byOwner.get(owner) ?? []), guest]);
      }
    }

    const result: ProxmoxNotifyResult = { notified: 0, failed: 0, unowned: 0 };
    const tell = async (owner: string, own: Guest[], fallback: boolean) => {
      try {
        await notifications.send({
          recipients: { type: 'entity', entityRef: owner },
          payload: message(owner, own, fallback),
        });
        result.notified += 1;
      } catch (error) {
        result.failed += 1;
        logger.warn(
          `Could not notify ${owner} about ${count(own)}: ${
            error instanceof Error ? error.message : error
          }`,
        );
      }
    };

    for (const owner of [...byOwner.keys()].sort()) {
      await tell(owner, byOwner.get(owner)!, false);
    }
    if (unowned.length > 0) {
      if (fallbackOwner) {
        await tell(fallbackOwner, unowned, true);
      } else {
        result.unowned = unowned.length;
      }
    }
    return result;
  }
}
