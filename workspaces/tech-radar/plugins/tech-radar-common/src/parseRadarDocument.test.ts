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
import { MovedState } from './model';
import { parseRadarDocument } from './parseRadarDocument';

const definition = { id: 'main', title: 'Main Radar' };

const communityDocument = {
  title: 'Community Radar',
  quadrants: [
    { id: '1', name: 'Bottom right' },
    { id: '2', name: 'Bottom left' },
    { id: '3', name: 'Top left' },
    { id: '4', name: 'Top right' },
  ],
  rings: [
    { id: 'adopt', name: 'ADOPT', color: '#93c47d' },
    { id: 'trial', name: 'TRIAL', color: '#93d2c2' },
  ],
  entries: [
    {
      id: 'typescript',
      title: 'Typescript',
      key: 'typescript',
      quadrant: '1',
      url: 'https://example.com/ts',
      timeline: [
        { moved: 1, ringId: 'trial', date: '2022-02-08' },
        { moved: '0', ringId: 'adopt', date: '2024-01-01' },
      ],
    },
  ],
};

describe('parseRadarDocument', () => {
  it('passes the upstream loader-response shape through', () => {
    const document = {
      quadrants: [
        { id: 'a', name: 'A' },
        { id: 'b', name: 'B' },
        { id: 'c', name: 'C' },
        { id: 'd', name: 'D' },
      ],
      rings: [{ id: 'adopt', name: 'Adopt', color: '#93c47d' }],
      entries: [
        {
          key: 'x',
          id: 'x',
          title: 'X',
          quadrant: 'a',
          timeline: [{ ringId: 'adopt', date: '2024-01-01' }],
        },
      ],
    };
    const radar = parseRadarDocument(definition, document);
    expect(radar.entries[0].id).toBe('x');
    expect(radar.entries[0].timeline[0].ringId).toBe('adopt');
    expect(radar.entries[0].timeline[0].date).toBeInstanceOf(Date);
  });

  it('parses the community dialect', () => {
    const radar = parseRadarDocument(definition, communityDocument);
    expect(radar.entries[0].id).toBe('typescript');
    expect(radar.entries[0].links).toEqual([
      { url: 'https://example.com/ts', title: 'Learn more' },
    ]);
    // timeline sorted ascending; string moved folds to direction
    expect(radar.entries[0].timeline.map(s => s.ringId)).toEqual([
      'trial',
      'adopt',
    ]);
    expect(radar.entries[0].timeline[0].moved).toBe(MovedState.Up);
    expect(radar.entries[0].timeline[1].moved).toBe(MovedState.NoChange);
  });

  it('normalizes non-upstream moved variants in the community dialect', () => {
    const radar = parseRadarDocument(definition, {
      ...communityDocument,
      entries: [
        {
          ...communityDocument.entries[0],
          id: 'variants',
          key: 'variants',
          timeline: [
            { moved: null, ringId: 'trial', date: '2024-01-01' },
            { moved: 2, ringId: 'adopt', date: '2024-02-01' },
            { moved: 'up', ringId: 'trial', date: '2024-03-01' },
            { moved: 'down', ringId: 'trial', date: '2024-04-01' },
            { moved: 'weird', ringId: 'adopt', date: '2024-05-01' },
            { ringId: 'trial', date: '2024-06-01' },
          ],
        },
      ],
    });
    expect(radar.entries[0].timeline.map(snapshot => snapshot.moved)).toEqual([
      MovedState.NoChange,
      MovedState.Up,
      MovedState.Up,
      MovedState.Down,
      MovedState.NoChange,
      MovedState.NoChange,
    ]);
  });

  it('parses the internal manifest dialect', () => {
    const radar = parseRadarDocument(definition, {
      'languages/go': {
        id: 'go',
        category: 'languages',
        lifecycle: 'use',
        title: 'Go',
        url: 'https://go.dev',
      },
    });
    expect(radar.entries[0].id).toBe('go');
    expect(radar.entries[0].quadrant).toBe('languages');
    expect(radar.entries[0].timeline[0].ringId).toBe('use');
  });

  it('reports why each dialect failed', () => {
    expect(() => parseRadarDocument(definition, { nope: true })).toThrow(
      /upstream: .*; community: .*; internal manifest: /,
    );
  });
});
