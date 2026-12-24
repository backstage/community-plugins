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
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  failedGuestTasks,
  guestTasks,
  nodeTasks,
  noTasks,
  TASKS_NOW,
} from '../__fixtures__/tasks';
import { formatDateTime } from '../format';
import { TasksCard } from './TasksCard';

const fetchTasks = jest.fn();

/** The cells of every task, top to bottom. */
const rows = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map(row => Array.from(row.children, cell => cell.textContent));

describe('TasksCard', () => {
  beforeEach(() => {
    fetchTasks.mockReset();
    jest.spyOn(Date, 'now').mockReturnValue(TASKS_NOW * 1000);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('lists the tasks of a guest with their outcome, and the failed ones alone on request', async () => {
    fetchTasks.mockImplementation(async (errorsOnly: boolean) =>
      errorsOnly ? failedGuestTasks : guestTasks,
    );
    await renderInTestApp(<TasksCard fetchTasks={fetchTasks} />);

    expect(
      await screen.findByRole('heading', { name: 'Tasks' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('Create')).toBeInTheDocument();
    expect(fetchTasks).toHaveBeenCalledWith(false);
    expect(
      screen.getAllByRole('rowheader').map(cell => cell.textContent),
    ).toEqual([
      'BackupGuest 100',
      'StartVM 100',
      'BackupGuest 100',
      'CreateVM 100',
    ]);

    // Still running: how long it has been at it.
    const backup = within(screen.getAllByRole('row', { name: /Backup/ })[0]);
    expect(backup.getByText('running')).toBeInTheDocument();
    expect(backup.getByText('1m')).toBeInTheDocument();
    expect(backup.getByText('root@pam')).toBeInTheDocument();

    // Failed: with what Proxmox says about it.
    const start = within(screen.getByRole('row', { name: /^Start/ }));
    expect(start.getByText('failed')).toBeInTheDocument();
    expect(
      start.getByText('start failed: QEMU exited with code 1'),
    ).toBeInTheDocument();
    expect(start.getByText('3 hours ago')).toBeInTheDocument();
    expect(
      start.getByText(formatDateTime(TASKS_NOW - 3 * 3600)),
    ).toBeInTheDocument();
    expect(start.getByText('2 s')).toBeInTheDocument();
    expect(start.getByText('alice@pve')).toBeInTheDocument();

    const warned = within(screen.getAllByRole('row', { name: /Backup/ })[1]);
    expect(warned.getByText('warnings')).toBeInTheDocument();
    expect(warned.getByText('WARNINGS: 2')).toBeInTheDocument();
    expect(warned.getByText('12m')).toBeInTheDocument();

    const created = within(screen.getByRole('row', { name: /Create/ }));
    expect(created.getByText('OK')).toBeInTheDocument();
    expect(created.getByText('30 days ago')).toBeInTheDocument();
    expect(created.getByText('svc@pve!backstage')).toBeInTheDocument();

    // Failed only: asked of the backend, which looks further back.
    await userEvent.click(screen.getByRole('switch', { name: 'Failed only' }));
    expect(await screen.findAllByRole('rowheader')).toHaveLength(1);
    expect(fetchTasks).toHaveBeenLastCalledWith(true);
    expect(screen.getByRole('rowheader')).toHaveTextContent('StartVM 100');
    expect(screen.queryByText('Create')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('switch', { name: 'Failed only' }));
    expect(await screen.findByText('Create')).toBeInTheDocument();
    expect(fetchTasks).toHaveBeenLastCalledWith(false);
  });

  it('names the tasks of a node by what they were about', async () => {
    fetchTasks.mockResolvedValue(nodeTasks);
    await renderInTestApp(<TasksCard fetchTasks={fetchTasks} />);

    expect(await screen.findByText('Shell')).toBeInTheDocument();
    expect(rows()).toEqual([
      [
        'Shell',
        'OK',
        expect.stringMatching(/^10 minutes ago/),
        '5m',
        'root@pam',
      ],
      [
        'StartCT 201',
        "failedbridge 'vmbr0' does not exist",
        expect.stringMatching(/^2 hours ago/),
        '1 s',
        'root@pam',
      ],
      // A task the card has no name for, started by nobody it knows.
      [
        'cephcreateosdsdb',
        'OK',
        expect.stringMatching(/^3 days ago/),
        '30 s',
        '—',
      ],
    ]);
  });

  it('says when there are no tasks, no failed ones, or no answer', async () => {
    fetchTasks.mockImplementation(async (errorsOnly: boolean) => ({
      ...noTasks,
      errorsOnly,
    }));
    const { unmount } = await renderInTestApp(
      <TasksCard fetchTasks={fetchTasks} />,
    );
    expect(await screen.findByText('No tasks.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('switch', { name: 'Failed only' }));
    expect(await screen.findByText('No failed tasks.')).toBeInTheDocument();
    unmount();

    fetchTasks.mockReset().mockRejectedValue(new Error('gateway timeout'));
    await renderInTestApp(<TasksCard fetchTasks={fetchTasks} />);
    expect(
      await screen.findByText('The tasks could not be read: gateway timeout'),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Tasks' })).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });
});
