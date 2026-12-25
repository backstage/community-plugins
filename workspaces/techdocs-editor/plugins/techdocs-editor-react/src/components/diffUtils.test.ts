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

import { computeLineDiff, getHunks } from './diffUtils';

describe('computeLineDiff', () => {
  it('computes line-level additions, removals, and context', () => {
    const before = ['line 1', 'line 2', 'line 3'].join('\n');
    const after = ['line 1', 'line 2 edited', 'line 3', 'line 4'].join('\n');

    const diff = computeLineDiff(before, after);
    expect(diff).toEqual([
      { type: 'context', text: 'line 1' },
      { type: 'removed', text: 'line 2' },
      { type: 'added', text: 'line 2 edited' },
      { type: 'context', text: 'line 3' },
      { type: 'added', text: 'line 4' },
    ]);
  });

  it('handles a single-line edit in a 10,000-line file without quadratic allocation', () => {
    const lines = Array.from({ length: 10_000 }, (_, i) => `line ${i}`);
    const edited = [...lines];
    edited[5_000] = 'line 5000 edited';

    const diff = computeLineDiff(lines.join('\n'), edited.join('\n'));
    const hunks = getHunks(diff, 2);

    expect(hunks).toHaveLength(1);
    expect(hunks[0]).toEqual([
      { type: 'context', text: 'line 4998' },
      { type: 'context', text: 'line 4999' },
      { type: 'removed', text: 'line 5000' },
      { type: 'added', text: 'line 5000 edited' },
      { type: 'context', text: 'line 5001' },
      { type: 'context', text: 'line 5002' },
    ]);
  });

  it('falls back cleanly when the changed region exceeds the LCS cell bound', () => {
    const before = Array.from({ length: 600 }, (_, i) => `old ${i}`).join('\n');
    const after = Array.from({ length: 600 }, (_, i) => `new ${i}`).join('\n');

    const diff = computeLineDiff(before, after);
    expect(diff).toHaveLength(1_200);
    expect(diff.slice(0, 600).every(l => l.type === 'removed')).toBe(true);
    expect(diff.slice(600).every(l => l.type === 'added')).toBe(true);
  });
});
