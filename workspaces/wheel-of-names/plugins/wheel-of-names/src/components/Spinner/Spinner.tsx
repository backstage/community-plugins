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
import styles from './Spinner.module.css';

interface SpinnerProps {
  /** Accessible name announced by screen readers */
  label: string;
  /** Diameter in pixels */
  size?: number;
}

/**
 * Indeterminate loading indicator.
 *
 * Backstage UI has no circular progress component, so this is a small
 * CSS-only replacement for the Material UI `CircularProgress` it replaces.
 */
export const Spinner = ({ label, size = 20 }: SpinnerProps) => (
  <div
    role="progressbar"
    aria-label={label}
    className={styles.spinner}
    style={{ width: size, height: size }}
  />
);
