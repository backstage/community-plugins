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

import { parseProxmoxResourceRef } from '@backstage-community/plugin-proxmox-common';
import { proxmoxDocuments } from './documents';

const connection = { title: 'Homelab', host: 'pve.example.com:8006' };

describe('proxmoxDocuments', () => {
  const documents = proxmoxDocuments({
    connection,
    pagePath: '/proxmox',
    resources: [
      { type: 'node', node: 'pve1', status: 'online' },
      { type: 'node', node: 'pve2', status: 'offline' },
      {
        type: 'qemu',
        vmid: 101,
        name: 'web-01',
        node: 'pve1',
        status: 'running',
        tags: 'web;prod',
        pool: 'team-a',
      },
      {
        type: 'lxc',
        vmid: 201,
        name: 'cache-01',
        node: 'pve2',
        status: 'stopped',
      },
      { type: 'qemu', vmid: 900, name: 'debian-12', node: 'pve1', template: 1 },
      { type: 'qemu', vmid: 102, node: 'pve1' },
      // Nothing with a page of its own.
      { type: 'storage', node: 'pve1' },
      { type: 'sdn', node: 'pve1' },
      { type: 'qemu', node: 'pve1', name: 'no-id' },
    ],
  });
  const byTitle = (title: string) =>
    documents.find(document => document.title === title)!;

  it('describes the instance, its nodes and its guests, and nothing else', () => {
    expect(documents.map(document => [document.kind, document.title])).toEqual([
      ['instance', 'Homelab'],
      ['node', 'pve1'],
      ['node', 'pve2'],
      ['vm', 'web-01'],
      ['container', 'cache-01'],
      ['vm', 'debian-12'],
      // A guest without a name is called what it is.
      ['vm', 'Virtual machine 102'],
    ]);

    expect(byTitle('web-01')).toEqual({
      title: 'web-01',
      text: 'Virtual machine 101 on node pve1 of Homelab (pve.example.com:8006). Status: running. Tags: web, prod. Pool: team-a.',
      location: '/proxmox/instances/pve.example.com%3A8006/guests/101',
      kind: 'vm',
      instance: 'pve.example.com:8006',
      instanceTitle: 'Homelab',
      node: 'pve1',
      vmid: 101,
      status: 'running',
      tags: ['web', 'prod'],
      pool: 'team-a',
      template: false,
      authorization: { resourceRef: 'guest:pve.example.com:8006/101' },
    });
    expect(byTitle('cache-01')).toMatchObject({
      text: 'Container 201 on node pve2 of Homelab (pve.example.com:8006). Status: stopped.',
      location: '/proxmox/instances/pve.example.com%3A8006/guests/201',
      tags: [],
    });
    expect(byTitle('debian-12')).toMatchObject({
      text: 'Virtual machine template 900 on node pve1 of Homelab (pve.example.com:8006).',
      template: true,
    });
    expect(byTitle('pve2')).toEqual({
      title: 'pve2',
      text: 'Node of Homelab (pve.example.com:8006). Status: offline.',
      location: '/proxmox/instances/pve.example.com%3A8006/nodes/pve2',
      kind: 'node',
      instance: 'pve.example.com:8006',
      instanceTitle: 'Homelab',
      node: 'pve2',
      status: 'offline',
      authorization: { resourceRef: 'node:pve.example.com:8006/pve2' },
    });
    expect(byTitle('Homelab')).toEqual({
      title: 'Homelab',
      text: 'Proxmox VE instance pve.example.com:8006. Nodes: pve1, pve2.',
      location: '/proxmox/instances/pve.example.com%3A8006',
      kind: 'instance',
      instance: 'pve.example.com:8006',
      instanceTitle: 'Homelab',
      authorization: { resourceRef: 'instance:pve.example.com:8006' },
    });
  });

  it('names each resource the way the Proxmox backend resolves it', () => {
    expect(
      documents.map(document =>
        parseProxmoxResourceRef(document.authorization!.resourceRef),
      ),
    ).toEqual([
      { kind: 'instance', instance: connection.host },
      { kind: 'node', instance: connection.host, node: 'pve1' },
      { kind: 'node', instance: connection.host, node: 'pve2' },
      { kind: 'guest', instance: connection.host, vmid: 101 },
      { kind: 'guest', instance: connection.host, vmid: 201 },
      { kind: 'guest', instance: connection.host, vmid: 900 },
      { kind: 'guest', instance: connection.host, vmid: 102 },
    ]);
  });

  it('links below the configured path of the page', () => {
    const locations = proxmoxDocuments({
      connection,
      pagePath: '/infrastructure/proxmox',
      resources: [
        { type: 'node', node: 'pve1' },
        { type: 'lxc', vmid: 201, node: 'pve1' },
      ],
    }).map(document => document.location);

    expect(locations).toEqual([
      '/infrastructure/proxmox/instances/pve.example.com%3A8006',
      '/infrastructure/proxmox/instances/pve.example.com%3A8006/nodes/pve1',
      '/infrastructure/proxmox/instances/pve.example.com%3A8006/guests/201',
    ]);
  });
});
