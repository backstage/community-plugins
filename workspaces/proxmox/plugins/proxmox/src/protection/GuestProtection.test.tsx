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
import { runningVm, stoppedContainer } from '../__fixtures__/details';
import {
  partlyReadable,
  PROTECTION_NOW,
  protectedGuest,
  unprotectedGuest,
} from '../__fixtures__/protection';
import { formatDateTime } from '../format';
import { GuestProtection, LastBackup } from './GuestProtection';

const fetchProtection = jest.fn();

const card = (title: string) =>
  screen
    .getByRole('heading', { name: title })
    .closest('.bui-Card') as HTMLElement;

/** The row headers of the table of a card, top to bottom. */
const rowHeaders = (title: string) =>
  within(card(title))
    .getAllByRole('rowheader')
    .map(cell => cell.textContent);

describe('GuestProtection', () => {
  beforeEach(() => {
    fetchProtection.mockReset();
    jest.spyOn(Date, 'now').mockReturnValue(PROTECTION_NOW * 1000);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('lists the snapshots and the newest backups of a guest that is taken care of', async () => {
    fetchProtection.mockResolvedValue(protectedGuest);
    await renderInTestApp(
      <GuestProtection details={runningVm} fetchProtection={fetchProtection} />,
    );

    // Snapshots: newest first, with what they are based on.
    const snapshots = within(card('Snapshots'));
    expect(await snapshots.findByText('before-upgrade')).toBeInTheDocument();
    const upgrade = within(
      snapshots.getByRole('row', { name: /before-upgrade/ }),
    );
    expect(upgrade.getByText('3 hours ago')).toBeInTheDocument();
    expect(
      upgrade.getByText(formatDateTime(PROTECTION_NOW - 3 * 3600)),
    ).toBeInTheDocument();
    expect(upgrade.getByText('clean')).toBeInTheDocument();
    expect(upgrade.getByText('included')).toBeInTheDocument();
    const clean = within(snapshots.getByRole('row', { name: /^clean/ }));
    expect(clean.getByText('Fresh install')).toBeInTheDocument();
    expect(clean.getByText('30 days ago')).toBeInTheDocument();

    // Backups: the newest ten of twelve, and a word about the rest.
    const backups = within(card('Backups'));
    expect(
      backups.getByText('A backup job covers this virtual machine.'),
    ).toBeInTheDocument();
    expect(rowHeaders('Backups')).toHaveLength(10);
    expect(rowHeaders('Backups')[0]).toContain('5 hours ago');
    expect(rowHeaders('Backups')[1]).toContain('29 hours ago');
    expect(rowHeaders('Backups')[2]).toContain('2 days ago');
    expect(backups.getByText('and 2 older backups')).toBeInTheDocument();
    const newest = within(backups.getAllByRole('row')[1]);
    expect(newest.getByText('nas')).toBeInTheDocument();
    expect(newest.getByText('pbs-vm')).toBeInTheDocument();
    expect(newest.getByText('2 GiB')).toBeInTheDocument();
    expect(newest.getByText('verification ok')).toBeInTheDocument();
    const second = within(backups.getAllByRole('row')[2]);
    expect(second.getByText('protected')).toBeInTheDocument();
    expect(second.getByText('before the migration')).toBeInTheDocument();
    expect(screen.queryByText(/No backup job/)).not.toBeInTheDocument();
    expect(fetchProtection).toHaveBeenCalledTimes(1);
  });

  it('warns about a guest without a backup job, also when it is stopped', async () => {
    fetchProtection.mockResolvedValue(unprotectedGuest);
    await renderInTestApp(
      <GuestProtection
        details={stoppedContainer}
        fetchProtection={fetchProtection}
      />,
    );

    expect(await screen.findByText('No snapshots.')).toBeInTheDocument();
    expect(
      within(card('Backups')).getByText('No backup job covers this container.'),
    ).toBeInTheDocument();
    expect(
      within(card('Backups')).getByText(
        'No backups in the backup storages of its node.',
      ),
    ).toBeInTheDocument();
    expect(fetchProtection).toHaveBeenCalledTimes(1);
  });

  it('says what could not be read next to what could', async () => {
    fetchProtection.mockResolvedValue(partlyReadable);
    const partial = await renderInTestApp(
      <GuestProtection details={runningVm} fetchProtection={fetchProtection} />,
    );

    // No list of snapshots that pretends there are none.
    expect(
      await within(card('Snapshots')).findByText(
        'The snapshots could not be read: not permitted',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText('No snapshots.')).not.toBeInTheDocument();
    const backups = within(card('Backups'));
    expect(
      backups.getByText(
        'The backups in the storage "nas" could not be read: storage nas is not online',
      ),
    ).toBeInTheDocument();
    expect(
      backups.getByText(
        'Whether a backup job covers the guest could not be read: not permitted',
      ),
    ).toBeInTheDocument();
    expect(rowHeaders('Backups')).toEqual([
      expect.stringContaining('3 days ago'),
    ]);
    // Unknown coverage is no warning and no reassurance.
    expect(
      screen.queryByText(/backup job covers this/),
    ).not.toBeInTheDocument();
    partial.unmount();

    // The request itself fails: both cards say so.
    fetchProtection.mockRejectedValue(
      new Error('Proxmox could not be reached'),
    );
    await renderInTestApp(
      <GuestProtection details={runningVm} fetchProtection={fetchProtection} />,
    );
    expect(
      await screen.findAllByText(
        'The snapshots and backups could not be read: Proxmox could not be reached',
      ),
    ).toHaveLength(2);
  });

  it('sums the last backup up for the card', async () => {
    const covered = await renderInTestApp(
      <LastBackup protection={protectedGuest} />,
    );
    expect(
      screen.getByText(
        `5 hours ago (${formatDateTime(PROTECTION_NOW - 5 * 3600)})`,
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/No backup job/)).not.toBeInTheDocument();
    covered.unmount();

    const never = await renderInTestApp(
      <LastBackup protection={unprotectedGuest} />,
    );
    expect(screen.getByText('none')).toBeInTheDocument();
    expect(
      screen.getByText('No backup job covers this container.'),
    ).toBeInTheDocument();
    never.unmount();

    // A template is not expected in a backup job.
    const template = await renderInTestApp(
      <LastBackup protection={{ ...unprotectedGuest, template: true }} />,
    );
    expect(screen.getByText('none')).toBeInTheDocument();
    expect(screen.queryByText(/No backup job/)).not.toBeInTheDocument();
    template.unmount();

    // Nothing found because nothing could be read is not "none".
    await renderInTestApp(
      <LastBackup protection={{ ...partlyReadable, backups: [] }} />,
    );
    expect(screen.getByText('unknown')).toBeInTheDocument();
  });
});
