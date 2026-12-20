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
  ProxmoxTask,
  ProxmoxTaskList,
  proxmoxTaskReadPermission,
} from '@backstage-community/plugin-proxmox-common';
import { EntityInfoCard } from '@backstage/plugin-catalog-react';
import {
  Cell,
  CellText,
  Flex,
  HeaderMetadataStatus,
  HeaderMetadataStatusProps,
  Switch,
  Table,
  Text,
} from '@backstage/ui';
import { useCallback, useState } from 'react';
import { formatAge, formatDateTime, formatDuration } from '../format';
import { REFRESH_INTERVAL_MS, usePolledValue } from '../hooks/usePolledValue';

const NO_PAGINATION = { type: 'none' } as const;

/**
 * Reads the recent tasks of a guest or node, all of them or only those that
 * did not succeed.
 */
export type TasksFetcher = (errorsOnly: boolean) => Promise<ProxmoxTaskList>;

/** What the task types of Proxmox are called; the others keep their name. */
const TASK_LABELS: Record<string, string> = {
  qmstart: 'Start',
  qmstop: 'Stop',
  qmshutdown: 'Shutdown',
  qmreboot: 'Reboot',
  qmreset: 'Reset',
  qmsuspend: 'Suspend',
  qmpause: 'Pause',
  qmresume: 'Resume',
  qmcreate: 'Create',
  qmclone: 'Clone',
  qmrestore: 'Restore',
  qmdestroy: 'Destroy',
  qmigrate: 'Migrate',
  qmsnapshot: 'Snapshot',
  qmrollback: 'Rollback',
  qmdelsnapshot: 'Delete snapshot',
  qmconfig: 'Configure',
  qmtemplate: 'Convert to template',
  qmmove: 'Move disk',
  vzstart: 'Start',
  vzstop: 'Stop',
  vzshutdown: 'Shutdown',
  vzreboot: 'Reboot',
  vzsuspend: 'Suspend',
  vzresume: 'Resume',
  vzcreate: 'Create',
  vzclone: 'Clone',
  vzrestore: 'Restore',
  vzdestroy: 'Destroy',
  vzmigrate: 'Migrate',
  vzsnapshot: 'Snapshot',
  vzrollback: 'Rollback',
  vzdelsnapshot: 'Delete snapshot',
  vztemplate: 'Convert to template',
  vzdump: 'Backup',
  vncproxy: 'Console',
  spiceproxy: 'Console',
  vncshell: 'Shell',
  startall: 'Start all guests',
  stopall: 'Stop all guests',
  migrateall: 'Migrate all guests',
  aptupdate: 'Update package database',
  srvstart: 'Start service',
  srvstop: 'Stop service',
  srvrestart: 'Restart service',
  srvreload: 'Reload service',
  download: 'Download',
  imgcopy: 'Copy data',
  imgdel: 'Erase data',
  resize: 'Resize',
};

/** The name of a task, as people say it. */
export function taskLabel(task: Pick<ProxmoxTask, 'type'>): string {
  return TASK_LABELS[task.type] ?? task.type;
}

/** What a task was about: `VM 101`, `CT 201`, or what Proxmox names. */
export function taskSubject(
  task: Pick<ProxmoxTask, 'type' | 'subject'>,
): string | undefined {
  if (!task.subject) {
    return undefined;
  }
  if (/^\d+$/.test(task.subject)) {
    if (task.type.startsWith('qm')) {
      return `VM ${task.subject}`;
    }
    if (task.type.startsWith('vz') && task.type !== 'vzdump') {
      return `CT ${task.subject}`;
    }
    return `Guest ${task.subject}`;
  }
  return task.subject;
}

/** How long a task took, to the second: most take a few of them. */
export function taskDuration(task: ProxmoxTask, now: number): string {
  const seconds = Math.max(0, (task.endTime ?? now) - task.startTime);
  if (!task.startTime) {
    return '—';
  }
  return seconds < 60 ? `${Math.round(seconds)} s` : formatDuration(seconds);
}

const OUTCOMES: Record<
  ProxmoxTask['outcome'],
  { label: string; color: HeaderMetadataStatusProps['color'] }
> = {
  running: { label: 'running', color: 'info' },
  ok: { label: 'OK', color: 'success' },
  warning: { label: 'warnings', color: 'warning' },
  failed: { label: 'failed', color: 'danger' },
};

function Tasks(props: { list: ProxmoxTaskList; now: number }) {
  const { list, now } = props;
  return (
    <Table
      data={list.tasks}
      pagination={NO_PAGINATION}
      emptyState={
        <Text color="secondary">
          {list.errorsOnly ? 'No failed tasks.' : 'No tasks.'}
        </Text>
      }
      columnConfig={[
        {
          id: 'task',
          label: 'Task',
          isRowHeader: true,
          cell: task => (
            <CellText title={taskLabel(task)} description={taskSubject(task)} />
          ),
        },
        {
          id: 'outcome',
          label: 'Result',
          cell: task => (
            <Cell>
              <Flex direction="column" gap="1">
                <HeaderMetadataStatus
                  label={OUTCOMES[task.outcome].label}
                  color={OUTCOMES[task.outcome].color}
                />
                {task.message && (
                  // Wraps: the reason is what one came for.
                  <Text
                    variant="body-medium"
                    color={task.outcome === 'failed' ? 'danger' : 'warning'}
                  >
                    {task.message}
                  </Text>
                )}
              </Flex>
            </Cell>
          ),
        },
        {
          id: 'started',
          label: 'Started',
          cell: task => (
            <CellText
              title={formatAge(task.startTime, now)}
              description={
                task.startTime ? formatDateTime(task.startTime) : undefined
              }
            />
          ),
        },
        {
          id: 'duration',
          label: 'Duration',
          cell: task => <CellText title={taskDuration(task, now)} />,
        },
        {
          id: 'user',
          label: 'User',
          cell: task => <CellText title={task.user ?? '—'} />,
        },
      ]}
    />
  );
}

const NEEDS = [proxmoxTaskReadPermission.name];

/**
 * The "Tasks" card of a guest or node: what Proxmox did to it lately and how
 * that ended. It reads on its own, so that it holds nothing else up and its
 * failure stays its own.
 *
 * @param fetchTasks - must be stable (memoized)
 */
export function TasksCard(props: { fetchTasks: TasksFetcher }) {
  const { fetchTasks } = props;
  const [errorsOnly, setErrorsOnly] = useState(false);
  const { value, error, denied } = usePolledValue(
    useCallback(async () => fetchTasks(errorsOnly), [fetchTasks, errorsOnly]),
    { intervalMs: REFRESH_INTERVAL_MS, needs: NEEDS },
  );
  // After the switch, the list that was asked for before is not the answer.
  const list = value?.errorsOnly === errorsOnly ? value : undefined;
  // What the user may not read is left out, instead of a card that says so.
  if (denied) {
    return null;
  }

  return (
    <EntityInfoCard
      title="Tasks"
      headerActions={
        <Switch
          label="Failed only"
          isSelected={errorsOnly}
          onChange={setErrorsOnly}
        />
      }
    >
      {list ? (
        <Tasks list={list} now={Date.now() / 1000} />
      ) : (
        <Text color="secondary">
          {error
            ? `The tasks could not be read: ${error.message}`
            : 'Reading tasks…'}
        </Text>
      )}
    </EntityInfoCard>
  );
}
