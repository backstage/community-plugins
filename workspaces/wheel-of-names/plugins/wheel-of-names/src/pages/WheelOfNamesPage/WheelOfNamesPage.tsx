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
import { useState } from 'react';
import { Content, Page, ContentHeader } from '@backstage/core-components';
import { Text } from '@backstage/ui';
import { Wheel } from '../../components/Wheel';
import { Participants } from '../../components/Participants';
import styles from './WheelOfNamesPage.module.css';

export const WheelOfNamesPage = () => {
  const [participants, setParticipants] = useState<
    Array<{ id: string; name: string }>
  >([]);
  return (
    <Page themeId="tool">
      <Content>
        <ContentHeader title="Wheel of Names" />
        <Text
          as="p"
          variant="body-medium"
          className={styles.contentDescription}
        >
          Spin the wheel to randomly select a team member. Perfect for choosing
          who goes first in meetings, who brings snacks next time, or any other
          fun team decisions!
        </Text>
        <div className={styles.container}>
          <div className={styles.leftColumn}>
            <Participants onParticipantsChange={setParticipants} />
          </div>
          <div className={styles.rightColumn}>
            {participants.length > 0 && <Wheel participants={participants} />}
          </div>
        </div>
      </Content>
    </Page>
  );
};
