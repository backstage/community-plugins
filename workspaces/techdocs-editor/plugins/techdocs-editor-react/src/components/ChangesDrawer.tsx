/*
 * Copyright 2025 The Backstage Authors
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

import { useEffect, useRef } from 'react';
import { ButtonIcon, Text } from '@backstage/ui';
import { RiCloseLine } from '@remixicon/react';
import { EditedFile } from '@backstage-community/plugin-techdocs-editor-common';
import { DiffViewer } from './DiffViewer';
import styles from './ChangesDrawer.module.css';

let nextDrawerId = 0;

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

export type ChangesDrawerProps = {
  open: boolean;
  onClose: () => void;
  changedFiles: EditedFile[];
  originalContents: Map<string, string>;
};

/**
 * A slide-in drawer showing a GitHub-style diff of all changes made so far.
 * @public
 */
export function ChangesDrawer({
  open,
  onClose,
  changedFiles,
  originalContents,
}: ChangesDrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null);
  const titleIdRef = useRef<string | undefined>(undefined);
  if (!titleIdRef.current) {
    nextDrawerId += 1;
    titleIdRef.current = `techdocs-editor-changes-drawer-title-${nextDrawerId}`;
  }
  const titleId = titleIdRef.current;

  useEffect(() => {
    if (!open) return undefined;

    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const drawerEl = drawerRef.current;
    if (drawerEl) {
      const focusables =
        drawerEl.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
      if (focusables.length > 0) {
        focusables[0].focus();
      } else {
        drawerEl.focus();
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === 'Tab' && drawerRef.current) {
        const focusables = Array.from(
          drawerRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        );
        if (focusables.length === 0) {
          event.preventDefault();
          drawerRef.current.focus();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey) {
          if (
            document.activeElement === first ||
            !drawerRef.current.contains(document.activeElement)
          ) {
            event.preventDefault();
            last.focus();
          }
        } else if (
          document.activeElement === last ||
          !drawerRef.current.contains(document.activeElement)
        ) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (previouslyFocused && previouslyFocused.isConnected) {
        previouslyFocused.focus();
      }
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <>
      {/* Backdrop */}
      <div className={styles.backdrop} onClick={onClose} aria-hidden="true" />

      {/* Panel */}
      <div
        ref={drawerRef}
        className={styles.drawer}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div className={styles.header}>
          <Text id={titleId} variant="title-small" as="h2">
            Review Changes
          </Text>
          <Text variant="body-x-small" color="secondary" as="span">
            {changedFiles.length} file{changedFiles.length !== 1 ? 's' : ''}{' '}
            changed
          </Text>
          <ButtonIcon
            aria-label="Close"
            variant="tertiary"
            icon={<RiCloseLine size={18} />}
            onPress={onClose}
            className={styles.closeBtn}
          />
        </div>

        <div className={styles.body}>
          {changedFiles.length === 0 ? (
            <Text color="secondary" as="div" className={styles.empty}>
              No changes yet. Start editing a file.
            </Text>
          ) : (
            <DiffViewer
              changedFiles={changedFiles}
              originalContents={originalContents}
              compact
            />
          )}
        </div>
      </div>
    </>
  );
}
