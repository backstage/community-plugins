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

import { isResourcePermission } from '@backstage/plugin-permission-common';
import {
  parseProxmoxResourceRef,
  PROXMOX_RESOURCE_TYPE,
  proxmoxPermissions,
  ProxmoxResourceRef,
  stringifyProxmoxResourceRef,
} from './permissions';

describe('Proxmox permissions', () => {
  it('are resource permissions of one type', () => {
    expect(proxmoxPermissions.map(permission => permission.name)).toEqual([
      'proxmox.inventory.read',
      'proxmox.entity.read',
      'proxmox.usage.read',
      'proxmox.guest.info.read',
      'proxmox.guest.protection.read',
      'proxmox.health.read',
      'proxmox.task.read',
      'proxmox.report.read',
      'proxmox.capacity.read',
      'proxmox.maintenance.read',
      'proxmox.guest.power',
      'proxmox.guest.create',
      'proxmox.guest.update',
      'proxmox.guest.delete',
      'proxmox.guest.migrate',
      'proxmox.pool.manage',
    ]);
    for (const permission of proxmoxPermissions) {
      expect(isResourcePermission(permission, PROXMOX_RESOURCE_TYPE)).toBe(
        true,
      );
    }
  });

  it('writes and reads resource references', () => {
    const refs: Array<[ProxmoxResourceRef, string]> = [
      [
        { kind: 'instance', instance: 'pve.example.com:8006' },
        'instance:pve.example.com:8006',
      ],
      [
        { kind: 'node', instance: 'pve.example.com:8006', node: 'pve1' },
        'node:pve.example.com:8006/pve1',
      ],
      [
        { kind: 'guest', instance: '[fd00::1]:8006', vmid: 101 },
        'guest:[fd00::1]:8006/101',
      ],
    ];
    for (const [ref, text] of refs) {
      expect(stringifyProxmoxResourceRef(ref)).toBe(text);
      expect(parseProxmoxResourceRef(text)).toEqual(ref);
    }

    for (const text of [
      '',
      'guest',
      'guest:',
      'guest:pve.example.com:8006',
      'guest:pve.example.com:8006/',
      'guest:pve.example.com:8006/web',
      'guest:pve.example.com:8006/0101',
      'guest:/101',
      'guest:a/b/101',
      'node:pve.example.com:8006',
      'instance:pve.example.com:8006/pve1',
      'storage:pve.example.com:8006/local',
      'component:default/shop',
    ]) {
      expect(parseProxmoxResourceRef(text)).toBeUndefined();
    }
  });
});
