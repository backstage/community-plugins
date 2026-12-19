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

/**
 * Names the Proxmox instance an entity belongs to, by the host and port of
 * its connection, for example `pve.example.com:8006`. The title of the
 * connection is accepted as well. May be left out when only one connection is
 * configured.
 *
 * @public
 */
export const PROXMOX_INSTANCE_ANNOTATION = 'proxmox.com/instance';

/**
 * Names a Proxmox node. On its own it makes an entity refer to that node; next
 * to {@link PROXMOX_VMID_ANNOTATION} it is informational only.
 *
 * @public
 */
export const PROXMOX_NODE_ANNOTATION = 'proxmox.com/node';

/**
 * The numeric id of a virtual machine or container, which makes an entity
 * refer to that guest. Several ids separated by commas make the entity refer
 * to all of these guests, a guest group.
 *
 * @public
 */
export const PROXMOX_VMID_ANNOTATION = 'proxmox.com/vmid';

/**
 * One or several Proxmox tags, separated by commas. Without
 * {@link PROXMOX_VMID_ANNOTATION} it makes an entity refer to every virtual
 * machine and container that has at least one of the tags.
 *
 * @public
 */
export const PROXMOX_TAG_ANNOTATION = 'proxmox.com/tag';

/**
 * The name of a Proxmox resource pool. Without
 * {@link PROXMOX_VMID_ANNOTATION} it makes an entity refer to every virtual
 * machine and container of that pool.
 *
 * @public
 */
export const PROXMOX_POOL_ANNOTATION = 'proxmox.com/pool';
