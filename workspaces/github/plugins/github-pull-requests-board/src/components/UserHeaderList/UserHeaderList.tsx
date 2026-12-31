/*
 * Copyright 2022 The Backstage Authors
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
import { FunctionComponent } from 'react';
import { Text, Flex } from '@backstage/ui';
import { filterSameUser } from '../../utils/functions';

import { UserHeader } from '../UserHeader';
import { Author } from '../../utils/types';

type Props = {
  label?: string;
  users: (Author | null)[];
};

const UserHeaderList: FunctionComponent<Props> = (props: Props) => {
  const { users, label } = props;

  return (
    <Flex
      style={{
        width: '100%',
        marginTop: 'var(--bui-space-4)',
        marginBottom: 'var(--bui-space-4)',
        flexWrap: 'wrap',
      }}
      align="center"
    >
      {label && <Text variant="body-small">{label}</Text>}
      {filterSameUser(users).map(({ login, avatarUrl }) => (
        <UserHeader name={login} avatar={avatarUrl} key={login} />
      ))}
    </Flex>
  );
};

export default UserHeaderList;
