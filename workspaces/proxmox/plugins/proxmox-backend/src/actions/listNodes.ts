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
import {
  clientFor,
  connectionField,
  connectionOutputField,
  ProxmoxActionDeps,
} from './helpers';

type NodeEntry = {
  node: string;
  status?: string;
  cpu?: number;
  maxcpu?: number;
  mem?: number;
  maxmem?: number;
  uptime?: number;
};

export function registerListNodes(
  actionsRegistry: ActionsRegistryService,
  deps: ProxmoxActionDeps,
) {
  actionsRegistry.register({
    name: 'list-nodes',
    title: 'List Proxmox Nodes',
    description:
      'Lists the nodes of a Proxmox VE cluster with their status and resource usage.',
    attributes: { readOnly: true, idempotent: true, destructive: false },
    schema: {
      input: z => z.object({ ...connectionField(z) }),
      output: z =>
        z.object({
          ...connectionOutputField(z),
          nodes: z.array(
            z.object({
              node: z.string().describe('Name of the node'),
              status: z.string().describe('Node status, for example "online"'),
              cpu: z
                .number()
                .optional()
                .describe('Current CPU usage as a fraction'),
              maxcpu: z.number().optional().describe('Number of CPUs'),
              mem: z.number().optional().describe('Used memory in bytes'),
              maxmem: z.number().optional().describe('Total memory in bytes'),
              uptime: z.number().optional().describe('Uptime in seconds'),
            }),
          ),
        }),
    },
    action: async ({ input }) => {
      const client = await clientFor(deps, input.connection);
      const nodes = (await client.get<NodeEntry[]>('/nodes')) ?? [];
      return {
        output: {
          connectionTitle: client.connectionTitle,
          nodes: nodes.map(node => ({
            node: node.node,
            status: node.status ?? 'unknown',
            cpu: node.cpu,
            maxcpu: node.maxcpu,
            mem: node.mem,
            maxmem: node.maxmem,
            uptime: node.uptime,
          })),
        },
      };
    },
  });
}
