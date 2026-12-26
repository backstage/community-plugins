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
import { Button, ButtonIcon, Text } from '@backstage/ui';
import { RiDeleteBinLine } from '@remixicon/react';
import { EntityIcon } from '../EntityIcon';
import styles from './Participants.module.css';

interface Participant {
  id: string;
  name: string;
  displayName?: string;
  fromGroup?: string;
}

interface ParticipantsListProps {
  participants: Participant[];
  onRemoveParticipant: (id: string) => void;
  onClearAll: () => void;
  isProcessing: boolean;
}

export const ParticipantsList = ({
  participants,
  onRemoveParticipant,
  onClearAll,
  isProcessing,
}: ParticipantsListProps) => {
  if (participants.length === 0) {
    return null;
  }

  return (
    <div className={styles.selectedParticipantsContainer}>
      <div className={styles.participantsHeader}>
        <Text as="h3" variant="body-large">
          Selected Participants ({participants.length})
        </Text>

        <Button
          variant="secondary"
          size="small"
          onPress={onClearAll}
          isDisabled={isProcessing}
          iconStart={<RiDeleteBinLine size={16} />}
        >
          Clear All
        </Button>
      </div>

      <ul
        className={`${styles.list} ${styles.selectedParticipantsList}`}
        aria-label="Selected participants"
      >
        {participants.map(participant => {
          const name = participant.displayName || participant.name;
          return (
            <li
              key={participant.id}
              className={`${styles.item} ${
                participant.fromGroup
                  ? styles.groupMemberItem
                  : styles.selectedParticipantItem
              }`}
            >
              <EntityIcon kind="User" />
              <div className={styles.itemText}>
                <Text as="span" variant="body-medium">
                  {name}
                </Text>
                {participant.fromGroup && (
                  <Text as="span" variant="body-small" color="secondary">
                    From group: {participant.fromGroup}
                  </Text>
                )}
              </div>
              <ButtonIcon
                aria-label={`Remove ${name}`}
                icon={<RiDeleteBinLine size={16} />}
                variant="tertiary"
                onPress={() => onRemoveParticipant(participant.id)}
                isDisabled={isProcessing}
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
};
