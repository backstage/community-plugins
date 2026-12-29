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

import { ReactNode } from 'react';
import styles from './LinguistAdminPage.module.css';

export type Detail = {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
};

/** Aligned label and value pairs, shared by the configuration and schedule cards. */
export const DetailList = ({ items }: { items: Detail[] }) => (
  <dl className={styles.details}>
    {items.map(item => (
      <div key={item.label} className={styles.detailRow}>
        <dt className={styles.detailLabel}>{item.label}</dt>
        <dd className={styles.detailValue}>
          {item.value}
          {item.hint && <span className={styles.detailHint}>{item.hint}</span>}
        </dd>
      </div>
    ))}
  </dl>
);
