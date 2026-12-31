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
  PROXMOX_SEARCH_DOCUMENT_TYPE,
  ProxmoxSearchDocument,
  stringifyProxmoxResourceRef,
} from '@backstage-community/plugin-proxmox-common';
import { IndexableDocument } from '@backstage/plugin-search-common';

export { PROXMOX_SEARCH_DOCUMENT_TYPE };

/** A Proxmox search document with what the search backend adds to it. */
export type IndexableProxmoxDocument = ProxmoxSearchDocument &
  IndexableDocument;

/** An entry of the Proxmox `/cluster/resources` inventory. */
export type ProxmoxResource = {
  type: string;
  node?: string;
  vmid?: number;
  name?: string;
  status?: string;
  template?: number | boolean;
  tags?: string;
  pool?: string;
};

const GUEST_KINDS = {
  qemu: { kind: 'vm', label: 'Virtual machine' },
  lxc: { kind: 'container', label: 'Container' },
} as const;

/** Proxmox separates tags with semicolons, older versions also with commas. */
function parseTags(tags: string | undefined): string[] {
  return (tags ?? '')
    .split(/[;, ]+/)
    .map(tag => tag.trim())
    .filter(Boolean);
}

function sentences(...parts: Array<string | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

/**
 * The documents of one Proxmox instance: the instance itself, its nodes and
 * its guests. Storages and other resources have no page and are left out.
 */
export function proxmoxDocuments(options: {
  connection: { title: string; host: string };
  resources: ProxmoxResource[];
  pagePath: string;
}): IndexableProxmoxDocument[] {
  const { connection, resources, pagePath } = options;
  const instance = connection.host;
  const instancePath = `${pagePath}/instances/${encodeURIComponent(instance)}`;
  const where = `${connection.title} (${instance})`;
  const nodes = resources.filter(
    resource => resource.type === 'node' && resource.node,
  );
  const guests = resources.filter(
    resource =>
      resource.type in GUEST_KINDS &&
      resource.node &&
      Number.isInteger(resource.vmid),
  );

  const documents: IndexableProxmoxDocument[] = [
    {
      title: connection.title,
      text: sentences(
        `Proxmox VE instance ${instance}.`,
        nodes.length
          ? `Nodes: ${nodes.map(node => node.node).join(', ')}.`
          : undefined,
      ),
      location: instancePath,
      kind: 'instance',
      instance,
      instanceTitle: connection.title,
      authorization: {
        resourceRef: stringifyProxmoxResourceRef({
          kind: 'instance',
          instance,
        }),
      },
    },
  ];

  for (const resource of nodes) {
    const node = resource.node!;
    documents.push({
      title: node,
      text: sentences(
        `Node of ${where}.`,
        resource.status ? `Status: ${resource.status}.` : undefined,
      ),
      location: `${instancePath}/nodes/${encodeURIComponent(node)}`,
      kind: 'node',
      instance,
      instanceTitle: connection.title,
      node,
      status: resource.status,
      authorization: {
        resourceRef: stringifyProxmoxResourceRef({
          kind: 'node',
          instance,
          node,
        }),
      },
    });
  }

  for (const resource of guests) {
    const { kind, label } = GUEST_KINDS[resource.type as 'qemu' | 'lxc'];
    const vmid = resource.vmid!;
    const template = Boolean(resource.template);
    const tags = parseTags(resource.tags);
    const what = `${label}${template ? ' template' : ''} ${vmid}`;
    documents.push({
      title: resource.name || what,
      text: sentences(
        `${what} on node ${resource.node} of ${where}.`,
        resource.status ? `Status: ${resource.status}.` : undefined,
        tags.length ? `Tags: ${tags.join(', ')}.` : undefined,
        resource.pool ? `Pool: ${resource.pool}.` : undefined,
      ),
      location: `${instancePath}/guests/${vmid}`,
      kind,
      instance,
      instanceTitle: connection.title,
      node: resource.node,
      vmid,
      status: resource.status,
      tags,
      pool: resource.pool || undefined,
      template,
      authorization: {
        resourceRef: stringifyProxmoxResourceRef({
          kind: 'guest',
          instance,
          vmid,
        }),
      },
    });
  }

  return documents;
}
