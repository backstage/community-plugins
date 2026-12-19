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

import { usePermission } from '@backstage/plugin-permission-react';
import {
  Alert,
  Button,
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
  Menu,
  MenuItem,
  MenuTrigger,
  Text,
} from '@backstage/ui';
import {
  ProxmoxEntityDetails,
  proxmoxGuestPowerPermission,
  stringifyProxmoxResourceRef,
  ProxmoxPowerAction,
  ProxmoxPowerResult,
} from '@backstage-community/plugin-proxmox-common';
import { ReactNode, useCallback, useState } from 'react';
import { describeName, errorMessage } from '../components/common';

/** Sends a power request for the guest a view shows. */
export type PowerSender = (
  action: ProxmoxPowerAction,
) => Promise<ProxmoxPowerResult>;

type ActionText = {
  /** The menu entry and the button that confirms it. */
  label: string;
  /** `web-01 (101) was …` */
  done: string;
  /** `… of web-01 (101) was requested` */
  requested: string;
  /** `web-01 (101) could not be …` */
  failed: string;
  /** What the user is asked before the request is sent; none for start. */
  confirm?: (name: string) => string;
};

const ACTIONS: Record<ProxmoxPowerAction, ActionText> = {
  start: {
    label: 'Start',
    done: 'started',
    requested: 'The start',
    failed: 'started',
  },
  shutdown: {
    label: 'Shut down',
    done: 'shut down',
    requested: 'The shutdown',
    failed: 'shut down',
    confirm: name =>
      `${name} is asked to shut down its operating system and is then stopped. Whatever runs on it becomes unavailable.`,
  },
  reboot: {
    label: 'Reboot',
    done: 'rebooted',
    requested: 'The reboot',
    failed: 'rebooted',
    confirm: name =>
      `${name} is shut down and started again. Whatever runs on it is unavailable in the meantime.`,
  },
  stop: {
    label: 'Stop',
    done: 'stopped',
    requested: 'The stop',
    failed: 'stopped',
    confirm: name =>
      `${name} is stopped immediately, without shutting down its operating system, like pulling the plug. Unsaved data is lost. Prefer "Shut down" when the guest still responds.`,
  },
};

const ORDER: ProxmoxPowerAction[] = ['start', 'shutdown', 'reboot', 'stop'];

const DISABLED_ENTRY = {
  color: 'var(--bui-fg-disabled)',
  cursor: 'default',
} as const;

type Outcome = {
  status: 'success' | 'info' | 'danger';
  title: string;
  description?: string;
};

/**
 * The power menu of a guest and what belongs to it: the confirmation before
 * a guest is interrupted, and the message that says what became of a request.
 *
 * Returns nothing to show unless the details are those of a virtual machine
 * or container that is no template, and the user may change the power state
 * of that guest.
 *
 * @param send - sends the request for the guest of the view
 * @param refresh - reads the details again, after a request
 */
export function usePowerControl(
  details: ProxmoxEntityDetails | undefined,
  send: PowerSender,
  refresh: () => void,
): { menu: ReactNode; feedback: ReactNode } {
  const [confirming, setConfirming] = useState<ProxmoxPowerAction>();
  const [sending, setSending] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>();

  const guest =
    details &&
    (details.type === 'vm' || details.type === 'container') &&
    !details.template
      ? details
      : undefined;
  // The permission is decided per guest: a policy may allow some only. No
  // guest is no question, which the hook answers with "not allowed".
  const { allowed } = usePermission({
    permission: proxmoxGuestPowerPermission,
    resourceRef: guest
      ? stringifyProxmoxResourceRef({
          kind: 'guest',
          instance: guest.instance,
          vmid: guest.vmid,
        })
      : undefined,
  });
  const name = guest ? describeName(guest) : '';

  const run = useCallback(
    async (action: ProxmoxPowerAction) => {
      const text = ACTIONS[action];
      setConfirming(undefined);
      setOutcome(undefined);
      setSending(true);
      try {
        const result = await send(action);
        setOutcome(
          result.finished
            ? { status: 'success', title: `${name} was ${text.done}` }
            : {
                status: 'info',
                title: `${text.requested} of ${name} was requested`,
                description:
                  'Proxmox is still working on it. The status shown here follows as soon as it changes.',
              },
        );
      } catch (error) {
        setOutcome({
          status: 'danger',
          title: `${name} could not be ${text.failed}`,
          description: errorMessage(error as Error),
        });
      } finally {
        setSending(false);
        refresh();
      }
    },
    [send, refresh, name],
  );

  if (!guest || !allowed) {
    return { menu: null, feedback: null };
  }

  const stopped = guest.status === 'stopped';
  const disabled = ORDER.filter(action =>
    action === 'start' ? !stopped : stopped,
  );
  const pending = confirming ? ACTIONS[confirming] : undefined;

  const menu = (
    <MenuTrigger>
      <Button variant="secondary" size="small" isPending={sending}>
        Power
      </Button>
      <Menu
        disabledKeys={disabled}
        onAction={key => {
          const action = key as ProxmoxPowerAction;
          if (ACTIONS[action].confirm) {
            setConfirming(action);
          } else {
            run(action);
          }
        }}
      >
        {ORDER.map(action => (
          <MenuItem
            key={action}
            id={action}
            color={
              action === 'stop' && !disabled.includes(action)
                ? 'danger'
                : undefined
            }
            // Backstage UI does not set entries that cannot be chosen apart.
            style={disabled.includes(action) ? DISABLED_ENTRY : undefined}
          >
            {ACTIONS[action].label}
          </MenuItem>
        ))}
      </Menu>
    </MenuTrigger>
  );

  const feedback = (
    <>
      <Dialog
        isOpen={Boolean(pending)}
        onOpenChange={open => {
          if (!open) {
            setConfirming(undefined);
          }
        }}
      >
        <DialogHeader>
          {pending?.label} {name}?
        </DialogHeader>
        <DialogBody>
          <Text>{pending?.confirm?.(name)}</Text>
        </DialogBody>
        <DialogFooter>
          <Button variant="secondary" onPress={() => setConfirming(undefined)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onPress={() => confirming && run(confirming)}
          >
            {pending?.label}
          </Button>
        </DialogFooter>
      </Dialog>
      {outcome && (
        <Alert
          status={outcome.status}
          icon
          title={outcome.title}
          description={outcome.description}
          customActions={
            <Button
              variant="tertiary"
              size="small"
              onPress={() => setOutcome(undefined)}
            >
              Dismiss
            </Button>
          }
        />
      )}
    </>
  );

  return { menu, feedback };
}
