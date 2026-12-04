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

import { ConfigReader } from '@backstage/config';
import type { RadarDefinition } from '@backstage-community/plugin-tech-radar-common';
import {
  parseSourceDocument,
  readCacheTtl,
  readRadarDefinitions,
} from './config';

const urlRadar = {
  id: 'main',
  title: 'Main Radar',
  description: 'The main radar',
  source: { type: 'url', url: 'https://example.com/radar.json' },
};

describe('readRadarDefinitions', () => {
  it('reads a single url-sourced radar', () => {
    const definitions = readRadarDefinitions(
      new ConfigReader({ techRadar: { radars: [urlRadar] } }),
    );

    expect(definitions.radars).toEqual([urlRadar]);
  });

  it('reads all source types', () => {
    const definitions = readRadarDefinitions(
      new ConfigReader({
        techRadar: {
          radars: [
            urlRadar,
            {
              id: 'inline',
              title: 'Inline Radar',
              source: {
                type: 'inline',
                radar: {
                  quadrants: [1, 2, 3, 4].map(id => ({
                    id: `${id}`,
                    name: `Q${id}`,
                  })),
                  rings: [{ id: 'adopt', name: 'Adopt', color: '#93c47d' }],
                  entries: [],
                },
              },
            },
            {
              id: 'docs',
              title: 'Docs Radar',
              source: {
                type: 'techdocs',
                entityRef: 'component:default/tech-radar',
                path: 'radar-manifest.json',
              },
            },
            {
              id: 'entity',
              title: 'Entity Radar',
              source: { type: 'catalog', entityRef: 'component:default/radar' },
            },
          ],
        },
      }),
    );

    expect(definitions.radars.map(d => d.source.type)).toEqual([
      'url',
      'inline',
      'techdocs',
      'catalog',
    ]);
  });

  it('returns an empty list when no radars are configured', () => {
    expect(readRadarDefinitions(new ConfigReader({})).radars).toEqual([]);
  });

  it('rejects an unknown source type', () => {
    expect(() =>
      readRadarDefinitions(
        new ConfigReader({
          techRadar: {
            radars: [{ ...urlRadar, source: { type: 'gcs', bucket: 'b' } }],
          },
        }),
      ),
    ).toThrow(/Invalid techRadar.radars source type "gcs"/);
  });

  it('rejects invalid radar ids', () => {
    expect(() =>
      readRadarDefinitions(
        new ConfigReader({
          techRadar: {
            radars: [{ ...urlRadar, id: 'Not Valid' }],
          },
        }),
      ),
    ).toThrow(/Invalid techRadar.radars configuration/);
  });

  it.each([
    { type: 'url', url: 'ftp://example.com/radar.json' },
    { type: 'url', url: 'https://user:password@example.com/radar.json' },
    {
      type: 'techdocs',
      entityRef: 'component:default/radar',
      path: '../radar.json',
    },
    {
      type: 'techdocs',
      entityRef: 'component:default/radar',
      path: 'data/%2e/radar.json',
    },
    { type: 'catalog', entityRef: 'not-a-full-ref' },
    { type: 'inline', radar: { invalid: true } },
  ])('rejects invalid source configuration %#', source => {
    expect(() =>
      readRadarDefinitions(
        new ConfigReader({
          techRadar: {
            radars: [{ ...urlRadar, source }],
          },
        }),
      ),
    ).toThrow(/Invalid source for configured radar "main"/);
  });

  it('uses Backstage host and path allowlisting for untrusted sources', async () => {
    const config = new ConfigReader({
      backend: {
        reading: { allow: [{ host: 'example.com', paths: ['/radars'] }] },
      },
    });
    const { untrustedUrlReader } = readRadarDefinitions(config);
    const fetch = jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response('{}'));
    try {
      await expect(
        untrustedUrlReader.readUrl('https://example.com/radars/main.json'),
      ).resolves.toBeDefined();
      await expect(
        untrustedUrlReader.readUrl('https://example.com/other/main.json'),
      ).rejects.toThrow(/not allowed/);
      expect(fetch).toHaveBeenCalledTimes(1);
    } finally {
      fetch.mockRestore();
    }
  });

  it('rejects duplicate radar ids', () => {
    expect(() =>
      readRadarDefinitions(
        new ConfigReader({ techRadar: { radars: [urlRadar, urlRadar] } }),
      ),
    ).toThrow(/Duplicate radar id "main"/);
  });
});

describe('readCacheTtl', () => {
  it.each([-1, 0.5, 86401])('rejects invalid TTL %s', seconds => {
    expect(() =>
      readCacheTtl(new ConfigReader({ techRadar: { cacheTtl: { seconds } } })),
    ).toThrow(/cacheTtl.seconds/);
  });
  it('defaults to one hour', () => {
    expect(readCacheTtl(new ConfigReader({}))).toBe(3600 * 1000);
  });

  it('reads the configured seconds', () => {
    expect(
      readCacheTtl(
        new ConfigReader({ techRadar: { cacheTtl: { seconds: 60 } } }),
      ),
    ).toBe(60 * 1000);
  });
});

describe('parseSourceDocument', () => {
  const definition: RadarDefinition = {
    id: 'sample',
    title: 'Sample Radar',
    source: { type: 'inline', radar: {} },
  };

  it('surfaces the underlying validation reason', () => {
    const document = {
      quadrants: [
        { id: 'a', name: 'A' },
        { id: 'b', name: 'B' },
        { id: 'c', name: 'C' },
        { id: 'd', name: 'D' },
      ],
      rings: [{ id: 'adopt', name: 'Adopt', color: '#93c47d' }],
      entries: [{ id: 'x', title: 'X', quadrant: 'a', ring: 'nonexistent' }],
    };

    expect(() => parseSourceDocument(definition, document)).toThrow(
      /does not match any supported format \(upstream: /,
    );
  });
});
