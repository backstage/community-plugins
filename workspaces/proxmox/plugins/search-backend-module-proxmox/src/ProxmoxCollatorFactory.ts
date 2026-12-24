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

import { LoggerService } from '@backstage/backend-plugin-api';
import { proxmoxInventoryReadPermission } from '@backstage-community/plugin-proxmox-common';
import { ProxmoxClient } from '@backstage-community/plugin-proxmox-node';
import { DocumentCollatorFactory } from '@backstage/plugin-search-common';
import { Readable } from 'stream';
import {
  IndexableProxmoxDocument,
  PROXMOX_SEARCH_DOCUMENT_TYPE,
  proxmoxDocuments,
  ProxmoxResource,
} from './documents';

/** A connection to index, with the client that reads it. */
export type ProxmoxCollatorSource = {
  title: string;
  client: ProxmoxClient;
};

/**
 * Produces the search documents of the Proxmox instances. The search backend
 * shows a document only to users who may read the resource it names.
 */
export class ProxmoxCollatorFactory implements DocumentCollatorFactory {
  readonly type = PROXMOX_SEARCH_DOCUMENT_TYPE;
  readonly visibilityPermission = proxmoxInventoryReadPermission;

  constructor(
    private readonly options: {
      sources: ProxmoxCollatorSource[];
      pagePath: string;
      logger: LoggerService;
    },
  ) {}

  async getCollator(): Promise<Readable> {
    return Readable.from(this.execute());
  }

  private async *execute(): AsyncGenerator<IndexableProxmoxDocument> {
    const { sources, pagePath, logger } = this.options;
    const failures: string[] = [];
    let count = 0;

    for (const { title, client } of sources) {
      let resources: ProxmoxResource[];
      try {
        resources =
          (await client.get<ProxmoxResource[]>('/cluster/resources')) ?? [];
      } catch (error) {
        const failure = client.redact(
          `Proxmox connection "${title}": ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
        failures.push(failure);
        logger.warn(`Failed to index ${failure}`);
        continue;
      }
      const documents = proxmoxDocuments({
        connection: { title, host: client.instance },
        resources,
        pagePath,
      });
      count += documents.length;
      yield* documents;
    }

    // Ending without documents would empty the index. Failing instead makes
    // the search backend keep what it has until the next run.
    if (failures.length === sources.length && sources.length > 0) {
      throw new Error(
        `No Proxmox connection could be indexed. ${failures.join('; ')}`,
      );
    }
    logger.debug(
      `Indexed ${count} Proxmox document(s) from ${
        sources.length - failures.length
      } of ${sources.length} connection(s)`,
    );
  }
}
