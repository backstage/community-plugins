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

import { Readable } from 'node:stream';
import { CacheService } from '@backstage/backend-plugin-api';
import type { JsonValue } from '@backstage/types';
import { mockCredentials, mockServices } from '@backstage/backend-test-utils';
import { ConflictError, InputError, NotFoundError } from '@backstage/errors';
import { catalogServiceMock } from '@backstage/plugin-catalog-node/testUtils';
import { RadarDataLoader } from './loader';
import type { RadarStore, StoredRadar } from './store';
import { MAX_RADAR_BYTES } from './config';
import type { RadarDefinition } from '@backstage-community/plugin-tech-radar-common';

const urlDefinition: RadarDefinition = {
  id: 'main',
  title: 'Main Radar',
  source: { type: 'url', url: 'https://example.com/radar.json' },
};

const catalogDefinition: RadarDefinition = {
  id: 'entity',
  title: 'Entity Radar',
  source: { type: 'catalog', entityRef: 'component:default/radar-holder' },
};

const inlineDefinition: RadarDefinition = {
  id: 'inline',
  title: 'Inline Radar',
  source: {
    type: 'inline',
    radar: {
      title: 'Inline Radar',
      quadrants: [
        { id: '1', name: 'One' },
        { id: '2', name: 'Two' },
        { id: '3', name: 'Three' },
        { id: '4', name: 'Four' },
      ],
      rings: [{ id: 'adopt', name: 'Adopt', color: '#93c47d' }],
      entries: [],
    },
  },
};

const communityRadarJson = {
  title: 'Community Radar',
  quadrants: [
    { id: '1', name: 'One' },
    { id: '2', name: 'Two' },
    { id: '3', name: 'Three' },
    { id: '4', name: 'Four' },
  ],
  rings: [{ id: 'adopt', name: 'Adopt', color: '#93c47d' }],
  entries: [
    {
      id: 'typescript',
      title: 'Typescript',
      quadrant: '1',
      timeline: [{ moved: 1, ringId: 'adopt', date: '2024-01-01' }],
    },
  ],
};

function emptyStore(): RadarStore {
  return {
    list: jest.fn().mockResolvedValue([]),
    get: jest.fn().mockResolvedValue(undefined),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn().mockResolvedValue(undefined),
  } as unknown as RadarStore;
}

function makeMemoryCache(): CacheService {
  const store = new Map<string, JsonValue>();
  return {
    get: async <TValue extends JsonValue>(key: string) =>
      store.get(key) as TValue | undefined,
    set: async (key: string, value: JsonValue) => {
      store.set(key, value);
    },
    delete: async (key: string) => {
      store.delete(key);
    },
    withOptions: () => {
      throw new Error('not implemented');
    },
  };
}

function makeLoader(
  definitions: RadarDefinition[],
  overrides?: {
    readUrl?: jest.Mock;
    readUntrustedUrl?: jest.Mock;
    cacheTtlMs?: number;
    catalog?: Partial<ReturnType<typeof catalogServiceMock.mock>>;
    cache?: CacheService;
    store?: RadarStore;
  },
) {
  const readUrl =
    overrides?.readUrl ??
    jest.fn().mockResolvedValue({
      buffer: async () => Buffer.from(JSON.stringify(communityRadarJson)),
    });

  return RadarDataLoader.create({
    definitions: {
      radars: definitions,
      untrustedUrlReader: { readUrl: overrides?.readUntrustedUrl ?? readUrl },
      readingPolicyRevision: 'test-policy',
    },
    store: overrides?.store ?? emptyStore(),
    cache: overrides?.cache ?? makeMemoryCache(),
    cacheTtlMs: overrides?.cacheTtlMs ?? 3600_000,
    urlReader: mockServices.urlReader.mock({ readUrl }),
    discovery: mockServices.discovery.mock({
      getBaseUrl: async () => 'http://localhost:7007/api/techdocs',
    }),
    catalog: catalogServiceMock.mock({
      getEntityByRef: jest.fn().mockResolvedValue({
        metadata: {
          name: 'radar-holder',
          annotations: {
            'backstage.io/tech-radar': 'https://example.com/entity-radar.json',
          },
        },
      }),
      ...(overrides?.catalog ?? {}),
    }),
    auth: mockServices.auth.mock({
      getOwnServiceCredentials: async () => mockCredentials.service(),
      getPluginRequestToken: async () => ({ token: 'test-token' }),
    }),
    logger: mockServices.logger.mock(),
  });
}

describe('RadarDataLoader', () => {
  it('lists configured radars as summaries', async () => {
    const loader = makeLoader([urlDefinition, catalogDefinition]);

    expect(await loader.listRadars()).toEqual([
      {
        id: 'main',
        title: 'Main Radar',
        description: undefined,
        managedBy: 'config',
      },
      {
        id: 'entity',
        title: 'Entity Radar',
        description: undefined,
        managedBy: 'config',
      },
    ]);
  });

  it('throws NotFoundError for unknown radar ids', async () => {
    const loader = makeLoader([urlDefinition]);

    await expect(loader.getRadar('nope')).rejects.toThrow(NotFoundError);
  });

  it('loads inline sources directly from configuration', async () => {
    const loader = makeLoader([inlineDefinition]);

    const radar = await loader.getRadar('inline');

    expect(radar.title).toBe('Inline Radar');
    expect(radar.quadrants).toHaveLength(4);
  });

  it('loads url sources through the UrlReader', async () => {
    const readUrl = jest.fn().mockResolvedValue({
      buffer: async () => Buffer.from(JSON.stringify(communityRadarJson)),
    });
    const loader = makeLoader([urlDefinition], { readUrl });

    const radar = await loader.getRadar('main');

    expect(readUrl).toHaveBeenCalledWith('https://example.com/radar.json', {
      signal: expect.any(AbortSignal),
    });
    expect(radar.id).toBe('main');
    expect(radar.entries[0]).toMatchObject({
      id: 'typescript',
      timeline: [expect.objectContaining({ ringId: 'adopt' })],
    });
  });

  it('caches loaded radar data', async () => {
    const readUrl = jest.fn().mockResolvedValue({
      buffer: async () => Buffer.from(JSON.stringify(communityRadarJson)),
    });
    const loader = makeLoader([urlDefinition], { readUrl });

    await loader.getRadar('main');
    await loader.getRadar('main');

    expect(readUrl).toHaveBeenCalledTimes(1);
  });

  it('bypasses the cache when the TTL is zero', async () => {
    const cache = makeMemoryCache();
    const lookup = jest.spyOn(cache, 'get');
    const write = jest.spyOn(cache, 'set');
    const loader = makeLoader([urlDefinition], { cache, cacheTtlMs: 0 });

    await loader.getRadar('main');
    expect(lookup).not.toHaveBeenCalled();
    expect(write).not.toHaveBeenCalled();
  });

  it('rejects oversized streams without buffering through the reader', async () => {
    const buffer = jest.fn();
    const stream = Readable.from([
      Buffer.alloc(MAX_RADAR_BYTES),
      Buffer.from('x'),
    ]);
    const readUrl = jest
      .fn()
      .mockResolvedValue({ stream: () => stream, buffer });
    const loader = makeLoader([urlDefinition], { readUrl });

    await expect(loader.getRadar('main')).rejects.toThrow(InputError);
    expect(buffer).not.toHaveBeenCalled();
    expect(stream.destroyed).toBe(true);
  });

  it('wraps UrlReader failures in InputError', async () => {
    const readUrl = jest.fn().mockRejectedValue(new Error('blocked'));
    const loader = makeLoader([urlDefinition], { readUrl });

    await expect(loader.getRadar('main')).rejects.toThrow(InputError);
  });

  it('reads an encoded TechDocs path without following redirects', async () => {
    const fetch = jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(JSON.stringify(communityRadarJson)));
    try {
      const loader = makeLoader([
        {
          id: 'docs',
          title: 'Docs',
          source: {
            type: 'techdocs',
            entityRef: 'Component:Default/Radar',
            path: 'data/radar preview.json',
          },
        },
      ]);
      await expect(loader.getRadar('docs')).resolves.toMatchObject({
        id: 'docs',
      });
      expect(fetch).toHaveBeenCalledWith(
        'http://localhost:7007/api/techdocs/static/docs/component/default/radar/data/radar%20preview.json',
        expect.objectContaining({
          redirect: 'error',
          headers: { Authorization: 'Bearer test-token' },
        }),
      );
    } finally {
      fetch.mockRestore();
    }
  });

  it('resolves catalog sources through the entity annotation', async () => {
    const readUrl = jest.fn().mockResolvedValue({
      buffer: async () => Buffer.from(JSON.stringify(communityRadarJson)),
    });
    const getEntityByRef = jest.fn().mockResolvedValue({
      metadata: {
        name: 'radar-holder',
        annotations: {
          'backstage.io/tech-radar': 'https://example.com/entity-radar.json',
        },
      },
    });
    const integratedReader = jest.fn();
    const loader = makeLoader([catalogDefinition], {
      readUrl: integratedReader,
      readUntrustedUrl: readUrl,
      catalog: { getEntityByRef },
    });

    const radar = await loader.getRadar('entity');

    expect(getEntityByRef).toHaveBeenCalledWith(
      'component:default/radar-holder',
      expect.objectContaining({ credentials: expect.anything() }),
    );
    expect(readUrl).toHaveBeenCalledWith(
      'https://example.com/entity-radar.json',
      { signal: expect.any(AbortSignal) },
    );
    expect(integratedReader).not.toHaveBeenCalled();
    expect(radar.id).toBe('entity');
  });

  it('rejects catalog entities without the radar annotation', async () => {
    const loader = makeLoader([catalogDefinition], {
      catalog: {
        getEntityByRef: jest.fn().mockResolvedValue({
          metadata: { name: 'radar-holder', annotations: {} },
        }),
      },
    });

    await expect(loader.getRadar('entity')).rejects.toThrow(
      /has no "backstage.io\/tech-radar" annotation/,
    );
  });

  it('rejects catalog sources when the entity does not exist', async () => {
    const loader = makeLoader([catalogDefinition], {
      catalog: {
        getEntityByRef: jest.fn().mockResolvedValue(undefined),
      },
    });

    await expect(loader.getRadar('entity')).rejects.toThrow(NotFoundError);
  });

  describe('database-managed radars', () => {
    const storedDefinition: StoredRadar = {
      id: 'ui-radar',
      revision: 'first',
      title: 'UI Radar',
      source: {
        type: 'inline',
        radar: communityRadarJson as Record<string, unknown>,
      },
    };

    function makeStore(overrides?: Partial<RadarStore>): RadarStore {
      return {
        list: jest.fn().mockResolvedValue([storedDefinition]),
        get: jest
          .fn()
          .mockImplementation(async (radarId: string) =>
            radarId === 'ui-radar' ? storedDefinition : undefined,
          ),
        create: jest.fn().mockResolvedValue(storedDefinition),
        update: jest.fn().mockResolvedValue(storedDefinition),
        remove: jest.fn().mockResolvedValue(undefined),
        ...overrides,
      } as unknown as RadarStore;
    }

    it('lists stored radars as database-managed summaries', async () => {
      const loader = makeLoader([], { store: makeStore() });

      expect(await loader.listRadars()).toEqual([
        {
          id: 'ui-radar',
          title: 'UI Radar',
          description: undefined,
          entryCount: 1,
          managedBy: 'database',
          createdAt: undefined,
        },
      ]);
    });

    it('serves stored radars through getRadar', async () => {
      const loader = makeLoader([], { store: makeStore() });

      const radar = await loader.getRadar('ui-radar');
      expect(radar.title).toBe('UI Radar');
    });

    it('gives config radars precedence over stored radars on id conflicts', async () => {
      const configRadar: RadarDefinition = {
        id: 'ui-radar',
        title: 'Config Radar',
        source: {
          type: 'inline',
          radar: communityRadarJson as Record<string, unknown>,
        },
      };
      const loader = makeLoader([configRadar], { store: makeStore() });

      const radars = await loader.listRadars();
      expect(radars).toEqual([
        {
          id: 'ui-radar',
          title: 'Config Radar',
          description: undefined,
          entryCount: 1,
          managedBy: 'config',
        },
      ]);
      const radar = await loader.getRadar('ui-radar');
      expect(radar.title).toBe('Config Radar');
    });

    it('creates radars through the store after validation', async () => {
      const store = makeStore();
      const loader = makeLoader([], { store });

      await loader.createRadar(
        {
          id: 'fresh',
          title: 'Fresh',
          source: { type: 'inline', document: communityRadarJson },
        },
        'user:default/someone',
      );

      expect(store.create).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'fresh' }),
        'user:default/someone',
      );
    });

    it('rejects creating a radar with an existing id', async () => {
      const loader = makeLoader([], {
        store: makeStore({
          create: jest.fn().mockRejectedValue(new ConflictError()),
        }),
      });

      await expect(
        loader.createRadar(
          {
            id: 'ui-radar',
            title: 'Dup',
            source: { type: 'inline', document: communityRadarJson },
          },
          'user:default/someone',
        ),
      ).rejects.toThrow(ConflictError);
    });

    it('rejects editing or deleting config-managed radars', async () => {
      const configRadar: RadarDefinition = {
        id: 'config-radar',
        title: 'Config Radar',
        source: {
          type: 'inline',
          radar: communityRadarJson as Record<string, unknown>,
        },
      };
      const loader = makeLoader([configRadar], { store: makeStore() });

      await expect(
        loader.updateRadar('config-radar', {
          id: 'config-radar',
          title: 'X',
          source: { type: 'inline', document: communityRadarJson },
        }),
      ).rejects.toThrow(ConflictError);
      await expect(loader.deleteRadar('config-radar')).rejects.toThrow(
        ConflictError,
      );
    });

    it('rejects updates for unknown radar ids', async () => {
      const loader = makeLoader([], {
        store: makeStore({
          update: jest.fn().mockRejectedValue(new NotFoundError()),
        }),
      });

      await expect(
        loader.updateRadar('missing', {
          id: 'missing',
          title: 'X',
          source: { type: 'inline', document: communityRadarJson },
        }),
      ).rejects.toThrow(NotFoundError);
    });

    it('does not persist a URL source rejected by the allowlist reader', async () => {
      const store = makeStore();
      const readUrl = jest.fn();
      const readUntrustedUrl = jest
        .fn()
        .mockRejectedValue(new Error('not allowed'));
      const loader = makeLoader([], { store, readUrl, readUntrustedUrl });

      await expect(
        loader.createRadar(
          {
            id: 'url-radar',
            title: 'URL',
            source: {
              type: 'url',
              url: 'https://example.com/radar.json',
            },
          },
          'user:default/someone',
        ),
      ).rejects.toThrow(InputError);
      expect(store.create).not.toHaveBeenCalled();
      expect(readUrl).not.toHaveBeenCalled();
    });

    it('ignores a stale cache write from a read that overlapped an update', async () => {
      const cache = makeMemoryCache();
      const store = makeStore();
      const set = cache.set.bind(cache);
      let resume!: () => void;
      let enteredCache!: () => void;
      const writing = new Promise<void>(resolve => {
        enteredCache = resolve;
      });
      jest.spyOn(cache, 'set').mockImplementationOnce(async (...args) => {
        enteredCache();
        await new Promise<void>(resolve => {
          resume = resolve;
        });
        await set(...args);
      });
      const loader = makeLoader([], { store, cache });
      const oldRead = loader.getRadar('ui-radar');
      await writing;
      jest.mocked(store.get).mockResolvedValue({
        ...storedDefinition,
        title: 'Edited',
        revision: 'second',
      });
      expect((await loader.getRadar('ui-radar')).title).toBe('Edited');
      resume();
      expect((await oldRead).title).toBe(storedDefinition.title);
      expect((await loader.getRadar('ui-radar')).title).toBe('Edited');
    });

    it('rejects invalid inline documents on create', async () => {
      const loader = makeLoader([], { store: makeStore() });

      await expect(
        loader.createRadar(
          {
            id: 'broken',
            title: 'Broken',
            source: { type: 'inline', document: { nope: true } },
          },
          'user:default/someone',
        ),
      ).rejects.toThrow(InputError);
    });
  });
});
