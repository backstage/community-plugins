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
import {
  ConfluenceCollatorFactory,
  ConfluenceCollatorFactoryOptions,
} from './ConfluenceCollatorFactory';
import {
  mockServices,
  registerMswTestHooks,
} from '@backstage/backend-test-utils';
import { TestPipeline } from '@backstage/plugin-search-backend-node';
import { ConfigReader } from '@backstage/config';
import { setupServer } from 'msw/node';
import { rest, RestRequest } from 'msw';

const logger = mockServices.logger.mock();

const BASE_URL = 'http://confluence.example.com';
const CONFLUENCE_API_PATH = '/rest/api/content/search';

/* eslint jest/expect-expect: ["warn", { "assertFunctionNames": ["expect", "testSearchQuery"] }]  */
const testSearchQuery = (
  request: RestRequest | undefined,
  expectedSearch: unknown,
) => {
  if (!request) {
    expect(request).not.toBeFalsy();
    return;
  }

  const executedSearch: { [key: string]: string } = {};
  request.url.searchParams.forEach((value: string, key: string) => {
    executedSearch[key] = value;
  });
  expect(executedSearch).toEqual(expectedSearch);
};

describe('ConfluenceCollatorFactory', () => {
  const config = new ConfigReader({
    confluence: {
      default: {
        baseUrl: BASE_URL,
        auth: {
          type: 'basic',
          token: 'AA',
          email: 'user@example.com',
        },
      },
    },
  });
  const options: ConfluenceCollatorFactoryOptions = {
    logger,
  };
  const factory = ConfluenceCollatorFactory.fromConfig(config, options);

  const worker = setupServer();
  registerMswTestHooks(worker);

  it('has expected collator factory type', () => {
    expect(factory.type).toBe('confluence');
  });

  it('throws if auth fields are missing based on provided type', () => {
    // missing email
    const malformedBasicAuthConfig = new ConfigReader({
      confluence: {
        default: {
          baseUrl: BASE_URL,
          auth: {
            type: 'basic',
            token: 'AA',
          },
        },
      },
    });
    expect(() =>
      ConfluenceCollatorFactory.fromConfig(malformedBasicAuthConfig, options),
    ).toThrow();

    // missing password
    const malformedUserpassAuthConfig = new ConfigReader({
      confluence: {
        default: {
          baseUrl: BASE_URL,
          auth: {
            type: 'userpass',
            username: 'user',
          },
        },
      },
    });
    expect(() =>
      ConfluenceCollatorFactory.fromConfig(
        malformedUserpassAuthConfig,
        options,
      ),
    ).toThrow();

    // missing token
    const malformedBearerAuthConfig = new ConfigReader({
      confluence: {
        default: {
          baseUrl: BASE_URL,
          auth: {
            type: 'bearer',
          },
        },
      },
    });
    expect(() =>
      ConfluenceCollatorFactory.fromConfig(malformedBearerAuthConfig, options),
    ).toThrow();
  });

  it('uses default CQL query when `spaces` & `query` are both omitted from config', async () => {
    let request;
    worker.use(
      rest.get(BASE_URL + CONFLUENCE_API_PATH, (req, res, ctx) => {
        request = req;

        return res(ctx.status(200), ctx.json({}));
      }),
    );

    const collator = await factory.getCollator();
    const pipeline = TestPipeline.fromCollator(collator);
    await pipeline.execute();
    const expectedSearch = {
      limit: '1000',
      status: 'current',
      expand: 'body.storage,space,ancestors,version',
      cql: 'type IN (page, blogpost, comment, attachment)',
    };
    testSearchQuery(request, expectedSearch);
  });

  it('combines values from `spaces` & `query` when both are present in config', async () => {
    const configWithQuery = new ConfigReader({
      confluence: {
        default: {
          baseUrl: BASE_URL,
          auth: {
            type: 'basic',
            token: 'AA',
            email: 'user@example.com',
          },
          spaces: ['SPACE1', 'SPACE2'],
          query: 'type = page',
        },
      },
    });
    const factoryWithConfig = ConfluenceCollatorFactory.fromConfig(
      configWithQuery,
      options,
    );
    let request;
    worker.use(
      rest.get(BASE_URL + CONFLUENCE_API_PATH, (req, res, ctx) => {
        request = req;

        return res(ctx.status(200), ctx.json({}));
      }),
    );

    const collator = await factoryWithConfig.getCollator();
    const pipeline = TestPipeline.fromCollator(collator);
    await pipeline.execute();
    const expectedSearch = {
      limit: '1000',
      status: 'current',
      expand: 'body.storage,space,ancestors,version',
      cql: '(space="SPACE1" or space="SPACE2") and (type = page)',
    };
    testSearchQuery(request, expectedSearch);
  });

  it('uses only spaces when only spaces is present in config', async () => {
    const configWithSpacesOnly = new ConfigReader({
      confluence: {
        default: {
          baseUrl: BASE_URL,
          auth: {
            type: 'basic',
            token: 'AA',
            email: 'user@example.com',
          },
          spaces: ['SPACE1', 'SPACE2'],
        },
      },
    });
    const factoryWithConfig = ConfluenceCollatorFactory.fromConfig(
      configWithSpacesOnly,
      options,
    );
    let request;
    worker.use(
      rest.get(BASE_URL + CONFLUENCE_API_PATH, (req, res, ctx) => {
        request = req;
        return res(ctx.status(200), ctx.json({}));
      }),
    );

    const collator = await factoryWithConfig.getCollator();
    const pipeline = TestPipeline.fromCollator(collator);
    await pipeline.execute();
    const expectedSearch = {
      limit: '1000',
      status: 'current',
      expand: 'body.storage,space,ancestors,version',
      cql: 'space="SPACE1" or space="SPACE2"',
    };
    testSearchQuery(request, expectedSearch);
  });

  it('uses only query when only query is present in config', async () => {
    const configWithQueryOnly = new ConfigReader({
      confluence: {
        default: {
          baseUrl: BASE_URL,
          auth: {
            type: 'basic',
            token: 'AA',
            email: 'user@example.com',
          },
          query: '() and (type = page)',
        },
      },
    });
    const factoryWithConfig = ConfluenceCollatorFactory.fromConfig(
      configWithQueryOnly,
      options,
    );
    let request;
    worker.use(
      rest.get(BASE_URL + CONFLUENCE_API_PATH, (req, res, ctx) => {
        request = req;
        return res(ctx.status(200), ctx.json({}));
      }),
    );

    const collator = await factoryWithConfig.getCollator();
    const pipeline = TestPipeline.fromCollator(collator);
    await pipeline.execute();
    const expectedSearch = {
      limit: '1000',
      status: 'current',
      expand: 'body.storage,space,ancestors,version',
      cql: '() and (type = page)',
    };
    testSearchQuery(request, expectedSearch);
  });

  it('indexes documents straight from paginated search results', async () => {
    const requests: string[] = [];
    let nextPageExpand: string | null = null;
    const doc = (id: string, title: string) => ({
      id,
      title,
      status: 'current',
      _links: { webui: `/spaces/SPACE1/pages/${id}` },
      body: {
        storage: {
          value: `<p>Hello <b>${title}</b> > 1</p><<script>script>`,
        },
      },
      space: {
        key: 'SPACE1',
        name: 'Space One',
        _links: { webui: '/spaces/SPACE1' },
      },
      ancestors: [
        {
          id: '1',
          title: 'Parent',
          _links: { webui: '/spaces/SPACE1/pages/1' },
        },
      ],
      version: {
        by: { publicName: 'Jane Doe' },
        when: '2026-12-01T00:00:00.000Z',
        friendlyWhen: 'Dec 01, 2026',
      },
    });
    worker.use(
      rest.get(BASE_URL + CONFLUENCE_API_PATH, (req, res, ctx) => {
        requests.push(req.url.toString());
        if (req.url.searchParams.get('cursor')) {
          nextPageExpand = req.url.searchParams.get('expand');
          return res(
            ctx.json({
              results: [
                doc('3', 'Second'),
                { ...doc('4', 'Old'), status: 'historical' },
              ],
              _links: { base: BASE_URL },
            }),
          );
        }
        return res(
          ctx.json({
            results: [doc('2', 'First')],
            _links: {
              base: BASE_URL,
              next: '/rest/api/content/search?cql=type%3Dpage&cursor=abc',
            },
          }),
        );
      }),
      rest.get(`${BASE_URL}/rest/api/content/:id`, (_req, res, ctx) =>
        res(ctx.status(410)),
      ),
    );

    const collator = await factory.getCollator();
    const { documents } = await TestPipeline.fromCollator(collator).execute();

    expect(requests).toHaveLength(2);
    // The next link omits `expand`, so the collator must add it back
    expect(nextPageExpand).toBe('body.storage,space,ancestors,version');
    expect(documents).toEqual([
      {
        title: 'First',
        text: 'Hello First > 1script>',
        location: `${BASE_URL}/spaces/SPACE1/pages/2`,
        spaceKey: 'SPACE1',
        spaceName: 'Space One',
        ancestors: [
          { title: 'Space One', location: `${BASE_URL}/spaces/SPACE1` },
          { title: 'Parent', location: `${BASE_URL}/spaces/SPACE1/pages/1` },
        ],
        lastModifiedBy: 'Jane Doe',
        lastModified: '2026-12-01T00:00:00.000Z',
        lastModifiedFriendly: 'Dec 01, 2026',
      },
      expect.objectContaining({
        title: 'Second',
        location: `${BASE_URL}/spaces/SPACE1/pages/3`,
      }),
    ]);
  });

  it('fails the run when documents are found but none can be indexed', async () => {
    worker.use(
      rest.get(BASE_URL + CONFLUENCE_API_PATH, (_req, res, ctx) =>
        res(
          ctx.json({
            results: [
              { id: '1', title: 'Broken', status: 'current', _links: {} },
              { id: '2', title: 'Broken', status: 'current', _links: {} },
            ],
            _links: { base: BASE_URL },
          }),
        ),
      ),
    );

    const collected: unknown[] = [];
    await expect(async () => {
      for await (const document of factory.execute()) {
        collected.push(document);
      }
    }).rejects.toThrow(
      'Failed to index all 2 Confluence documents found by the search',
    );
    expect(collected).toEqual([]);
  });
});
