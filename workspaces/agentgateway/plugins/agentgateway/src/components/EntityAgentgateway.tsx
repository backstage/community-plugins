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
import { RiToolsLine } from '@remixicon/react';
import useAsync from 'react-use/esm/useAsync';
import {
  ANNOTATION_AGENTGATEWAY_KIND,
  ANNOTATION_AGENTGATEWAY_RESOURCE,
  AgentgatewayOverview,
  BackendSummary,
  GatewaySummary,
  parseResourceRef,
  ResourceRef,
  stringifyResourceRef,
} from '@backstage-community/plugin-agentgateway-common';
import { agentgatewayApiRef } from '../api/AgentgatewayApi';
import {
  BackendDetails,
  GatewayDetails,
  routedThrough,
} from './BackendDetails';
import {
  BackToOverview,
  Badges,
  degradedReason,
  Facts,
  HealthText,
  Section,
  TYPE_LABELS,
} from './shared';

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

const findGateway = (gateways: GatewaySummary[], ref: ResourceRef) =>
  gateways.find(g => stringifyResourceRef(g.ref) === stringifyResourceRef(ref));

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
      <Flex direction="column" gap="4">
        <BackToOverview />
        <EntityAgentgatewayTab />
      </Flex>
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
  const gateway = findGateway(loaded.overview.gateways, ref);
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

function BackendCardFacts({ backend }: { backend: BackendSummary }) {
  const paths = backend.routes.flatMap(r => r.paths);
  const tools = backend.accessRules.flatMap(r => r.referencedTools);
  return (
    <Facts
      rows={[
        ['Status', <HealthText health={backend.health} type={backend.type} />],
        ['Reason', degradedReason(backend)],
        ['Type', TYPE_LABELS[backend.type]],
        ['Paths', paths.length ? <Badges items={paths} /> : 'Not routed'],
        [
          'Models',
          backend.llm && (
            <Badges
              items={backend.llm.providers.map(p => p.model ?? p.provider)}
            />
          ),
        ],
        [
          'Tools in rules',
          backend.type === 'mcp' &&
            (tools.length ? (
              <Badges items={tools} icon={<RiToolsLine size={12} />} />
            ) : (
              (backend.accessRules.length && 'Dynamic rules only') ||
              'No rules, all tools allowed'
            )),
        ],
      ]}
    />
  );
}

/** Compact card for the entity overview tab. */
export function EntityAgentgatewayCard() {
  const { ref, annotation, loading, error, loaded } = useAgentgatewayResource();
  const gateway =
    ref &&
    loaded?.kind === 'gateway' &&
    findGateway(loaded.overview.gateways, ref);
  return (
    <Section title="agentgateway" action={<BackToOverview />}>
      {!ref && <InvalidAnnotation value={annotation} />}
      {loading && <Progress />}
      {error && (
        <Text variant="body-medium" color="danger">
          {error.message}
        </Text>
      )}
      {loaded?.kind === 'backend' && (
        <BackendCardFacts backend={loaded.backend} />
      )}
      {loaded?.kind === 'gateway' && ref && (
        <Facts
          rows={[
            [
              'Status',
              gateway && <HealthText health={gateway.health} type="gateway" />,
            ],
            ['Reason', gateway && degradedReason(gateway)],
            ['Addresses', gateway && gateway.addresses.join(', ')],
            [
              'Backends',
              `${routedThrough(ref, loaded.overview.backends).length} routed`,
            ],
          ]}
        />
      )}
    </Section>
  );
}
