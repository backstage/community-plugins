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
import { Badge } from '@backstage/ui';
import styles from './LinguistAdminPage.module.css';

export type PillTone = 'success' | 'info' | 'warning' | 'danger' | 'neutral';

const TONES: Record<PillTone, string> = {
  success: styles.pillSuccess,
  info: styles.pillInfo,
  warning: styles.pillWarning,
  danger: styles.pillDanger,
  neutral: styles.pillNeutral,
};

/**
 * A BUI Badge tinted with a status colour. BUI badges have no status
 * variants yet, so only the colours are added here.
 */
export const StatusPill = ({
  tone,
  children,
}: {
  tone: PillTone;
  children: ReactNode;
}) => (
  <Badge
    size="small"
    className={`${styles.pill} ${TONES[tone]}`}
    icon={<span className={styles.pillDot} aria-hidden />}
  >
    {children}
  </Badge>
);
