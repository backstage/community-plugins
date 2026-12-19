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

import { Entity } from '@backstage/catalog-model';
import { indexEntityLinks, NO_ENTITY_LINKS } from './entityLinks';

const entity = (
  kind: string,
  name: string,
  annotations?: Record<string, string>,
): Entity => ({
  apiVersion: 'backstage.io/v1alpha1',
  kind,
  metadata: { name, annotations },
});

const HOMELAB = { title: 'Homelab', host: 'pve.example.com:8006' };
const OFFICE = { title: 'Office', host: 'office.example.com:8006' };

const entities = [
  entity('Resource', 'ingested-100', {
    'proxmox.com/instance': 'pve.example.com:8006',
    'proxmox.com/node': 'pve1',
    'proxmox.com/vmid': '100',
  }),
  entity('Component', 'shop', {
    'proxmox.com/instance': 'homelab',
    'proxmox.com/vmid': '100',
  }),
  entity('Resource', 'ingested-pve1', {
    'proxmox.com/instance': 'PVE.example.com:8006',
    'proxmox.com/node': 'pve1',
  }),
  entity('Resource', 'ingested-instance', {
    'proxmox.com/instance': 'pve.example.com:8006',
  }),
  entity('Component', 'no-instance', { 'proxmox.com/vmid': '100' }),
  entity('Resource', 'rack', { 'proxmox.com/node': 'pve1' }),
  entity('Component', 'office-app', {
    'proxmox.com/instance': 'Office',
    'proxmox.com/vmid': '100',
  }),
  entity('Component', 'elsewhere', {
    'proxmox.com/instance': 'other.example.com:8006',
    'proxmox.com/vmid': '100',
  }),
  entity('Component', 'broken', { 'proxmox.com/vmid': 'abc' }),
  entity('Component', 'unrelated', { 'backstage.io/techdocs-ref': 'dir:.' }),
  entity('Component', 'bare'),
];

const guest = (
  vmid: number,
  options?: { tags?: string[]; pool?: string; template?: boolean },
) => ({ vmid, tags: [], template: false, ...options });

describe('indexEntityLinks', () => {
  it('matches entities to instances, nodes and guests with one connection', () => {
    const links = indexEntityLinks(entities, [HOMELAB]);

    // Ingested and hand-annotated, by host or by title; the entity without
    // an instance belongs to the only connection.
    expect(links.forGuest(HOMELAB.host, guest(100))).toEqual([
      'component:default/no-instance',
      'component:default/shop',
      'resource:default/ingested-100',
    ]);
    // A guest id wins over the node annotation next to it.
    expect(links.forNode(HOMELAB.host, 'pve1')).toEqual([
      'resource:default/ingested-pve1',
      'resource:default/rack',
    ]);
    expect(links.forInstance(HOMELAB.host)).toEqual([
      'resource:default/ingested-instance',
    ]);

    expect(links.forGuest(HOMELAB.host, guest(101))).toEqual([]);
    expect(links.forNode(HOMELAB.host, 'pve2')).toEqual([]);
    expect(links.forGuest(OFFICE.host, guest(100))).toEqual([]);
    expect(links.forInstance('other.example.com:8006')).toEqual([]);
  });

  it('leaves entities without an instance unmatched when there are several connections', () => {
    const links = indexEntityLinks(entities, [HOMELAB, OFFICE]);

    expect(links.forGuest(HOMELAB.host, guest(100))).toEqual([
      'component:default/shop',
      'resource:default/ingested-100',
    ]);
    expect(links.forNode(HOMELAB.host, 'pve1')).toEqual([
      'resource:default/ingested-pve1',
    ]);
    expect(links.forGuest(OFFICE.host, guest(100))).toEqual([
      'component:default/office-app',
    ]);
    expect(links.forInstance(OFFICE.host)).toEqual([]);
  });

  it('finds nothing without entities or connections', () => {
    expect(
      indexEntityLinks([], [HOMELAB]).forGuest(HOMELAB.host, guest(100)),
    ).toEqual([]);
    expect(
      indexEntityLinks(entities, []).forGuest(HOMELAB.host, guest(100)),
    ).toEqual([]);
    expect(NO_ENTITY_LINKS.forInstance(HOMELAB.host)).toEqual([]);
    expect(NO_ENTITY_LINKS.forNode(HOMELAB.host, 'pve1')).toEqual([]);
    expect(NO_ENTITY_LINKS.forGuest(HOMELAB.host, guest(100))).toEqual([]);
  });

  it('links guests to the entities whose list or selector includes them', () => {
    const links = indexEntityLinks(
      [
        entity('Component', 'shop', { 'proxmox.com/vmid': '100' }),
        entity('Component', 'pair', { 'proxmox.com/vmid': '100, 101' }),
        entity('Component', 'tagged', { 'proxmox.com/tag': 'web, db' }),
        entity('System', 'production', { 'proxmox.com/pool': 'prod' }),
        entity('Component', 'prod-web', {
          'proxmox.com/tag': 'web',
          'proxmox.com/pool': 'prod',
        }),
        entity('Component', 'office-web', {
          'proxmox.com/instance': 'Office',
          'proxmox.com/tag': 'web',
        }),
      ],
      [HOMELAB],
    );

    expect(
      links.forGuest(HOMELAB.host, guest(100, { tags: ['Web'], pool: 'prod' })),
    ).toEqual([
      'component:default/pair',
      'component:default/prod-web',
      'component:default/shop',
      'component:default/tagged',
      'system:default/production',
    ]);
    expect(links.forGuest(HOMELAB.host, guest(101, { tags: ['db'] }))).toEqual([
      'component:default/pair',
      'component:default/tagged',
    ]);
    // Selectors leave templates out, lists do not.
    expect(
      links.forGuest(
        HOMELAB.host,
        guest(101, { tags: ['web'], pool: 'prod', template: true }),
      ),
    ).toEqual(['component:default/pair']);
    expect(links.forGuest(HOMELAB.host, guest(102))).toEqual([]);
    // A group belongs to one instance, and is no node or instance entity.
    expect(links.forGuest(OFFICE.host, guest(100, { tags: ['web'] }))).toEqual(
      [],
    );
    expect(links.forInstance(HOMELAB.host)).toEqual([]);
  });
});
