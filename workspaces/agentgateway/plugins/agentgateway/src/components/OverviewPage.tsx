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
import {
  Alert,
  Card,
  CardBody,
  Container,
  Flex,
  Grid,
  Header,
  Text,
} from '@backstage/ui';
import useAsync from 'react-use/esm/useAsync';
import {
  AgentgatewayOverview,
  BackendType,
} from '@backstage-community/plugin-agentgateway-common';
import { agentgatewayApiRef } from '../api/AgentgatewayApi';
import { BackendTable } from './BackendDetails';
import {
  HealthText,
  nodeCell,
  refLabel,
  ResourceLink,
  Section,
  SimpleTable,
  textCell,
} from './shared';

function Stat(props: { label: string; value: number; degraded: number }) {
  return (
    <Card>
      <CardBody>
        <Flex direction="column" gap="1">
          <Text variant="body-small" color="secondary">
            {props.label}
          </Text>
          <Text variant="title-medium">{props.value}</Text>
          <Text
            variant="body-small"
            color={props.degraded ? 'warning' : 'secondary'}
          >
            {props.degraded ? `${props.degraded} degraded` : 'all healthy'}
          </Text>
        </Flex>
      </CardBody>
    </Card>
  );
}

export function OverviewContent({
  overview,
}: {
  overview: AgentgatewayOverview;
}) {
  const of = (type: BackendType) =>
    overview.backends.filter(b => b.type === type);
  const degraded = (items: { health: string }[]) =>
    items.filter(i => i.health === 'degraded').length;
  const sections: Array<[string, BackendType]> = [
    ['MCP servers', 'mcp'],
    ['A2A agents', 'a2a'],
    ['LLM providers', 'llm'],
  ];

  return (
    <Flex direction="column" gap="4">
      {overview.clusters
        .filter(c => !c.reachable)
        .map(c => (
          <Alert
            key={c.name}
            status="danger"
            title={`Cluster ${c.name} is unreachable`}
            description={`${
              c.lastSuccessAt
                ? 'Showing its last known state.'
                : 'Its resources are not shown, because it has not been read since Backstage started.'
            } ${c.error ?? ''}`}
          />
        ))}
      {overview.clusters.length === 0 && (
        <Alert
          status="info"
          title="No clusters configured"
          description="Add agentgateway.clusters to app-config.yaml to read agentgateway resources."
        />
      )}
      <Grid.Root columns={{ initial: '2', md: '4' }} gap="3">
        {sections.map(([label, type]) => (
          <Stat
            key={type}
            label={label}
            value={of(type).length}
            degraded={degraded(of(type))}
          />
        ))}
        <Stat
          label="Gateways"
          value={overview.gateways.length}
          degraded={degraded(overview.gateways)}
        />
      </Grid.Root>
      {sections.map(([label, type]) => (
        <Section key={type} title={label}>
          <BackendTable backends={of(type)} />
        </Section>
      ))}
      <Section title="Gateways">
        <SimpleTable
          data={overview.gateways.map(g => ({
            ...g,
            id: `${g.ref.cluster}/${refLabel(g.ref)}`,
          }))}
          columns={[
            {
              id: 'name',
              label: 'Name',
              isRowHeader: true,
              cell: g =>
                nodeCell(<ResourceLink resourceRef={g.ref} type="gateway" />),
            },
            {
              id: 'health',
              label: 'Health',
              cell: g => nodeCell(<HealthText health={g.health} />),
            },
            {
              id: 'addresses',
              label: 'Addresses',
              cell: g => textCell(g.addresses.join(', ') || 'none'),
            },
            {
              id: 'listeners',
              label: 'Listeners',
              cell: g =>
                textCell(
                  g.listeners.map(l => `${l.protocol} :${l.port}`).join(', '),
                ),
            },
            {
              id: 'location',
              label: 'Location',
              cell: g => textCell(refLabel(g.ref), `cluster ${g.ref.cluster}`),
            },
          ]}
        />
      </Section>
    </Flex>
  );
}

export function OverviewPage() {
  const api = useApi(agentgatewayApiRef);
  const { value, loading, error } = useAsync(() => api.getOverview(), [api]);

  return (
    <ReactRouterV6PageRouter>
      <Header title="agentgateway" />
      <Container>
        {loading && <Progress />}
        {error && <ResponseErrorPanel error={error} />}
        {value && <OverviewContent overview={value} />}
      </Container>
    </ReactRouterV6PageRouter>
  );
}
