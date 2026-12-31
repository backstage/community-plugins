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
import { RiGroupLine, RiUserLine } from '@remixicon/react';
import styles from './EntityIcon.module.css';

interface EntityIconProps {
  /** Catalog entity kind, `Group` or `User` */
  kind: string;
}

/**
 * Round icon that tells users and groups apart. It is decorative: the name
 * next to it carries the meaning for screen readers.
 */
export const EntityIcon = ({ kind }: EntityIconProps) => {
  const isGroup = kind === 'Group';
  return (
    <div
      aria-hidden="true"
      className={`${styles.icon} ${isGroup ? styles.group : styles.user}`}
    >
      {isGroup ? <RiGroupLine size={20} /> : <RiUserLine size={20} />}
    </div>
  );
};
