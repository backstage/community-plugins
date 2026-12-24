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

import { Progress, ResponseErrorPanel } from '@backstage/core-components';
import { ReactRouterV6PageRouter } from '@backstage/frontend-adapter-react-router-v6';
import { useApi } from '@backstage/frontend-plugin-api';
import { useEntity } from '@backstage/plugin-catalog-react';
import { Alert, Flex, Text } from '@backstage/ui';
import useAsync from 'react-use/esm/useAsync';
import {
  ANNOTATION_AGENTGATEWAY_KIND,
  ANNOTATION_AGENTGATEWAY_RESOURCE,
  AgentgatewayOverview,
  BackendSummary,
  parseResourceRef,
} from '@backstage-community/plugin-agentgateway-common';
import { agentgatewayApiRef } from '../api/AgentgatewayApi';
import { BackendDetails, GatewayDetails } from './BackendDetails';
import { HealthText, Section, TYPE_LABELS } from './shared';

type Loaded =
  | { kind: 'backend'; backend: BackendSummary }
  | { kind: 'gateway'; overview: AgentgatewayOverview };

function useAgentgatewayResource() {
  const { entity } = useEntity();
  const api = useApi(agentgatewayApiRef);
  const annotations = entity.metadata.annotations ?? {};
  const value = annotations[ANNOTATION_AGENTGATEWAY_RESOURCE];
  const ref = parseResourceRef(value);
  const isGateway = annotations[ANNOTATION_AGENTGATEWAY_KIND] === 'Gateway';

  const state = useAsync(async (): Promise<Loaded | undefined> => {
    if (!ref) return undefined;
    if (isGateway) {
      return { kind: 'gateway', overview: await api.getOverview() };
    }
    return { kind: 'backend', backend: await api.getBackend(ref) };
  }, [api, value, isGateway]);

  return {
    ref,
    annotation: value,
    loading: state.loading,
    error: state.error,
    loaded: state.value,
  };
}

function InvalidAnnotation({ value }: { value?: string }) {
  return (
    <Alert
      status="danger"
      title="Invalid agentgateway annotation"
      description={`${ANNOTATION_AGENTGATEWAY_RESOURCE} must be <cluster>/<namespace>/<name>, got "${
        value ?? ''
      }".`}
    />
  );
}

/** Content for the entity page tab. */
export function EntityAgentgatewayContent() {
  return (
    <ReactRouterV6PageRouter>
      <EntityAgentgatewayTab />
    </ReactRouterV6PageRouter>
  );
}

function EntityAgentgatewayTab() {
  const { ref, annotation, loading, error, loaded } = useAgentgatewayResource();
  if (!ref) return <InvalidAnnotation value={annotation} />;
  if (loading) return <Progress />;
  if (error) return <ResponseErrorPanel error={error} />;
  if (!loaded) return null;

  if (loaded.kind === 'backend') {
    return <BackendDetails backend={loaded.backend} />;
  }
  const gateway = loaded.overview.gateways.find(
    g =>
      g.ref.cluster === ref.cluster &&
      g.ref.namespace === ref.namespace &&
      g.ref.name === ref.name,
  );
  if (!gateway) {
    return (
      <Alert
        status="warning"
        title="Gateway not found"
        description={`No agentgateway Gateway ${ref.namespace}/${ref.name} in cluster ${ref.cluster}.`}
      />
    );
  }
  return (
    <GatewayDetails gateway={gateway} backends={loaded.overview.backends} />
  );
}

/** Compact card for the entity overview tab. */
export function EntityAgentgatewayCard() {
  const state = useAgentgatewayResource();
  const { loaded } = state;
  return (
    <Section title="agentgateway">
      {!state.ref && <InvalidAnnotation value={state.annotation} />}
      {state.loading && <Progress />}
      {state.error && (
        <Text variant="body-medium" color="danger">
          {state.error.message}
        </Text>
      )}
      {loaded?.kind === 'backend' && (
        <Flex direction="column" gap="2">
          <HealthText health={loaded.backend.health} />
          <Text variant="body-medium">
            {TYPE_LABELS[loaded.backend.type]} in {loaded.backend.ref.namespace}{' '}
            (cluster {loaded.backend.ref.cluster})
          </Text>
          <Text variant="body-medium">
            Paths:{' '}
            {loaded.backend.routes.flatMap(r => r.paths).join(', ') ||
              'not routed'}
          </Text>
          {loaded.backend.type === 'mcp' && (
            <Text variant="body-medium">
              Tools named in access rules:{' '}
              {loaded.backend.accessRules
                .flatMap(r => r.referencedTools)
                .join(', ') ||
                (loaded.backend.accessRules.length
                  ? 'dynamic rules only'
                  : 'no rules, all tools allowed')}
            </Text>
          )}
        </Flex>
      )}
      {loaded?.kind === 'gateway' && (
        <Text variant="body-medium">
          {
            loaded.overview.backends.filter(b =>
              b.routes.some(r =>
                r.gateways.some(
                  g =>
                    g.name === state.ref?.name &&
                    g.namespace === state.ref?.namespace &&
                    g.cluster === state.ref?.cluster,
                ),
              ),
            ).length
          }{' '}
          backends routed through this gateway.
        </Text>
      )}
    </Section>
  );
}
