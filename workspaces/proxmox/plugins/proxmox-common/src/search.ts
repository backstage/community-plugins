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
 * The type of the search documents that describe Proxmox resources.
 *
 * @public
 */
export const PROXMOX_SEARCH_DOCUMENT_TYPE = 'proxmox';

/**
 * A Proxmox resource as Backstage search indexes it: an instance, a node, a
 * virtual machine or a container.
 *
 * @public
 */
export interface ProxmoxSearchDocument {
  /** Name of the resource; for an instance the title of its connection. */
  title: string;
  /** The facts below as a sentence, so that the resource is found by them. */
  text: string;
  /** Path of the page of the resource on the Proxmox page. */
  location: string;
  /** What the document describes. */
  kind: 'instance' | 'node' | 'vm' | 'container';
  /** Host and port of the Proxmox instance. */
  instance: string;
  /** Title of the connection of the instance. */
  instanceTitle: string;
  /** Node the guest is on; for a node its own name. */
  node?: string;
  /** Id of the guest. */
  vmid?: number;
  /** For a guest `running`, `stopped`…; for a node `online`, `offline`…. */
  status?: string;
  /** Tags of the guest. */
  tags?: string[];
  /** Resource pool of the guest. */
  pool?: string;
  /** Whether the guest is a template. */
  template?: boolean;
}
