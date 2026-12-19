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

import { NotFoundError } from '@backstage/errors';
import {
  ProxmoxGuestInfo,
  ProxmoxGuestInfoUnavailable,
  ProxmoxGuestInterface,
} from '@backstage-community/plugin-proxmox-common';
import {
  isGuest,
  ProxmoxDetailsService,
  ProxmoxResource,
} from './ProxmoxDetailsService';

/** An interface as the QEMU guest agent reports it. */
type AgentInterface = {
  name?: string;
  'hardware-address'?: string;
  'ip-addresses'?: Array<{ 'ip-address'?: string; prefix?: number }>;
};

/** An interface of a container; newer Proxmox versions list every address. */
type ContainerInterface = AgentInterface & {
  hwaddr?: string;
  inet?: string;
  inet6?: string;
};

const isLoopbackAddress = (address: string) =>
  address.startsWith('127.') || /^::1(\/|$)/.test(address);

const isLoopbackInterface = (name: string) =>
  name === 'lo' || /^Loopback Pseudo-Interface/i.test(name);

export function toInterfaces(
  reported: ContainerInterface[] | undefined,
): ProxmoxGuestInterface[] {
  return (Array.isArray(reported) ? reported : [])
    .filter(item => item?.name && !isLoopbackInterface(item.name))
    .map(item => {
      const listed = (item['ip-addresses'] ?? [])
        .filter(entry => entry['ip-address'])
        .map(entry =>
          entry.prefix === undefined
            ? entry['ip-address']!
            : `${entry['ip-address']}/${entry.prefix}`,
        );
      const addresses = listed.length
        ? listed
        : [item.inet, item.inet6].filter((a): a is string => Boolean(a));
      const macAddress = item['hardware-address'] ?? item.hwaddr;
      return {
        name: item.name!,
        ...(macAddress ? { macAddress } : {}),
        addresses: addresses.filter(address => !isLoopbackAddress(address)),
      };
    });
}

/** The agent is enabled by `agent: 1` or `agent: enabled=1,…`. */
function agentEnabled(setting: unknown): boolean {
  const value = String(setting ?? '');
  return /^1(,|$)/.test(value) || /(^|,)enabled=1(,|$)/.test(value);
}

/**
 * Whether Proxmox says that the agent did not answer: "QEMU guest agent is
 * not running", or a command to it that timed out. Only what Proxmox says
 * counts, not the path of the request, which names the agent as well.
 */
function isSilentAgent(error: unknown): boolean {
  const { name, message } = (error ?? {}) as Partial<Error>;
  const said = String(message ?? '')
    .split(/\(HTTP \d+\): /)
    .pop()!;
  return name === 'Error' && /guest agent|got timeout/i.test(said);
}

const isNotAllowed = (error: unknown) =>
  (error as Error | undefined)?.name === 'NotAllowedError';

/**
 * Reads what a guest reports from the inside. Kept apart from the details,
 * because asking the QEMU guest agent takes as long as the guest takes to
 * answer.
 */
export class ProxmoxGuestInfoService {
  constructor(private readonly options: { details: ProxmoxDetailsService }) {}

  async getGuestInfo(
    target: { instance?: string; vmid: number },
    options?: { fromAnnotations?: boolean },
  ): Promise<ProxmoxGuestInfo> {
    const { client, connection } = await this.options.details.connect(
      target.instance,
      options,
    );
    const resources =
      (await client.get<ProxmoxResource[]>('/cluster/resources', {
        type: 'vm',
      })) ?? [];
    const resource = resources.find(r => isGuest(r) && r.vmid === target.vmid);
    if (!resource || !resource.node) {
      throw new NotFoundError(
        `Proxmox connection "${connection.title}" has no virtual machine or container with the id ${target.vmid}`,
      );
    }

    const isContainer = resource.type === 'lxc';
    const label = `${resource.name ?? target.vmid} (${target.vmid})`;
    const info: ProxmoxGuestInfo = {
      type: isContainer ? 'container' : 'vm',
      vmid: target.vmid,
      ...(resource.name ? { name: resource.name } : {}),
      interfaces: [],
    };
    const unavailable = (
      reason: ProxmoxGuestInfoUnavailable['reason'],
      message: string,
    ): ProxmoxGuestInfo => ({ ...info, unavailable: { reason, message } });
    const notPermitted = () =>
      unavailable(
        'not-permitted',
        isContainer
          ? `The Proxmox connection "${connection.title}" is not permitted to read the network interfaces of ${label}; it needs the privilege VM.Audit`
          : `The Proxmox connection "${connection.title}" is not permitted to ask the QEMU guest agent of ${label}; it needs the privilege VM.GuestAgent.Audit (VM.Monitor before Proxmox VE 9)`,
      );

    if (resource.status !== 'running' || resource.template) {
      return unavailable(
        'stopped',
        `${label} is not running, so its addresses are not known`,
      );
    }

    const path = `/nodes/${encodeURIComponent(resource.node)}/${
      resource.type
    }/${target.vmid}`;

    if (isContainer) {
      try {
        return {
          ...info,
          interfaces: toInterfaces(
            await client.get<ContainerInterface[]>(`${path}/interfaces`),
          ),
        };
      } catch (error) {
        if (isNotAllowed(error)) {
          return notPermitted();
        }
        throw error;
      }
    }

    const config = await client.get<Record<string, unknown>>(`${path}/config`);
    if (!agentEnabled(config?.agent)) {
      return unavailable(
        'agent-disabled',
        `The QEMU guest agent is not enabled for ${label}. Enable it in the options of the virtual machine and install it in the guest to see its addresses here`,
      );
    }

    const ask = <T>(command: string) =>
      client.get<{ result?: T }>(`${path}/agent/${command}`);
    const [interfaces, os, host] = await Promise.allSettled([
      ask<AgentInterface[]>('network-get-interfaces'),
      ask<Record<string, string>>('get-osinfo'),
      ask<{ 'host-name'?: string }>('get-host-name'),
    ]);

    if (interfaces.status === 'rejected') {
      if (isNotAllowed(interfaces.reason)) {
        return notPermitted();
      }
      // Proxmox answers for an agent that is silent with a plain error.
      if (isSilentAgent(interfaces.reason)) {
        return unavailable(
          'agent-unreachable',
          `The QEMU guest agent of ${label} does not answer. It has to be installed and running inside the virtual machine`,
        );
      }
      throw interfaces.reason;
    }

    const osInfo = os.status === 'fulfilled' ? os.value?.result : undefined;
    const osLabel =
      osInfo?.['pretty-name'] ||
      [osInfo?.name, osInfo?.version].filter(Boolean).join(' ');
    const hostname =
      host.status === 'fulfilled' ? host.value?.result?.['host-name'] : '';
    return {
      ...info,
      interfaces: toInterfaces(interfaces.value?.result),
      ...(hostname ? { hostname } : {}),
      ...(osLabel ? { os: osLabel } : {}),
      ...(osInfo?.['kernel-release']
        ? { kernel: osInfo['kernel-release'] }
        : {}),
    };
  }
}
