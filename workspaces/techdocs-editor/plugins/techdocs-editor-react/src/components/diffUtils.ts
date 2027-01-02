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

/** A single line in a unified diff. */
export type DiffLine =
  | { type: 'context'; text: string }
  | { type: 'added'; text: string }
  | { type: 'removed'; text: string };

/**
 * Maximum number of DP table cells (~1 MB using Int32Array) allowed for
 * exact LCS diffing of the changed middle region. Beyond this threshold,
 * `computeLineDiff` falls back to a linear-memory replacement diff so large
 * files never freeze or exhaust browser memory on the rendering thread.
 */
const MAX_LCS_CELLS = 250_000;

/**
 * Compute a line-level unified diff between `before` and `after`.
 * Trims common prefix/suffix in O(n) and bounds DP memory via `MAX_LCS_CELLS`.
 */
export function computeLineDiff(before: string, after: string): DiffLine[] {
  const a = before.split('\n');
  const b = after.split('\n');

  // Trim identical prefix and suffix in linear time and O(1) extra memory.
  let prefix = 0;
  const minLen = Math.min(a.length, b.length);
  while (prefix < minLen && a[prefix] === b[prefix]) {
    prefix++;
  }

  let suffix = 0;
  while (
    suffix < minLen - prefix &&
    a[a.length - 1 - suffix] === b[b.length - 1 - suffix]
  ) {
    suffix++;
  }

  const result: DiffLine[] = [];
  for (let k = 0; k < prefix; k++) {
    result.push({ type: 'context', text: a[k] });
  }

  const aStart = prefix;
  const aEnd = a.length - suffix;
  const bStart = prefix;
  const bEnd = b.length - suffix;
  const m = aEnd - aStart;
  const n = bEnd - bStart;

  if (m === 0) {
    for (let j = bStart; j < bEnd; j++) {
      result.push({ type: 'added', text: b[j] });
    }
  } else if (n === 0) {
    for (let i = aStart; i < aEnd; i++) {
      result.push({ type: 'removed', text: a[i] });
    }
  } else if (m * n > MAX_LCS_CELLS) {
    // Bounded-memory fallback for massive changed regions.
    for (let i = aStart; i < aEnd; i++) {
      result.push({ type: 'removed', text: a[i] });
    }
    for (let j = bStart; j < bEnd; j++) {
      result.push({ type: 'added', text: b[j] });
    }
  } else {
    const cols = n + 1;
    const dp = new Int32Array((m + 1) * cols);
    for (let i = m - 1; i >= 0; i--) {
      const rowOffset = i * cols;
      const nextRowOffset = (i + 1) * cols;
      for (let j = n - 1; j >= 0; j--) {
        if (a[aStart + i] === b[bStart + j]) {
          dp[rowOffset + j] = dp[nextRowOffset + j + 1] + 1;
        } else {
          const down = dp[nextRowOffset + j];
          const right = dp[rowOffset + j + 1];
          dp[rowOffset + j] = down >= right ? down : right;
        }
      }
    }

    let i = 0;
    let j = 0;
    while (i < m || j < n) {
      if (i < m && j < n && a[aStart + i] === b[bStart + j]) {
        result.push({ type: 'context', text: a[aStart + i] });
        i++;
        j++;
      } else if (
        i < m &&
        (j >= n || dp[(i + 1) * cols + j] >= dp[i * cols + j + 1])
      ) {
        result.push({ type: 'removed', text: a[aStart + i] });
        i++;
      } else {
        result.push({ type: 'added', text: b[bStart + j] });
        j++;
      }
    }
  }

  for (let k = a.length - suffix; k < a.length; k++) {
    result.push({ type: 'context', text: a[k] });
  }

  return result;
}

/** Group diff lines into hunks of changed lines ± `context` surrounding lines. */
export function getHunks(lines: DiffLine[], context = 3): DiffLine[][] {
  const visible = new Set<number>();
  lines.forEach((l, idx) => {
    if (l.type !== 'context') {
      for (
        let k = Math.max(0, idx - context);
        k <= Math.min(lines.length - 1, idx + context);
        k++
      ) {
        visible.add(k);
      }
    }
  });
  if (visible.size === 0) return [];

  const sorted = Array.from(visible).sort((a, b) => a - b);
  const hunks: DiffLine[][] = [];
  let hunk: DiffLine[] = [];
  let prev = -2;
  for (const idx of sorted) {
    if (idx !== prev + 1 && hunk.length > 0) {
      hunks.push(hunk);
      hunk = [];
    }
    hunk.push(lines[idx]);
    prev = idx;
  }
  if (hunk.length > 0) hunks.push(hunk);
  return hunks;
}
