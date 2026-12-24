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

import { Box, Select } from '@backstage/ui';
import styles from './SortMethodSelector.module.css';

const options = [
  { id: '0', label: 'Latest updated' },
  { id: '1', label: 'A-Z' },
  { id: '2', label: 'Z-A' },
  { id: '3', label: 'Most members' },
];

type Props = {
  sortMethodNbr: number;
  handleSortMethodChange: (sortMethodNbr: number) => void;
};

export const SortMethodSelector = ({
  sortMethodNbr,
  handleSortMethodChange,
}: Props) => {
  return (
    <Box className={styles.container}>
      <Select
        aria-label="Sort projects"
        size="medium"
        value={String(sortMethodNbr)}
        onChange={key => handleSortMethodChange(Number(key ?? 0))}
        options={options}
      />
    </Box>
  );
};
