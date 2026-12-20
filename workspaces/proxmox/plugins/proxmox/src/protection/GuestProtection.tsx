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
  ProxmoxGuestDetails,
  ProxmoxGuestProtection,
  ProxmoxGuestProtectionWarning,
} from '@backstage-community/plugin-proxmox-common';
import { EntityInfoCard } from '@backstage/plugin-catalog-react';
import { CellText, Flex, Table, Text } from '@backstage/ui';
import { ReactNode } from 'react';
import { formatAge, formatBytes, formatDateTime } from '../format';
import {
  GuestProtectionFetcher,
  useGuestProtection,
} from './useGuestProtection';

const NO_PAGINATION = { type: 'none' } as const;

/** How many backups the card lists; a schedule soon makes many more. */
const SHOWN_BACKUPS = 10;

const guestKind = (protection: { type: 'vm' | 'container' }) =>
  protection.type === 'container' ? 'container' : 'virtual machine';

/** Whether to warn that no backup job covers the guest. */
export function lacksBackupJob(
  protection: ProxmoxGuestProtection | undefined,
): boolean {
  return protection?.backupJob === false && !protection.template;
}

function Warnings(props: {
  warnings: ProxmoxGuestProtectionWarning[];
  part: ProxmoxGuestProtectionWarning['part'][];
}) {
  const warnings = props.warnings.filter(w => props.part.includes(w.part));
  return (
    <>
      {warnings.map(warning => (
        <Text key={warning.message} variant="body-medium" color="warning">
          {warning.message}
        </Text>
      ))}
    </>
  );
}

function Snapshots(props: { protection: ProxmoxGuestProtection; now: number }) {
  const { protection, now } = props;
  const snapshots = protection.snapshots.map(snapshot => ({
    ...snapshot,
    id: snapshot.name,
  }));
  const failed = protection.warnings.some(w => w.part === 'snapshots');
  return (
    <Flex direction="column" gap="3">
      <Warnings warnings={protection.warnings} part={['snapshots']} />
      {!(failed && snapshots.length === 0) && (
        <Table
          data={snapshots}
          pagination={NO_PAGINATION}
          emptyState={<Text color="secondary">No snapshots.</Text>}
          columnConfig={[
            {
              id: 'name',
              label: 'Snapshot',
              isRowHeader: true,
              cell: snapshot => (
                <CellText
                  title={snapshot.name}
                  description={snapshot.description}
                />
              ),
            },
            {
              id: 'time',
              label: 'Taken',
              cell: snapshot => (
                <CellText
                  title={formatAge(snapshot.time, now)}
                  description={
                    snapshot.time ? formatDateTime(snapshot.time) : undefined
                  }
                />
              ),
            },
            {
              id: 'parent',
              label: 'Based on',
              cell: snapshot => <CellText title={snapshot.parent ?? '—'} />,
            },
            {
              id: 'memory',
              label: 'Memory',
              cell: snapshot => (
                <CellText title={snapshot.withMemory ? 'included' : '—'} />
              ),
            },
          ]}
        />
      )}
    </Flex>
  );
}

function Backups(props: { protection: ProxmoxGuestProtection; now: number }) {
  const { protection, now } = props;
  const shown = protection.backups.slice(0, SHOWN_BACKUPS).map(backup => ({
    ...backup,
    id: backup.volumeId,
  }));
  const older = protection.backups.length - shown.length;
  const failed = protection.warnings.some(w => w.part === 'backups');
  return (
    <Flex direction="column" gap="3">
      {lacksBackupJob(protection) && (
        <Text variant="body-medium" color="warning">
          No backup job covers this {guestKind(protection)}.
        </Text>
      )}
      {protection.backupJob === true && (
        <Text variant="body-medium" color="secondary">
          A backup job covers this {guestKind(protection)}.
        </Text>
      )}
      <Warnings
        warnings={protection.warnings}
        part={['backup-job', 'backups']}
      />
      {!(failed && shown.length === 0) && (
        <Table
          data={shown}
          pagination={NO_PAGINATION}
          emptyState={
            <Text color="secondary">
              No backups in the backup storages of its node.
            </Text>
          }
          columnConfig={[
            {
              id: 'time',
              label: 'Backup',
              isRowHeader: true,
              cell: backup => (
                <CellText
                  title={formatAge(backup.time, now)}
                  description={formatDateTime(backup.time)}
                />
              ),
            },
            {
              id: 'storage',
              label: 'Storage',
              cell: backup => (
                <CellText title={backup.storage} description={backup.format} />
              ),
            },
            {
              id: 'size',
              label: 'Size',
              cell: backup => <CellText title={formatBytes(backup.size)} />,
            },
            {
              id: 'notes',
              label: 'Notes',
              cell: backup => (
                <CellText
                  title={
                    [
                      backup.protected ? 'protected' : undefined,
                      backup.verification
                        ? `verification ${backup.verification}`
                        : undefined,
                    ]
                      .filter(Boolean)
                      .join(', ') || '—'
                  }
                  description={backup.notes}
                />
              ),
            },
          ]}
        />
      )}
      {older > 0 && (
        <Text variant="body-medium" color="secondary">
          and {older} older {older === 1 ? 'backup' : 'backups'}
        </Text>
      )}
    </Flex>
  );
}

/**
 * The time of the last backup of a guest, with a warning when no backup job
 * covers it. For the overview card.
 */
export function LastBackup(props: { protection: ProxmoxGuestProtection }) {
  const { protection } = props;
  const [last] = protection.backups;
  const unknown =
    !last && protection.warnings.some(warning => warning.part === 'backups');
  let text = 'none';
  if (last) {
    text = `${formatAge(last.time, Date.now() / 1000)} (${formatDateTime(
      last.time,
    )})`;
  } else if (unknown) {
    text = 'unknown';
  }
  return (
    <Flex direction="column" gap="1">
      <Text variant="body-medium" color={last ? 'primary' : 'secondary'}>
        {text}
      </Text>
      {lacksBackupJob(protection) && (
        <Text variant="body-medium" color="warning">
          No backup job covers this {guestKind(protection)}.
        </Text>
      )}
    </Flex>
  );
}

/**
 * The "Snapshots" and "Backups" cards of a guest. They read on their own, so
 * that a storage that is slow to answer holds nothing else up.
 *
 * @param fetchProtection - must be stable (memoized)
 */
export function GuestProtection(props: {
  details: ProxmoxGuestDetails;
  fetchProtection: GuestProtectionFetcher;
}) {
  const { value, error, denied } = useGuestProtection(
    props.details,
    props.fetchProtection,
  );
  const now = Date.now() / 1000;
  // What the user may not read is left out, instead of cards that say so.
  if (denied) {
    return null;
  }

  let pending: ReactNode;
  if (!value) {
    pending = (
      <Text color="secondary">
        {error
          ? `The snapshots and backups could not be read: ${error.message}`
          : 'Reading snapshots and backups…'}
      </Text>
    );
  }

  return (
    // Below each other: next to each other the columns are too narrow for
    // dates and notes.
    <>
      <EntityInfoCard title="Snapshots">
        {value ? <Snapshots protection={value} now={now} /> : pending}
      </EntityInfoCard>
      <EntityInfoCard title="Backups">
        {value ? <Backups protection={value} now={now} /> : pending}
      </EntityInfoCard>
    </>
  );
}
