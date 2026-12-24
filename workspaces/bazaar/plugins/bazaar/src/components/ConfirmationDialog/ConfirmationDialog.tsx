/*
 * Copyright 2021 The Backstage Authors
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

import { ReactNode } from 'react';
import {
  Button,
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
  Text,
} from '@backstage/ui';
import styles from './ConfirmationDialog.module.css';

type Props = {
  open: boolean;
  handleClose: () => void;
  message: ReactNode;
  type: 'delete' | 'unlink';
  handleSubmit: () => void;
};

export const ConfirmationDialog = ({
  open,
  handleClose,
  message,
  type,
  handleSubmit,
}: Props) => {
  const action = type.charAt(0).toLocaleUpperCase('en-US') + type.slice(1);

  return (
    <Dialog
      width={444}
      isOpen={open}
      onOpenChange={isOpen => {
        if (!isOpen) handleClose();
      }}
    >
      <DialogHeader>{action} project</DialogHeader>
      <DialogBody>
        <Text as="p" className={styles.message}>
          {message}
        </Text>
      </DialogBody>
      <DialogFooter>
        <Button
          variant="primary"
          destructive={type === 'delete'}
          onPress={handleSubmit}
        >
          {action}
        </Button>
      </DialogFooter>
    </Dialog>
  );
};
