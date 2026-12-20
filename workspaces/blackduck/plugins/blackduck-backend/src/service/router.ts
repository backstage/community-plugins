/*
 * Copyright 2024 The Backstage Authors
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
import { MiddlewareFactory } from '@backstage/backend-defaults/rootHttpRouter';
import {
  DiscoveryService,
  HttpAuthService,
  LoggerService,
  PermissionsService,
} from '@backstage/backend-plugin-api';
import { Config } from '@backstage/config';
import express from 'express';
import Router from 'express-promise-router';
import { InputError, NotAllowedError, NotFoundError } from '@backstage/errors';
import {
  AuthorizeResult,
  ResourcePermission,
} from '@backstage/plugin-permission-common';
import { parseEntityRef, stringifyEntityRef } from '@backstage/catalog-model';
import { CatalogService } from '@backstage/plugin-catalog-node';
import {
  BLACKDUCK_PROJECT_ANNOTATION,
  blackduckRiskProfileReadPermission,
  blackduckVulnerabilitiesReadPermission,
} from '@backstage-community/plugin-blackduck-common';
import {
  BlackDuckRestApi,
  BlackDuckConfig,
} from '@backstage-community/plugin-blackduck-node';

/** @internal */
export interface RouterOptions {
  logger: LoggerService;
  config: Config;
  permissions: PermissionsService;
  discovery: DiscoveryService;
  httpAuth: HttpAuthService;
  catalog: CatalogService;
  blackDuckConfig: BlackDuckConfig;
}

type BlackDuckProject = {
  host: string;
  token: string;
  projectName: string;
  projectVersion: string;
};

/** @internal */
export async function createRouter(
  options: RouterOptions,
): Promise<express.Router> {
  const { logger, permissions, config, blackDuckConfig, httpAuth, catalog } =
    options;
  const router = Router();
  router.use(express.json());

  router.get('/health', (_, response) => {
    logger.info('PONG!');
    response.json({ status: 'ok' });
  });

  const middleware = MiddlewareFactory.create({ logger, config });

  /**
   * Authorizes the request for the entity given in the body, loads that
   * entity from the catalog with the caller's credentials and resolves the
   * Black Duck host, project and version from its annotation.
   */
  async function resolveProject(
    request: express.Request,
    permission: ResourcePermission<'catalog-entity'>,
  ): Promise<BlackDuckProject> {
    const rawEntityRef = request.body?.entityRef;
    if (typeof rawEntityRef !== 'string' || rawEntityRef.trim() === '') {
      throw new InputError('Invalid entityRef, must be a non-empty string');
    }

    let entityRef: string;
    try {
      entityRef = stringifyEntityRef(parseEntityRef(rawEntityRef));
    } catch (error) {
      throw new InputError(`Invalid entityRef, ${error}`);
    }

    const credentials = await httpAuth.credentials(request);
    const decision = (
      await permissions.authorize([{ permission, resourceRef: entityRef }], {
        credentials,
      })
    )[0];
    if (decision.result !== AuthorizeResult.ALLOW) {
      throw new NotAllowedError('Unauthorized');
    }

    const entity = await catalog.getEntityByRef(entityRef, { credentials });
    if (!entity) {
      throw new NotFoundError(`No entity found for ${entityRef}`);
    }

    const annotation =
      entity.metadata.annotations?.[BLACKDUCK_PROJECT_ANNOTATION];
    if (!annotation) {
      throw new InputError(
        `Entity ${entityRef} is missing the ${BLACKDUCK_PROJECT_ANNOTATION} annotation`,
      );
    }

    let parts: string[];
    try {
      parts = annotation.split('/').map(part => decodeURIComponent(part));
    } catch (error) {
      throw new InputError(
        `Invalid ${BLACKDUCK_PROJECT_ANNOTATION} annotation on ${entityRef}, contains a malformed escape sequence`,
      );
    }
    if (
      (parts.length !== 2 && parts.length !== 3) ||
      parts.some(part => part.trim() === '')
    ) {
      throw new InputError(
        `Invalid ${BLACKDUCK_PROJECT_ANNOTATION} annotation on ${entityRef}, must be either 'projectName/projectVersion' or 'hostKey/projectName/projectVersion'`,
      );
    }
    const [hostKey, projectName, projectVersion] =
      parts.length === 2 ? ['default', ...parts] : parts;

    let hostConfig;
    try {
      hostConfig = blackDuckConfig.getHostConfigByName(hostKey);
    } catch (error) {
      throw new InputError(
        `Unknown Black Duck host '${hostKey}' in ${BLACKDUCK_PROJECT_ANNOTATION} annotation on ${entityRef}`,
      );
    }

    return {
      host: hostConfig.host,
      token: hostConfig.token,
      projectName,
      projectVersion,
    };
  }

  router.post('/risk-profile', async (request, response) => {
    const project = await resolveProject(
      request,
      blackduckRiskProfileReadPermission,
    );
    logger.debug(`getting risk profile for project: ${project.projectName}`);

    const blackDuck = new BlackDuckRestApi(logger, project.host, project.token);
    await blackDuck.auth();
    const riskProfile = await blackDuck.getRiskProfile(
      project.projectName,
      project.projectVersion,
    );
    response.json(riskProfile);
  });

  router.post('/vulns', async (request, response) => {
    const project = await resolveProject(
      request,
      blackduckVulnerabilitiesReadPermission,
    );

    const requestedVersion = request.body.projectVersion;
    if (
      requestedVersion !== undefined &&
      (typeof requestedVersion !== 'string' || requestedVersion.trim() === '')
    ) {
      throw new InputError(
        'Invalid projectVersion, must be a non-empty string',
      );
    }

    const blackDuck = new BlackDuckRestApi(logger, project.host, project.token);
    await blackDuck.auth();

    let projectVersion = project.projectVersion;
    if (requestedVersion !== undefined && requestedVersion !== projectVersion) {
      const versionDetail = await blackDuck.getProjectVersionDetails(
        project.projectName,
        requestedVersion,
      );
      if (!versionDetail) {
        throw new NotFoundError(
          `Version '${requestedVersion}' not found for project ${project.projectName}`,
        );
      }
      projectVersion = requestedVersion;
    }

    logger.debug(
      `getting vulnerabilities for project: ${project.projectName}, version: ${projectVersion}`,
    );
    const vulns = await blackDuck.getVulnerableComponents(
      project.projectName,
      projectVersion,
    );
    response.json(vulns);
  });

  router.post('/project-versions', async (request, response) => {
    const project = await resolveProject(
      request,
      blackduckVulnerabilitiesReadPermission,
    );
    logger.debug(`getting versions for project: ${project.projectName}`);

    const blackDuck = new BlackDuckRestApi(logger, project.host, project.token);
    await blackDuck.auth();
    const versions = await blackDuck.getProjectVersions(project.projectName);
    response.json(versions);
  });

  router.use(middleware.error());
  return router;
}
