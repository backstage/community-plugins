/*
 * Copyright 2021 The Backstage Authors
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
  Entity,
  CompoundEntityRef,
  RELATION_OWNED_BY,
} from '@backstage/catalog-model';
import {
  catalogApiRef,
  EntityRefLink,
  EntityRefLinks,
  humanizeEntityRef,
  getEntityRelations,
} from '@backstage/plugin-catalog-react';
import {
  Focusable,
  Skeleton,
  Text,
  Tooltip,
  TooltipTrigger,
} from '@backstage/ui';
import { DateTime } from 'luxon';
import { useMemo, useState } from 'react';
import useAsync from 'react-use/esm/useAsync';
import useDeepCompareEffect from 'react-use/esm/useDeepCompareEffect';
import { FindingSummary, fossaApiRef } from '../../api';
import { getProjectName } from '../getProjectName';

import {
  Content,
  Header,
  Link,
  Page,
  StatusError,
  StatusOK,
  StatusWarning,
  Table,
  TableColumn,
  TableFilter,
} from '@backstage/core-components';

import { useApi } from '@backstage/core-plugin-api';

type FossaRow = {
  entity: Entity;
  resolved: {
    name: string;
    ownedByRelationsTitle?: string;
    ownedByRelations: CompoundEntityRef[];
    loading: boolean;
    details?: FindingSummary;
  };
};

const SkeletonCell = () => <Skeleton width="100%" height={16} />;

const columns: TableColumn<FossaRow>[] = [
  {
    title: 'Name',
    field: 'resolved.name',
    highlight: true,
    width: 'auto',
    render: ({ entity }) => (
      <EntityRefLink entityRef={entity} defaultKind="Component" />
    ),
  },
  {
    title: 'Owner',
    field: 'resolved.ownedByRelationsTitle',
    render: ({ resolved }) => (
      <EntityRefLinks
        entityRefs={resolved.ownedByRelations}
        defaultKind="group"
      />
    ),
  },
  {
    title: 'Status',
    field: 'resolved.details.issueCount',
    // We interpret missing values as '0.5' to be sorted at the end of the projects with issues.
    customSort: (a, b) =>
      (b?.resolved?.details?.issueCount ?? 0.5) -
      (a?.resolved?.details?.issueCount ?? 0.5),
    render: ({ resolved }) => {
      if (resolved.loading) {
        return <SkeletonCell />;
      } else if (!resolved.details) {
        return <StatusWarning>Not configured</StatusWarning>;
      } else if (resolved.details.dependencyCount === 0) {
        return <StatusWarning>No dependencies</StatusWarning>;
      } else if (resolved.details.issueCount > 0) {
        return <StatusError>{resolved.details.issueCount} Issues</StatusError>;
      }

      return <StatusOK>{resolved.details.issueCount} Issues</StatusOK>;
    },
  },
  {
    title: 'Dependencies',
    field: 'resolved.details.dependencyCount',
    render: ({ resolved: { loading, details } }) => {
      if (loading) {
        return <SkeletonCell />;
      }

      return details?.dependencyCount;
    },
  },
  {
    title: 'Branch',
    field: 'resolved.details.projectDefaultBranch',
    render: ({ resolved: { loading, details } }) => {
      if (loading) {
        return <SkeletonCell />;
      }

      return details?.projectDefaultBranch;
    },
  },
  {
    title: 'Last Updated',
    field: 'resolved.details.timestamp',
    render: ({ resolved: { loading, details } }) => {
      if (loading) {
        return <SkeletonCell />;
      }

      return (
        details?.timestamp && (
          <TooltipTrigger>
            <Focusable>
              <Text role="button" tabIndex={0}>
                {DateTime.fromISO(details.timestamp).toRelative({
                  locale: 'en',
                })}
              </Text>
            </Focusable>
            <Tooltip>
              {DateTime.fromISO(details.timestamp).toLocaleString(
                DateTime.DATETIME_MED,
              )}
            </Tooltip>
          </TooltipTrigger>
        )
      );
    },
  },
  {
    sorting: false,
    render: ({ resolved: { loading, details } }) => {
      if (loading) {
        return <SkeletonCell />;
      }

      return details && <Link to={details.projectUrl}>View in FOSSA</Link>;
    },
  },
];

const filters: TableFilter[] = [
  { column: 'Owner', type: 'multiple-select' },
  { column: 'Branch', type: 'select' },
];

/** @public */
export type FossaPageProps = {
  entitiesFilter?:
    | Record<string, string | symbol | (string | symbol)[]>[]
    | Record<string, string | symbol | (string | symbol)[]>
    | undefined;
};

export const FossaPage = (props: FossaPageProps) => {
  const { entitiesFilter = { kind: 'Component' } } = props;
  const catalogApi = useApi(catalogApiRef);
  const fossaApi = useApi(fossaApiRef);
  const [filter, setFilter] = useState(entitiesFilter);
  useDeepCompareEffect(() => setFilter(entitiesFilter), [entitiesFilter]);

  // Get a list of all relevant entities
  const { value: entities, loading: entitiesLoading } = useAsync(() => {
    return catalogApi.getEntities({
      filter,
      fields: [
        'kind',
        'metadata.namespace',
        'metadata.name',
        'metadata.annotations',
        'relations',
      ],
    });
  }, [filter]);

  // get the project names of all entities. the idx of both lists match.
  const projectNames = useMemo(
    () => entities?.items?.map(getProjectName) ?? [],
    [entities?.items],
  );

  // get the summary list
  const { value: summaries, loading: summariesLoading } = useAsync(
    async () =>
      await fossaApi.getFindingSummaries(
        projectNames.filter(n => n !== undefined) as string[],
      ),
    [projectNames],
  );

  // compose the rows
  const rows: FossaRow[] = useMemo(
    () =>
      entities?.items?.map((entity, idx) => {
        const projectName = projectNames[idx];
        const summary = projectName ? summaries?.get(projectName) : undefined;
        const ownedByRelations = getEntityRelations(entity, RELATION_OWNED_BY);

        return {
          entity,
          resolved: {
            name: humanizeEntityRef(entity),
            ownedByRelations,
            ownedByRelationsTitle: ownedByRelations
              .map(r => humanizeEntityRef(r, { defaultKind: 'group' }))
              .join(', '),
            loading: summariesLoading,
            details: summary,
          },
        };
      }) ?? [],
    [projectNames, entities?.items, summaries, summariesLoading],
  );

  return (
    <Page themeId="home">
      <Header title="FOSSA Component Overview" />
      <Content>
        <Table<FossaRow>
          columns={columns}
          data={rows}
          filters={filters}
          isLoading={entitiesLoading}
          options={{
            pageSize: 20,
            actionsColumnIndex: -1,
            loadingType: 'linear',
            padding: 'dense',
            showEmptyDataSourceMessage: !entitiesLoading,
          }}
        />
      </Content>
    </Page>
  );
};
