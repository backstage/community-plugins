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

import { useMemo, useState } from 'react';
import { ResponseErrorPanel } from '@backstage/core-components';
import { ReactRouterV6PageRouter } from '@backstage/frontend-adapter-react-router-v6';
import { useApi } from '@backstage/frontend-plugin-api';
import {
  Alert,
  Button,
  Card,
  CardBody,
  Container,
  Flex,
  Grid,
  Header,
  SearchField,
  Skeleton,
  Text,
  ToggleButton,
  ToggleButtonGroup,
} from '@backstage/ui';
import {
  RiErrorWarningLine,
  RiListUnordered,
  RiNodeTree,
  RiRefreshLine,
} from '@remixicon/react';
import { useSearchParams } from 'react-router-dom';
import useAsyncRetry from 'react-use/esm/useAsyncRetry';
import {
  AgentgatewayOverview,
  BackendSummary,
  BackendType,
  HealthStatus,
  stringifyResourceRef,
} from '@backstage-community/plugin-agentgateway-common';
import { agentgatewayApiRef } from '../api/AgentgatewayApi';
import { BackendTable, routedThrough } from './BackendDetails';
import {
  Badges,
  HealthCell,
  MAX_CELL_BADGES,
  healthLabel,
  nodeCell,
  ResourceCell,
  Section,
  SimpleTable,
  StatusIcon,
  textCell,
  TypeIcon,
} from './shared';
import { TrafficMap } from './TrafficMap';

const STATS: Array<[string, BackendType]> = [
  ['MCP servers', 'mcp'],
  ['A2A agents', 'a2a'],
  ['LLM providers', 'llm'],
];

const TYPE_FILTERS: Array<[string, BackendType | 'all']> = [
  ['All', 'all'],
  ['MCP', 'mcp'],
  ['A2A', 'a2a'],
  ['LLM', 'llm'],
  ['Static', 'static'],
  ['Other', 'other'],
];

function Stat(props: {
  label: string;
  type: BackendType | 'gateway';
  items: { health: HealthStatus }[];
}) {
  const { items } = props;
  const degraded = items.filter(i => i.health === 'degraded').length;
  const unknown = items.filter(i => i.health === 'unknown').length;
  let summary: { text: string; health?: HealthStatus } = {
    text: props.type === 'gateway' ? 'All healthy' : 'All accepted',
    health: 'healthy',
  };
  if (!items.length) summary = { text: 'None found' };
  else if (degraded)
    summary = { text: `${degraded} degraded`, health: 'degraded' };
  else if (unknown) summary = { text: `${unknown} unknown`, health: 'unknown' };

  return (
    <Card>
      <CardBody>
        <Flex align="center" gap="3">
          <TypeIcon type={props.type} />
          <div>
            <Text as="div" variant="body-small" color="secondary">
              {props.label}
            </Text>
            <Text as="div" variant="title-medium" weight="bold">
              {items.length}
            </Text>
          </div>
          <Flex align="center" gap="1" style={{ marginLeft: 'auto' }}>
            {summary.health && (
              <StatusIcon
                health={summary.health}
                label={healthLabel(summary.health, props.type)}
              />
            )}
            <Text variant="body-small">{summary.text}</Text>
          </Flex>
        </Flex>
      </CardBody>
    </Card>
  );
}

function ClusterAlerts({ overview }: { overview: AgentgatewayOverview }) {
  if (overview.clusters.length === 0) {
    return (
      <Alert
        status="info"
        title="No clusters configured"
        description="Add agentgateway.clusters to app-config.yaml to read agentgateway resources."
      />
    );
  }
  return (
    <>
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
    </>
  );
}

/** Text a backend can be found by: name, location, owner, paths and tools. */
const searchText = (b: BackendSummary) =>
  [
    stringifyResourceRef(b.ref),
    b.owner,
    b.description,
    ...b.routes.flatMap(r => [...r.paths, ...r.hostnames]),
    ...b.accessRules.flatMap(r => r.referencedTools),
    ...(b.llm?.providers ?? []).flatMap(p => [p.provider, p.model]),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

/** The first selected key of a toggle group. */
const firstKey = <T extends string>(keys: Iterable<unknown>) =>
  [...keys][0] as T;

function Backends({ overview }: { overview: AgentgatewayOverview }) {
  const { backends, gateways } = overview;

  // In the URL, so that they survive going to a backend and back.
  const [params, setParams] = useSearchParams();
  const setParam = (name: string, value: string | undefined) =>
    setParams(
      previous => {
        const next = new URLSearchParams(previous);
        if (value) next.set(name, value);
        else next.delete(name);
        return next;
      },
      { replace: true },
    );
  const search = params.get('q') ?? '';
  const degradedOnly = params.get('degraded') === 'true';
  const view = params.get('view') === 'map' ? 'map' : 'list';
  const typeFilters = TYPE_FILTERS.filter(
    ([, id]) => id === 'all' || backends.some(b => b.type === id),
  );
  // Falls back to all when a refresh removed the last backend of the type.
  const type =
    typeFilters.find(([, id]) => id === params.get('type'))?.[1] ?? 'all';

  const query = search.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      backends.filter(
        b =>
          (type === 'all' || b.type === type) &&
          (!degradedOnly || b.health === 'degraded') &&
          (!query || searchText(b).includes(query)),
      ),
    [backends, type, degradedOnly, query],
  );
  const isFiltered = filtered.length !== backends.length;

  return (
    <Section
      title={
        isFiltered
          ? `Backends (${filtered.length} of ${backends.length})`
          : `Backends (${backends.length})`
      }
    >
      <Flex direction="column" gap="4">
        <Flex align="center" gap="3" style={{ flexWrap: 'wrap' }}>
          <SearchField
            aria-label="Search backends"
            placeholder="Search name, owner, path, tool or model"
            size="small"
            value={search}
            onChange={value => setParam('q', value)}
            style={{ flex: '1 1 16rem', maxWidth: '24rem' }}
          />
          <ToggleButtonGroup
            aria-label="Filter by type"
            selectionMode="single"
            disallowEmptySelection
            selectedKeys={[type]}
            onSelectionChange={keys => {
              const key = firstKey<BackendType | 'all'>(keys);
              setParam('type', key === 'all' ? undefined : key);
            }}
          >
            {typeFilters.map(([label, id]) => (
              <ToggleButton key={id} id={id}>
                {label}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
          <ToggleButton
            isSelected={degradedOnly}
            onChange={selected =>
              setParam('degraded', selected ? 'true' : undefined)
            }
            iconStart={<RiErrorWarningLine />}
          >
            Degraded only
          </ToggleButton>
          <ToggleButtonGroup
            aria-label="View"
            selectionMode="single"
            disallowEmptySelection
            selectedKeys={[view]}
            onSelectionChange={keys =>
              setParam('view', firstKey(keys) === 'map' ? 'map' : undefined)
            }
            style={{ marginLeft: 'auto' }}
          >
            <ToggleButton id="list" iconStart={<RiListUnordered />}>
              List
            </ToggleButton>
            <ToggleButton id="map" iconStart={<RiNodeTree />}>
              Map
            </ToggleButton>
          </ToggleButtonGroup>
        </Flex>
        {view === 'map' && filtered.length > 0 ? (
          <TrafficMap
            gateways={gateways}
            allGateways={!isFiltered}
            backends={filtered}
          />
        ) : (
          <BackendTable
            backends={filtered}
            emptyText={
              isFiltered ? 'No backends match these filters.' : 'None found'
            }
          />
        )}
      </Flex>
    </Section>
  );
}

function Gateways({ overview }: { overview: AgentgatewayOverview }) {
  return (
    <Section title={`Gateways (${overview.gateways.length})`}>
      <SimpleTable
        data={overview.gateways.map(g => ({
          ...g,
          id: stringifyResourceRef(g.ref),
        }))}
        columns={[
          {
            id: 'name',
            label: 'Name',
            isRowHeader: true,
            cell: g => <ResourceCell summary={g} type="gateway" />,
            defaultWidth: '2fr',
            minWidth: 200,
          },
          {
            id: 'health',
            label: 'Status',
            cell: g => <HealthCell summary={g} type="gateway" />,
          },
          {
            id: 'addresses',
            label: 'Addresses',
            cell: g => textCell(g.addresses.join(', ') || 'None'),
          },
          {
            id: 'listeners',
            label: 'Listeners',
            cell: g =>
              nodeCell(
                <Badges
                  max={MAX_CELL_BADGES}
                  items={g.listeners.map(l => `${l.protocol} :${l.port}`)}
                />,
              ),
          },
          {
            id: 'backends',
            label: 'Backends',
            cell: g =>
              textCell(`${routedThrough(g.ref, overview.backends).length}`),
          },
        ]}
      />
    </Section>
  );
}

export function OverviewContent({
  overview,
}: {
  overview: AgentgatewayOverview;
}) {
  return (
    <Flex direction="column" gap="4">
      <ClusterAlerts overview={overview} />
      <Grid.Root columns={{ initial: '1', sm: '2', lg: '4' }} gap="3">
        {STATS.map(([label, type]) => (
          <Stat
            key={type}
            label={label}
            type={type}
            items={overview.backends.filter(b => b.type === type)}
          />
        ))}
        <Stat label="Gateways" type="gateway" items={overview.gateways} />
      </Grid.Root>
      <Backends overview={overview} />
      <Gateways overview={overview} />
    </Flex>
  );
}

function Loading() {
  return (
    <Flex direction="column" gap="4" role="status" aria-label="Loading">
      <Grid.Root columns={{ initial: '1', sm: '2', lg: '4' }} gap="3">
        {['mcp', 'a2a', 'llm', 'gateway'].map(k => (
          <Skeleton key={k} height={80} />
        ))}
      </Grid.Root>
      <Skeleton height={320} />
    </Flex>
  );
}

export function OverviewPage() {
  const api = useApi(agentgatewayApiRef);
  // Kept separately, because a failed refresh would clear it.
  const [overview, setOverview] = useState<AgentgatewayOverview>();
  const { loading, error, retry } = useAsyncRetry(
    async () => setOverview(await api.getOverview()),
    [api],
  );

  return (
    <ReactRouterV6PageRouter>
      <Header
        title="agentgateway"
        description="MCP servers, A2A agents and LLM providers served through agentgateway."
        customActions={
          <Button
            variant="secondary"
            size="small"
            iconStart={<RiRefreshLine />}
            loading={loading}
            onPress={retry}
          >
            Refresh
          </Button>
        }
      />
      <Container>
        {loading && !overview && <Loading />}
        <Flex direction="column" gap="4">
          {error && <ResponseErrorPanel error={error} />}
          {overview && <OverviewContent overview={overview} />}
        </Flex>
      </Container>
    </ReactRouterV6PageRouter>
  );
}
