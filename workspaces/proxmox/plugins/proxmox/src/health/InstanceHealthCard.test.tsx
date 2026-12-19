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

import { renderInTestApp } from '@backstage/frontend-test-utils';
import { screen } from '@testing-library/react';
import {
  healthyCluster,
  standaloneHealth,
  troubledCluster,
} from '../__fixtures__/health';
import { InstanceHealthCard } from './InstanceHealthCard';

const fetchHealth = jest.fn();

/** The rows of the card: what each label says. */
const rows = () =>
  Object.fromEntries(
    Array.from(document.querySelectorAll('dt')).map(label => [
      label.textContent,
      Array.from(
        label.closest('div')!.nextElementSibling!.querySelectorAll('.bui-Text'),
        line => line.textContent,
      ).join(' | ') || label.closest('div')!.nextElementSibling!.textContent,
    ]),
  );

describe('InstanceHealthCard', () => {
  beforeEach(() => {
    fetchHealth.mockReset();
  });

  it('says that a cluster is healthy, and what is waiting', async () => {
    fetchHealth.mockResolvedValue(healthyCluster);
    await renderInTestApp(<InstanceHealthCard fetchHealth={fetchHealth} />);

    expect(await screen.findByText('healthy')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Health' })).toBeInTheDocument();
    expect(rows()).toEqual({
      Overall: 'healthy',
      Quorum: 'quorate',
      Nodes: '2 of 2 nodes online',
      'High availability': '2 services, all fine, managed by pve1',
      Ceph: 'HEALTH_OK',
      Updates: 'pve1: 12 pending | pve2: none pending',
    });
    expect(fetchHealth).toHaveBeenCalledTimes(1);
  });

  it('says what is wrong and where', async () => {
    fetchHealth.mockResolvedValue(troubledCluster);
    await renderInTestApp(<InstanceHealthCard fetchHealth={fetchHealth} />);

    expect(await screen.findByText('critical')).toBeInTheDocument();
    expect(rows()).toEqual({
      Overall: 'critical',
      Quorum: 'quorate',
      Nodes: '2 of 3 nodes online | offline: pve2',
      // Only the services that are not where they should be are named.
      'High availability':
        '3 services, managed by pve1 | ct:201: recovery | vm:100 on pve2: error',
      Ceph: 'HEALTH_WARN | OSD_DOWN: 1 osds down | PG_DEGRADED',
      // The node that is down is not asked; the one that failed is unknown.
      Updates: 'pve1: 3 pending | pve3: unknown',
    });
    expect(
      screen.getByText(
        'The pending updates of the node pve3 could not be read: apt is busy',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText('vm:100 on pve2: error')).toHaveAttribute(
      'data-color',
      'danger',
    );
    expect(screen.getByText('offline: pve2')).toHaveAttribute(
      'data-color',
      'warning',
    );
  });

  it('shows a standalone node, a lost quorum, and parts that are not known', async () => {
    fetchHealth.mockResolvedValue(standaloneHealth);
    const standalone = await renderInTestApp(
      <InstanceHealthCard fetchHealth={fetchHealth} />,
    );
    expect(await screen.findByText('healthy')).toBeInTheDocument();
    expect(rows()).toEqual({
      Overall: 'healthy',
      Quorum: 'not needed, standalone node',
      Nodes: '1 of 1 node online',
      'High availability': 'not used',
      // No Ceph row without Ceph.
      Updates: 'unknown',
    });
    expect(screen.getByText(/privilege Sys\.Modify/)).toBeInTheDocument();
    standalone.unmount();

    fetchHealth.mockResolvedValue({
      level: 'critical',
      cluster: { quorate: false },
      nodes: [
        { node: 'pve1', status: 'online', pendingUpdates: 0 },
        { node: 'pve2', status: 'online', pendingUpdates: 0 },
      ],
      warnings: [],
    });
    const lost = await renderInTestApp(
      <InstanceHealthCard fetchHealth={fetchHealth} />,
    );
    expect(await screen.findByText('no quorum')).toHaveAttribute(
      'data-color',
      'danger',
    );
    expect(rows()).toMatchObject({
      Overall: 'critical',
      'High availability': 'unknown',
      Updates: 'none pending',
    });
    lost.unmount();

    fetchHealth.mockResolvedValue({
      level: 'warning',
      cluster: {},
      // Proxmox does not know how this node is, but it answers.
      nodes: [
        { node: 'pve1', status: 'unknown', pendingUpdates: 4 },
        { node: 'pve2', status: 'offline' },
      ],
      warnings: [],
    });
    await renderInTestApp(<InstanceHealthCard fetchHealth={fetchHealth} />);
    expect(await screen.findByText('needs attention')).toBeInTheDocument();
    expect(rows()).toMatchObject({
      Quorum: 'unknown',
      Nodes: '0 of 2 nodes online | unknown: pve1 | offline: pve2',
      Updates: 'pve1: 4 pending',
    });
  });

  it('keeps a failure to itself', async () => {
    fetchHealth.mockRejectedValue(new Error('gateway timeout'));
    await renderInTestApp(<InstanceHealthCard fetchHealth={fetchHealth} />);
    expect(
      await screen.findByText('The health could not be read: gateway timeout'),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Health' })).toBeInTheDocument();
    expect(document.querySelector('dl')).not.toBeInTheDocument();
  });
});
