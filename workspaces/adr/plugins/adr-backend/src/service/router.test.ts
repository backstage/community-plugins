/*
 * Copyright 2022 The Backstage Authors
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

import express from 'express';
import request from 'supertest';
import { createRouter } from './router';
import {
  CacheService,
  LoggerService,
  UrlReaderService,
  UrlReaderServiceReadTreeResponse,
  UrlReaderServiceReadTreeResponseFile,
  UrlReaderServiceReadUrlResponse,
} from '@backstage/backend-plugin-api';
import {
  mockCredentials,
  mockErrorHandler,
  mockServices,
} from '@backstage/backend-test-utils';
import { catalogServiceMock } from '@backstage/plugin-catalog-node/testUtils';
import { Entity } from '@backstage/catalog-model';
import { NotModifiedError } from '@backstage/errors';
import {
  ANNOTATION_ADR_LOCATION,
  AdrInfoParser,
} from '@backstage-community/plugin-adr-common';

const listEndpointName = '/list';
const fileEndpointName = '/file';
const imageEndpointName = '/image';

const repoUrl = 'https://github.com/org/service/tree/main';
const adrsUrl = `${repoUrl}/docs/adrs`;

const createEntity = (
  name: string,
  sourceLocation: string,
  adrLocation?: string,
): Entity => ({
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'Component',
  metadata: {
    name,
    namespace: 'default',
    annotations: {
      'backstage.io/source-location': `url:${sourceLocation}`,
      ...(adrLocation ? { [ANNOTATION_ADR_LOCATION]: adrLocation } : {}),
    },
  },
});

const entities = [
  createEntity('service', `${repoUrl}/`, 'docs/adrs'),
  createEntity('no-adrs', `${repoUrl}/`),
  createEntity(
    'other-repo',
    `${repoUrl}/`,
    'https://github.com/org/other/tree/main/docs/adrs',
  ),
  createEntity(
    'azure',
    'https://dev.azure.com/organization/project/_git/my.beautiful.service',
    'documentation/adrs',
  ),
  createEntity(
    'gitlab',
    'https://gitlab.com/org/service/-/tree/main/',
    'docs/adrs',
  ),
];

const serviceRef = 'component:default/service';

const makeBufferFromString = (string: string) => async () =>
  Buffer.from(string);

const makeEtagFromString = (string: string) => {
  const crypto = require('crypto');
  return crypto.createHash('md5', string).digest('hex');
};

const testingUrlFakeFileTree: UrlReaderServiceReadTreeResponseFile[] = [
  {
    path: 'folder/testFile001.txt',
    content: makeBufferFromString('folder/testFile001.txt content'),
  },
  {
    path: 'testFile001.txt',
    content: makeBufferFromString('testFile002.txt content'),
  },
  {
    path: 'testFile002.txt',
    content: makeBufferFromString('testFile001.txt content'),
  },
  {
    path: '.gitkeep',
    content: makeBufferFromString(''),
  },
];

const makeFileContent = async (fileContent: string) => {
  const result: UrlReaderServiceReadUrlResponse = {
    buffer: makeBufferFromString(fileContent),
    etag: makeEtagFromString(fileContent),
  };
  return result;
};

const testFileOneContent = 'testFileOne content';
const genericFileContent = 'file content';
const testImageContent = 'image content';

const mockUrlReader: UrlReaderService = {
  readUrl(url: string) {
    switch (url) {
      case `${adrsUrl}/0001-test.md`:
        return makeFileContent(testFileOneContent);
      case `${adrsUrl}/images/testImage.png`:
        return makeFileContent(testImageContent);
      default:
        return makeFileContent(genericFileContent);
    }
  },
  readTree() {
    const result: UrlReaderServiceReadTreeResponse = {
      files: async () => testingUrlFakeFileTree,
      archive() {
        throw new Error('Function not implemented.');
      },
      dir() {
        throw new Error('Function not implemented.');
      },
      etag: '',
    };

    const resultPromise = async () => result;
    return resultPromise();
  },
  search() {
    throw new Error('search not implemented.');
  },
};

class MockCacheClient implements CacheService {
  private itemRegistry: { [key: string]: any };

  constructor() {
    this.itemRegistry = {};
  }

  async get(key: string) {
    return this.itemRegistry[key];
  }

  async set(key: string, value: any) {
    this.itemRegistry[key] = value;
  }

  async delete(key: string) {
    delete this.itemRegistry[key];
  }

  withOptions = () => this;
}

const createApp = async (options: {
  reader: UrlReaderService;
  logger: LoggerService;
  parser?: AdrInfoParser;
  catalog?: ReturnType<typeof catalogServiceMock>;
  httpAuth?: ReturnType<typeof mockServices.httpAuth>;
}) => {
  const router = await createRouter({
    cacheClient: new MockCacheClient(),
    config: mockServices.rootConfig(),
    catalog: catalogServiceMock({ entities }),
    httpAuth: mockServices.httpAuth(),
    ...options,
  });
  return express().use(router).use(mockErrorHandler());
};

const query = (params: Record<string, string>) =>
  `?${new URLSearchParams(params).toString()}`;

describe('createRouter', () => {
  let app: express.Express;
  const routerErrorLoggerMock = jest.fn((message: string) => message);

  beforeEach(async () => {
    jest.restoreAllMocks();
    routerErrorLoggerMock.mockClear();

    app = await createApp({
      reader: mockUrlReader,
      logger: {
        error: routerErrorLoggerMock as unknown,
      } as LoggerService,
    });
  });

  it('only serves ADRs of entities that have them in their own repository', async () => {
    const readTreeSpy = jest.spyOn(mockUrlReader, 'readTree');
    const readUrlSpy = jest.spyOn(mockUrlReader, 'readUrl');

    for (const endpoint of [
      listEndpointName,
      fileEndpointName,
      imageEndpointName,
    ]) {
      const missing = await request(app).get(endpoint);
      expect(missing.status).toBe(400);
      expect(missing.body.error.message).toBe(
        'Missing or invalid entityRef parameter',
      );

      const malformed = await request(app).get(
        `${endpoint}${query({ entityRef: 'component:default/' })}`,
      );
      expect(malformed.status).toBe(400);

      const unknown = await request(app).get(
        `${endpoint}${query({ entityRef: 'component:default/unknown' })}`,
      );
      expect(unknown.status).toBe(404);

      const noAdrs = await request(app).get(
        `${endpoint}${query({ entityRef: 'component:default/no-adrs' })}`,
      );
      expect(noAdrs.status).toBe(404);
    }

    const otherRepoList = await request(app).get(
      `${listEndpointName}${query({
        entityRef: 'component:default/other-repo',
      })}`,
    );
    expect(otherRepoList.status).toBe(403);

    const otherRepoFile = await request(app).get(
      `${fileEndpointName}${query({
        entityRef: 'component:default/other-repo',
        path: '0001-test.md',
      })}`,
    );
    expect(otherRepoFile.status).toBe(403);

    expect(readTreeSpy).not.toHaveBeenCalled();
    expect(readUrlSpy).not.toHaveBeenCalled();
  });

  describe(`GET ${listEndpointName}`, () => {
    it('returns the listing of the entity ADR location', async () => {
      const readTreeSpy = jest.spyOn(mockUrlReader, 'readTree');
      const result = await request(app).get(
        `${listEndpointName}${query({ entityRef: serviceRef })}`,
      );
      const { status, body, error } = result;

      expect(error).toBeFalsy();
      expect(status).toBe(200);
      expect(readTreeSpy).toHaveBeenCalledWith(adrsUrl, {
        etag: undefined,
        filter: expect.any(Function),
      });
      const { filter } = readTreeSpy.mock.calls[0][1]!;
      expect(filter!('docs/0001-decision.md')).toBe(true);
      expect(filter!('docs/0002-decision.MD')).toBe(true);
      expect(filter!('terraform/prod.tfvars')).toBe(false);
      expect(filter!('docs/image.png')).toBe(false);
      expect(body).toEqual({
        data: [
          {
            type: 'file',
            name: 'testFile002.txt',
            path: 'testFile002.txt',
          },
          {
            type: 'file',
            name: 'testFile001.txt',
            path: 'testFile001.txt',
          },
          {
            type: 'file',
            name: 'testFile001.txt',
            path: 'folder/testFile001.txt',
          },
        ],
      });
      expect(routerErrorLoggerMock.mock.calls).toHaveLength(1);
      expect(routerErrorLoggerMock.mock.calls[0][0]).toBe(
        'Failed to parse .gitkeep: ADR has no content',
      );
    });
  });

  it('only returns markdown files from listings cached by earlier versions', async () => {
    jest
      .spyOn(MockCacheClient.prototype, 'get')
      .mockImplementation(async () => ({
        data: [
          { type: 'file', name: '0001-decision.md', path: '0001-decision.md' },
          { type: 'file', name: 'prod.tfvars', path: 'terraform/prod.tfvars' },
        ],
        etag: 'etag',
      }));
    jest.spyOn(mockUrlReader, 'readTree').mockImplementation(() => {
      throw new NotModifiedError();
    });

    const response = await request(app).get(
      `${listEndpointName}${query({ entityRef: serviceRef })}`,
    );

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      data: [
        { type: 'file', name: '0001-decision.md', path: '0001-decision.md' },
      ],
    });
  });

  describe(`GET ${fileEndpointName}`, () => {
    it('returns the contents of files inside the entity ADR location', async () => {
      const readUrlSpy = jest.spyOn(mockUrlReader, 'readUrl');

      const missingPath = await request(app).get(
        `${fileEndpointName}${query({ entityRef: serviceRef })}`,
      );
      expect(missingPath.status).toBe(400);
      expect(missingPath.body.error.message).toBe(
        'Missing or invalid path parameter',
      );

      for (const path of ['config.yaml', '0001-test.md.txt', 'README']) {
        const notMarkdown = await request(app).get(
          `${fileEndpointName}${query({ entityRef: serviceRef, path })}`,
        );
        expect(notMarkdown.status).toBe(400);
        expect(notMarkdown.body.error.message).toBe(
          'Only markdown ADR files can be read',
        );
      }

      for (const path of [
        '../README.md',
        '%2e%2e/README.md',
        'https://github.com/org/other/blob/main/README.md',
      ]) {
        const outside = await request(app).get(
          `${fileEndpointName}${query({ entityRef: serviceRef, path })}`,
        );
        expect(outside.status).toBe(403);
      }
      expect(readUrlSpy).not.toHaveBeenCalled();

      const fileResponse = await request(app).get(
        `${fileEndpointName}${query({
          entityRef: serviceRef,
          path: '0001-test.md',
        })}`,
      );
      expect(fileResponse.error).toBeFalsy();
      expect(fileResponse.status).toBe(200);
      expect(fileResponse.body.data).toBe(testFileOneContent);
      expect(readUrlSpy).toHaveBeenCalledWith(`${adrsUrl}/0001-test.md`, {
        etag: undefined,
      });
    });
  });

  it('does not return reader errors to the caller', async () => {
    const reader: UrlReaderService = {
      ...mockUrlReader,
      readUrl: async () => {
        throw new Error('Request to https://internal.example.com failed');
      },
      readTree: async () => {
        throw new Error('Request to https://internal.example.com failed');
      },
    };
    const failingApp = await createApp({
      reader,
      logger: mockServices.logger.mock(),
    });

    for (const [url, message] of [
      [
        `${listEndpointName}${query({ entityRef: serviceRef })}`,
        'Unable to fetch ADRs',
      ],
      [
        `${fileEndpointName}${query({
          entityRef: serviceRef,
          path: '0001-test.md',
        })}`,
        'Unable to fetch ADR',
      ],
      [
        `${imageEndpointName}${query({
          entityRef: serviceRef,
          url: `${adrsUrl}/images/testImage.png`,
        })}`,
        'Unable to fetch ADR image',
      ],
    ]) {
      const response = await request(failingApp).get(url);
      expect(response.status).toBe(500);
      expect(response.body).toEqual({ message });
    }
  });

  it('reads GitLab files and images from blob URLs', async () => {
    const readUrlSpy = jest.spyOn(mockUrlReader, 'readUrl');
    const gitlabRef = 'component:default/gitlab';

    const file = await request(app).get(
      `${fileEndpointName}${query({
        entityRef: gitlabRef,
        path: '0001-decision.md',
      })}`,
    );
    expect(file.status).toBe(200);
    expect(readUrlSpy).toHaveBeenLastCalledWith(
      'https://gitlab.com/org/service/-/blob/main/docs/adrs/0001-decision.md',
      expect.anything(),
    );

    const image = await request(app).get(
      `${imageEndpointName}${query({
        entityRef: gitlabRef,
        url: 'https://gitlab.com/org/service/-/tree/main/docs/adrs/image.png',
      })}`,
    );
    expect(image.status).toBe(200);
    expect(readUrlSpy).toHaveBeenLastCalledWith(
      'https://gitlab.com/org/service/-/blob/main/docs/adrs/image.png',
      expect.anything(),
    );
  });

  describe(`GET ${imageEndpointName}`, () => {
    it('rejects invalid, unsupported and other repository images', async () => {
      const readUrlSpy = jest.spyOn(mockUrlReader, 'readUrl');

      const missingUrl = await request(app).get(
        `${imageEndpointName}${query({ entityRef: serviceRef })}`,
      );
      expect(missingUrl.status).toBe(400);
      expect(missingUrl.body.error.message).toBe(
        'Missing or invalid url parameter',
      );

      const invalidUrl = await request(app).get(
        `${imageEndpointName}${query({ entityRef: serviceRef, url: 'a.png' })}`,
      );
      expect(invalidUrl.status).toBe(400);

      const unsupported = await request(app).get(
        `${imageEndpointName}${query({
          entityRef: serviceRef,
          url: `${adrsUrl}/testImage.txt`,
        })}`,
      );
      expect(unsupported.status).toBe(400);
      expect(unsupported.body.message).toBe('Image type txt is not supported');

      for (const url of [
        'https://github.com/org/other/tree/main/image.png',
        `${repoUrl}/../../../other/tree/main/image.png`,
        'https://example.com/org/service/tree/main/image.png',
      ]) {
        const otherRepo = await request(app).get(
          `${imageEndpointName}${query({ entityRef: serviceRef, url })}`,
        );
        expect(otherRepo.status).toBe(403);
      }

      expect(readUrlSpy).not.toHaveBeenCalled();
    });

    it('returns images from the entity repository', async () => {
      const imageResponse = await request(app).get(
        `${imageEndpointName}${query({
          entityRef: serviceRef,
          url: `${adrsUrl}/images/testImage.png`,
        })}`,
      );
      expect(imageResponse.error).toBeFalsy();
      expect(imageResponse.status).toBe(200);
      expect(imageResponse.body.toString('base64')).toBe(
        'aW1hZ2UgY29udGVudA==',
      );
      expect(imageResponse.headers['content-type']).toBe('image/png');
      expect(imageResponse.headers['content-security-policy']).toBe(
        "sandbox; default-src 'none'",
      );
      expect(imageResponse.headers['x-content-type-options']).toBe('nosniff');

      const otherFolder = await request(app).get(
        `${imageEndpointName}${query({
          entityRef: serviceRef,
          url: `${repoUrl}/assets/image.png`,
        })}`,
      );
      expect(otherFolder.status).toBe(200);

      const azureResponse = await request(app).get(
        `${imageEndpointName}${query({
          entityRef: 'component:default/azure',
          url: 'https://dev.azure.com/organization/project/_git/my.beautiful.service?path=documentation/adr-attachments/image.png',
        })}`,
      );
      expect(azureResponse.error).toBeFalsy();
      expect(azureResponse.status).toBe(200);
      expect(azureResponse.body.toString('base64')).toBe(
        Buffer.from(genericFileContent).toString('base64'),
      );
    });

    it('looks up the entity with the credentials of the image cookie', async () => {
      const catalog = catalogServiceMock({ entities });
      const getEntityByRef = jest.spyOn(catalog, 'getEntityByRef');
      const cookieApp = await createApp({
        reader: mockUrlReader,
        logger: mockServices.logger.mock(),
        catalog,
        httpAuth: mockServices.httpAuth({
          defaultCredentials: mockCredentials.none(),
        }),
      });
      const url = `${adrsUrl}/images/testImage.png`;

      const imageResponse = await request(cookieApp)
        .get(`${imageEndpointName}${query({ entityRef: serviceRef, url })}`)
        .set('Cookie', mockCredentials.limitedUser.cookie());
      expect(imageResponse.status).toBe(200);
      expect(getEntityByRef).toHaveBeenLastCalledWith(serviceRef, {
        credentials: mockCredentials.limitedUser(),
      });

      await request(cookieApp)
        .get(
          `${fileEndpointName}${query({
            entityRef: serviceRef,
            path: '0001-test.md',
          })}`,
        )
        .set('Cookie', mockCredentials.limitedUser.cookie());
      expect(getEntityByRef).toHaveBeenLastCalledWith(serviceRef, {
        credentials: mockCredentials.none(),
      });
    });

    it('returns the image from cache', async () => {
      const url = `${adrsUrl}/images/testImage.png`;
      const cacheSpy = jest.spyOn(MockCacheClient.prototype, 'get');
      cacheSpy.mockImplementation(async () => ({
        data: 'aW1hZ2UgY29udGVudA==',
        etag: 'd41d8cd98f00b204e9800998ecf8427e',
      }));
      jest.spyOn(mockUrlReader, 'readUrl').mockImplementation(() => {
        throw new NotModifiedError();
      });

      const imageResponse = await request(app).get(
        `${imageEndpointName}${query({ entityRef: serviceRef, url })}`,
      );

      expect(imageResponse.error).toBeFalsy();
      expect(cacheSpy).toHaveBeenCalledTimes(1);
      expect(cacheSpy).toHaveBeenCalledWith(url);
      expect(imageResponse.status).toBe(200);
      expect(imageResponse.body.toString('base64')).toBe(
        'aW1hZ2UgY29udGVudA==',
      );
    });
  });
});

let adrFilesFakeFileTree: UrlReaderServiceReadTreeResponseFile[] = [];

const mockMinimalAdrUrlReader: UrlReaderService = {
  readUrl() {
    throw new Error('Not implemented.');
  },
  readTree() {
    const result: UrlReaderServiceReadTreeResponse = {
      files: async () => adrFilesFakeFileTree,
      archive() {
        throw new Error('Not implemented.');
      },
      dir() {
        throw new Error('Not implemented.');
      },
      etag: '',
    };

    const resultPromise = async () => result;
    return resultPromise();
  },
  search() {
    throw new Error('not implemented.');
  },
};

describe('createRouter with parsing', () => {
  it('returns the list of ADRs with info computed by the default MADR parser', async () => {
    // given
    const adrTitle = 'MADR title';
    const adrStatus = 'accepted';
    const adrDate = '2025-03-26';
    const fileName = '001-adr-with-madr-format.md';
    const fileContent = `# ${adrTitle}\n\n* Status: ${adrStatus}\n* Date: ${adrDate}\n\n## Context and Problem Statement\n\nSome content\n\n## Considered Options\n\n* Some options\n\n## Decision Outcome\n\nSome decision`;
    adrFilesFakeFileTree = [
      {
        path: fileName,
        content: makeBufferFromString(fileContent),
      },
    ];
    const parser = undefined;
    const app = await createApp({
      reader: mockMinimalAdrUrlReader,
      logger: jest.fn() as unknown as LoggerService,
      parser: parser,
    });

    // when
    const result = await request(app).get(
      `${listEndpointName}${query({ entityRef: serviceRef })}`,
    );
    const { status, body, error } = result;

    // then
    const expectedStatusCode = 200;
    const expectedBody = {
      data: [
        {
          type: 'file',
          name: fileName,
          path: fileName,
          title: adrTitle,
          status: adrStatus,
          date: adrDate,
        },
      ],
    };

    expect(error).toBeFalsy();
    expect(status).toBe(expectedStatusCode);
    expect(body).toEqual(expectedBody);
  });

  it('returns the list of ADRs with info computed by a custom parser', async () => {
    // given
    const adrTitle = 'Custom ADR title';
    const adrStatus = 'accepted';
    const adrDate = '2025-03-26';
    const fileName = '001-adr-with-custom-format.md';
    const fileContent = `Title: ${adrTitle}\nStatus: ${adrStatus}\nDate: ${adrDate}\n\nSome decision`;
    adrFilesFakeFileTree = [
      {
        path: fileName,
        content: makeBufferFromString(fileContent),
      },
    ];
    const parser: AdrInfoParser = (content: string) => {
      const lines = content.split('\n');
      return {
        title: lines[0].replace(/^Title: /, ''),
        status: lines[1].replace(/^Status: /, ''),
        date: lines[2].replace(/^Date: /, ''),
      };
    };
    const app = await createApp({
      reader: mockMinimalAdrUrlReader,
      logger: jest.fn() as unknown as LoggerService,
      parser: parser,
    });

    // when
    const result = await request(app).get(
      `${listEndpointName}${query({ entityRef: serviceRef })}`,
    );
    const { status, body, error } = result;

    // then
    const expectedStatusCode = 200;
    const expectedBody = {
      data: [
        {
          type: 'file',
          name: fileName,
          path: fileName,
          title: adrTitle,
          status: adrStatus,
          date: adrDate,
        },
      ],
    };

    expect(error).toBeFalsy();
    expect(status).toBe(expectedStatusCode);
    expect(body).toEqual(expectedBody);
  });
});
