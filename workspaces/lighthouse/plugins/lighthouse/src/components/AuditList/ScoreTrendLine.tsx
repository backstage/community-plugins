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

const WIDTH = 120;
const HEIGHT = 30;
const PADDING = 2;

function scoreColor(score: number): string {
  if (score >= 0.9) return 'var(--bui-fg-success)';
  if (score >= 0.5) return 'var(--bui-fg-warning)';
  return 'var(--bui-fg-danger)';
}

/**
 * A small line chart of scores between 0 and 1, colored by the latest score.
 */
export const ScoreTrendLine = (props: { title: string; data: number[] }) => {
  const { title, data } = props;
  if (data.length === 0) {
    return null;
  }

  const step = data.length > 1 ? (WIDTH - PADDING * 2) / (data.length - 1) : 0;
  const points = data
    .map((value, index) => {
      const x = PADDING + index * step;
      const y = PADDING + (1 - value) * (HEIGHT - PADDING * 2);
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
      <title>{title}</title>
      <polyline
        points={points}
        fill="none"
        stroke={scoreColor(data[data.length - 1])}
        strokeWidth={1}
      />
    </svg>
  );
};
