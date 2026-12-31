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
  LoggerService,
  SchedulerServiceTaskRunner,
} from '@backstage/backend-plugin-api';
import {
  EntityProvider,
  EntityProviderConnection,
} from '@backstage/plugin-catalog-node';
import { ProxmoxClient } from '@backstage-community/plugin-proxmox-node';
import {
  guestsToDescribe,
  ProxmoxEntityOptions,
  proxmoxEntities,
  proxmoxInstanceId,
  ProxmoxResource,
} from './entities';

/**
 * Ingests the inventory of one Proxmox connection.
 *
 * There is one provider per connection, each applying a full mutation. A full
 * mutation only replaces what the same provider emitted before, so an instance
 * that cannot be read keeps its entities while the others are refreshed.
 */
/** Guest configurations are read this many at a time. */
const DESCRIPTION_CONCURRENCY = 6;

export class ProxmoxEntityProvider implements EntityProvider {
  private connection?: EntityProviderConnection;
  private readonly instanceId: string;

  constructor(
    private readonly options: {
      connection: { title: string; baseUrl: string };
      client: Pick<ProxmoxClient, 'get' | 'redact'>;
      entityOptions: ProxmoxEntityOptions;
      logger: LoggerService;
      taskRunner: SchedulerServiceTaskRunner;
    },
  ) {
    this.instanceId = proxmoxInstanceId(options.connection);
  }

  getProviderName(): string {
    return `proxmox:${this.instanceId}`;
  }

  async connect(connection: EntityProviderConnection): Promise<void> {
    this.connection = connection;
    await this.options.taskRunner.run({
      id: `proxmox-provider:${this.instanceId}:refresh`,
      fn: () => this.refresh(),
    });
  }

  /** Reads the inventory and replaces this connection's entities with it. */
  async refresh(): Promise<void> {
    const { connection, client, entityOptions, logger } = this.options;
    if (!this.connection) {
      throw new Error(`${this.getProviderName()} is not connected`);
    }

    try {
      const resources =
        (await client.get<ProxmoxResource[]>('/cluster/resources')) ?? [];
      const entities = proxmoxEntities({
        connection,
        resources,
        options: entityOptions,
        descriptions: await this.readDescriptions(resources),
      });

      await this.connection.applyMutation({
        type: 'full',
        entities: entities.map(entity => ({
          entity,
          locationKey: this.getProviderName(),
        })),
      });

      const count = (type: string) =>
        entities.filter(entity => entity.spec.type === type).length;
      logger.debug(
        `Ingested ${entities.length} entities from Proxmox connection "${
          connection.title
        }": ${count('proxmox-instance')} instance(s), ${count(
          'proxmox-node',
        )} node(s), ${count('proxmox-vm')} VM(s), ${count(
          'proxmox-container',
        )} container(s)`,
      );
    } catch (error) {
      // Not rethrown: the previously ingested entities stay as they are and
      // the next scheduled run tries again.
      logger.error(
        client.redact(
          `Failed to refresh the catalog entities of Proxmox connection "${
            connection.title
          }": ${error instanceof Error ? error.message : String(error)}`,
        ),
      );
    }
  }

  /**
   * The descriptions of the guests whose owner may be written there, by
   * guest id. Read a few at a time; one that cannot be read is left out,
   * and that guest gets its owner from elsewhere.
   */
  private async readDescriptions(
    resources: ProxmoxResource[],
  ): Promise<Map<number, string>> {
    const { client, entityOptions, logger } = this.options;
    const descriptions = new Map<number, string>();
    const queue = guestsToDescribe(resources, entityOptions);

    const worker = async () => {
      for (let guest = queue.shift(); guest; guest = queue.shift()) {
        try {
          const config = await client.get<{ description?: string }>(
            `/nodes/${encodeURIComponent(guest.node)}/${guest.type}/${
              guest.vmid
            }/config`,
          );
          if (config?.description) {
            descriptions.set(guest.vmid, config.description);
          }
        } catch (error) {
          logger.debug(
            client.redact(
              `Could not read the description of Proxmox guest ${
                guest.vmid
              }, so it does not decide its owner: ${
                error instanceof Error ? error.message : String(error)
              }`,
            ),
          );
        }
      }
    };
    await Promise.all(
      Array.from(
        { length: Math.min(DESCRIPTION_CONCURRENCY, queue.length) },
        worker,
      ),
    );
    return descriptions;
  }
}
