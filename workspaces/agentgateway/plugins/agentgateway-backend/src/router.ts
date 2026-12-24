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

import {
  BackstageCredentials,
  HttpAuthService,
  PermissionsService,
} from '@backstage/backend-plugin-api';
import { InputError, NotAllowedError, NotFoundError } from '@backstage/errors';
import { AuthorizeResult } from '@backstage/plugin-permission-common';
import {
  agentgatewayPolicyReadPermission,
  agentgatewayReadPermission,
  AgentgatewayOverview,
  BackendSummary,
  BackendType,
} from '@backstage-community/plugin-agentgateway-common';
import express from 'express';
import Router from 'express-promise-router';
import { AgentgatewayService } from './services/AgentgatewayService';

const BACKEND_TYPES: BackendType[] = ['mcp', 'a2a', 'llm', 'static', 'other'];

/** Removes CEL expressions for callers without the policy read permission. */
function redactBackend(b: BackendSummary): BackendSummary {
  return {
    ...b,
    accessRules: b.accessRules.map(r => ({ ...r, expressions: [] })),
  };
}

export async function createRouter({
  httpAuth,
  permissions,
  service,
}: {
  httpAuth: HttpAuthService;
  permissions: PermissionsService;
  service: AgentgatewayService;
}): Promise<express.Router> {
  const router = Router();
  router.use(express.json());

  const authorize = async (req: express.Request) => {
    const credentials: BackstageCredentials = await httpAuth.credentials(req, {
      allow: ['user', 'service'],
    });
    const [read, policyRead] = await permissions.authorize(
      [
        { permission: agentgatewayReadPermission },
        { permission: agentgatewayPolicyReadPermission },
      ],
      { credentials },
    );
    if (read.result !== AuthorizeResult.ALLOW) {
      throw new NotAllowedError('Unauthorized');
    }
    return { canReadPolicies: policyRead.result === AuthorizeResult.ALLOW };
  };

  const overviewFor = async (
    canReadPolicies: boolean,
  ): Promise<AgentgatewayOverview> => {
    const overview = await service.getOverview();
    if (canReadPolicies) {
      return overview;
    }
    return {
      ...overview,
      backends: overview.backends.map(redactBackend),
      policies: [],
    };
  };

  router.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  router.get('/overview', async (req, res) => {
    const { canReadPolicies } = await authorize(req);
    res.json(await overviewFor(canReadPolicies));
  });

  router.get('/gateways', async (req, res) => {
    await authorize(req);
    res.json((await service.getOverview()).gateways);
  });

  router.get('/backends', async (req, res) => {
    const { canReadPolicies } = await authorize(req);
    const type = req.query.type;
    if (
      type !== undefined &&
      (typeof type !== 'string' || !BACKEND_TYPES.includes(type as BackendType))
    ) {
      throw new InputError(
        `Invalid type, expected one of ${BACKEND_TYPES.join(', ')}`,
      );
    }
    const { backends } = await overviewFor(canReadPolicies);
    res.json(type ? backends.filter(b => b.type === type) : backends);
  });

  router.get('/backends/:cluster/:namespace/:name', async (req, res) => {
    const { canReadPolicies } = await authorize(req);
    const { cluster, namespace, name } = req.params;
    const backend = (await overviewFor(canReadPolicies)).backends.find(
      b =>
        b.ref.cluster === cluster &&
        b.ref.namespace === namespace &&
        b.ref.name === name,
    );
    if (!backend) {
      throw new NotFoundError(
        `No AgentgatewayBackend ${namespace}/${name} in cluster ${cluster}`,
      );
    }
    res.json(backend);
  });

  router.get('/policies', async (req, res) => {
    const { canReadPolicies } = await authorize(req);
    if (!canReadPolicies) {
      throw new NotAllowedError('Unauthorized');
    }
    res.json((await service.getOverview()).policies);
  });

  return router;
}
