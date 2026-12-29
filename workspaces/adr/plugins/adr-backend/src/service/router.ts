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

import path from 'path';
import {
  InputError,
  NotAllowedError,
  NotFoundError,
  NotModifiedError,
  stringifyError,
} from '@backstage/errors';
import express from 'express';
import Router from 'express-promise-router';
import {
  AdrInfo,
  AdrInfoParser,
  getAdrLocationUrl,
  isAdrAvailable,
  isUrlInEntityRepository,
  madrParser,
} from '@backstage-community/plugin-adr-common';
import {
  CacheService,
  HttpAuthService,
  LoggerService,
  RootConfigService,
  UrlReaderService,
} from '@backstage/backend-plugin-api';
import { CatalogService } from '@backstage/plugin-catalog-node';
import {
  Entity,
  parseEntityRef,
  stringifyEntityRef,
} from '@backstage/catalog-model';
import { replaceGitLabUrlType, ScmIntegrations } from '@backstage/integration';

/** @public */
export type AdrRouterOptions = {
  reader: UrlReaderService;
  cacheClient: CacheService;
  logger: LoggerService;
  parser?: AdrInfoParser;
  config: RootConfigService;
  catalog: CatalogService;
  httpAuth: HttpAuthService;
};

/** @public */
export async function createRouter(
  options: AdrRouterOptions,
): Promise<express.Router> {
  const { reader, cacheClient, logger, parser, config, catalog, httpAuth } =
    options;
  const scmIntegrations = ScmIntegrations.fromConfig(config);

  const router = Router();
  router.use(express.json());

  const getStringParam = (req: express.Request, name: string) => {
    const value = req.query[name];
    if (typeof value !== 'string' || !value) {
      throw new InputError(`Missing or invalid ${name} parameter`);
    }
    return value;
  };

  /**
   * Loads the entity given in the `entityRef` query parameter, using the
   * credentials of the caller.
   */
  const getEntity = async (
    req: express.Request,
    lookupOptions?: { allowLimitedAccess?: boolean },
  ): Promise<Entity> => {
    const rawEntityRef = getStringParam(req, 'entityRef');
    let entityRef: string;
    try {
      entityRef = stringifyEntityRef(parseEntityRef(rawEntityRef));
    } catch (error) {
      throw new InputError(`Invalid entityRef parameter: ${error}`);
    }
    const entity = await catalog.getEntityByRef(entityRef, {
      credentials: await httpAuth.credentials(req, {
        allowLimitedAccess: lookupOptions?.allowLimitedAccess ?? false,
      }),
    });
    if (!entity) {
      throw new NotFoundError(`Entity ${entityRef} not found`);
    }
    if (!isAdrAvailable(entity)) {
      throw new NotFoundError(`Entity ${entityRef} has no ADRs`);
    }
    return entity;
  };

  const getAdrUrl = (entity: Entity, adrFilePath?: string) => {
    try {
      return getAdrLocationUrl(entity, scmIntegrations, adrFilePath);
    } catch (error) {
      throw new NotAllowedError(stringifyError(error));
    }
  };

  // Only markdown files are listed and read as ADRs
  const isMarkdownFile = (filePath: string) => /\.md$/i.test(filePath);

  router.get('/list', async (req, res) => {
    const urlToProcess = getAdrUrl(await getEntity(req));

    const cachedTree = (await cacheClient.get(urlToProcess)) as {
      data: {
        type: string;
        name: string;
        path: string;
      }[];
      etag: string;
    };
    const cachedData = cachedTree?.data;

    try {
      const treeGetResponse = await reader.readTree(urlToProcess, {
        etag: cachedTree?.etag,
        filter: isMarkdownFile,
      });
      const files = await treeGetResponse.files();
      const results = await Promise.all(
        files
          .map(async file => {
            const fileContent = await file.content();

            try {
              const adrInfo: AdrInfo = parser
                ? parser(fileContent.toString())
                : madrParser(fileContent.toString());
              return {
                type: 'file',
                name: file.path.substring(file.path.lastIndexOf('/') + 1),
                path: file.path,
                ...adrInfo,
              };
            } catch (e: any) {
              logger.error(`Failed to parse ${file.path}: ${e.message}`);
              return null;
            }
          })
          .reverse(),
      );

      const data = results.filter(Boolean);
      await cacheClient.set(urlToProcess, {
        data,
        etag: treeGetResponse.etag,
      });

      res.json({ data });
    } catch (error: any) {
      if (cachedData && error.name === NotModifiedError.name) {
        // Listings cached by earlier versions may include other files
        res.json({
          data: cachedData.filter(file => isMarkdownFile(file.path)),
        });
        return;
      }

      logger.error(
        `Unable to fetch ADRs from ${urlToProcess}: ${stringifyError(error)}`,
      );
      res.statusCode = 500;
      res.json({ message: 'Unable to fetch ADRs' });
    }
  });

  router.get('/file', async (req, res) => {
    const entity = await getEntity(req);
    const adrFilePath = getStringParam(req, 'path');
    if (!isMarkdownFile(adrFilePath)) {
      throw new InputError('Only markdown ADR files can be read');
    }
    const urlToProcess = getAdrUrl(entity, adrFilePath);

    const cachedFileContent = (await cacheClient.get(urlToProcess)) as {
      data: string;
      etag: string;
    };

    try {
      const fileGetResponse = await reader.readUrl(urlToProcess, {
        etag: cachedFileContent?.etag,
      });
      const fileBuffer = await fileGetResponse.buffer();
      const data = fileBuffer.toString();

      await cacheClient.set(urlToProcess, {
        data,
        etag: fileGetResponse.etag,
      });

      res.json({ data });
    } catch (error) {
      if (cachedFileContent && error.name === NotModifiedError.name) {
        res.json({ data: cachedFileContent.data });
        return;
      }

      logger.error(
        `Unable to fetch ADR from ${urlToProcess}: ${stringifyError(error)}`,
      );
      res.statusCode = 500;
      res.json({ message: 'Unable to fetch ADR' });
    }
  });

  router.get('/image', async (req, res) => {
    // Images are loaded by the browser with the user cookie
    const entity = await getEntity(req, { allowLimitedAccess: true });
    let urlToProcess: string;
    try {
      urlToProcess = new URL(getStringParam(req, 'url')).toString();
      // The GitLab URL reader only reads files from `/-/blob/` URLs
      if (scmIntegrations.byUrl(urlToProcess)?.type === 'gitlab') {
        urlToProcess = replaceGitLabUrlType(urlToProcess, 'blob');
      }
    } catch (error) {
      if (error instanceof InputError) {
        throw error;
      }
      throw new InputError('Invalid url parameter');
    }
    if (!isUrlInEntityRepository(entity, scmIntegrations, urlToProcess)) {
      throw new NotAllowedError(
        'Images must be in the same repository as the entity source location',
      );
    }

    const imageTypeMap: Record<string, string> = {
      png: 'image/png',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      gif: 'image/gif',
      svg: 'image/svg+xml',
      webp: 'image/webp',
    };

    const questionMarkIndex = urlToProcess.indexOf('?');
    const pathPart =
      questionMarkIndex === -1
        ? urlToProcess
        : urlToProcess.substring(0, questionMarkIndex);
    const queryPart =
      questionMarkIndex === -1
        ? ''
        : urlToProcess.substring(questionMarkIndex + 1);
    // Some providers (e.g. Azure DevOps) encode the file path in a `path`
    // query parameter instead of the URL path itself. Prefer that when
    // present, otherwise a dot in the repository name can be mistaken for
    // the file extension.
    const filePath = new URLSearchParams(queryPart).get('path') ?? pathPart;
    const imageExtension = path.extname(filePath).slice(1).toLowerCase();
    if (!imageExtension) {
      res.statusCode = 400;
      res.json({ message: 'No URL to image' });
      return;
    }
    if (!imageTypeMap[imageExtension]) {
      res.statusCode = 400;
      res.json({ message: `Image type ${imageExtension} is not supported` });
      return;
    }
    const contentType = imageTypeMap[imageExtension];
    const sendImage = (data: string) => {
      res.setHeader('Content-Type', contentType);
      // Images such as SVG must never run scripts or load other content
      res.setHeader('Content-Security-Policy', "sandbox; default-src 'none'");
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.end(data, 'base64');
    };

    const cachedFileContent = (await cacheClient.get(urlToProcess)) as {
      data: string;
      etag: string;
    };
    try {
      const fileGetResponse = await reader.readUrl(urlToProcess, {
        etag: cachedFileContent?.etag,
      });
      const fileBuffer = await fileGetResponse.buffer();
      const data = fileBuffer.toString('base64');

      await cacheClient.set(urlToProcess, {
        data,
        etag: fileGetResponse.etag,
      });
      sendImage(data);
    } catch (error) {
      if (cachedFileContent && error.name === NotModifiedError.name) {
        sendImage(cachedFileContent.data);
        return;
      }

      logger.error(
        `Unable to fetch ADR image from ${urlToProcess}: ${stringifyError(
          error,
        )}`,
      );
      res.statusCode = 500;
      res.json({ message: 'Unable to fetch ADR image' });
    }
  });

  return router;
}
