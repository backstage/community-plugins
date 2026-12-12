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
import { useMemo, type ReactNode } from 'react';

import { Table, TableColumn } from '@backstage/core-components';
import { useEntity } from '@backstage/plugin-catalog-react';

import IconButton from '@mui/material/IconButton';
import Link from '@mui/material/Link';
import ExternalLinkIcon from '@patternfly/react-icons/dist/esm/icons/external-link-alt-icon';
import moment from 'moment';

import { useApplications } from '../../hooks/useApplications';
import { useArgocdConfig } from '../../hooks/useArgocdConfig';
import { useArgocdViewPermission } from '../../hooks/useArgocdViewPermission';
import {
  Application,
  HealthStatus,
  SyncStatuses,
} from '@backstage-community/plugin-argocd-common';
import {
  getArgoCdAppConfig,
  getCommitUrl,
  getInstanceNames,
  isAppHelmChartType,
} from '../../utils/utils';
import AppSyncStatus from '../AppStatus/AppSyncStatus';
import AppHealthStatus from '../AppStatus/AppHealthStatus';
import { useTranslation } from '../../hooks/useTranslation';

export interface DeploymentSummaryProps {
  showInstance?: boolean;
  showServer?: boolean;
}

const DeploymentSummary = ({
  showInstance = true,
  showServer = true,
}: DeploymentSummaryProps) => {
  const { entity } = useEntity();

  const { baseUrl } = useArgocdConfig();
  const instanceNames = useMemo(() => getInstanceNames(entity), [entity]);

  const { appSelector, appName, projectName, appNamespace } =
    getArgoCdAppConfig({ entity });

  const { apps, loading, error } = useApplications({
    instanceNames,
    appSelector,
    projectName,
    appName,
    appNamespace,
  });

  const hasArgocdViewAccess = useArgocdViewPermission();

  const { t } = useTranslation();
  // Translated text
  const tableTitle = t('deploymentSummary.deploymentSummary.tableTitle');
  const columnTitles = useMemo(
    () => ({
      application: t('deploymentSummary.deploymentSummary.columns.application'),
      namespace: t('deploymentSummary.deploymentSummary.columns.namespace'),
      instance: t('deploymentSummary.deploymentSummary.columns.instance'),
      server: t('deploymentSummary.deploymentSummary.columns.server'),
      revision: t('deploymentSummary.deploymentSummary.columns.revision'),
      lastDeployed: t(
        'deploymentSummary.deploymentSummary.columns.lastDeployed',
      ),
      syncStatus: t('deploymentSummary.deploymentSummary.columns.syncStatus'),
      healthStatus: t(
        'deploymentSummary.deploymentSummary.columns.healthStatus',
      ),
    }),
    [t],
  );

  const columns = useMemo<TableColumn<Application>[]>(() => {
    const getBaseUrl = (row: any): string | undefined => {
      return row?.metadata?.instance?.url ?? baseUrl;
    };

    const buildAppUrl = (row: any): string | undefined => {
      const appBaseUrl = getBaseUrl(row);

      return row?.metadata?.namespace
        ? `${appBaseUrl}/applications/${row.metadata.namespace}/${row.metadata.name}`
        : `${appBaseUrl}/applications/${row.metadata.name}`;
    };

    return [
      {
        title: `${columnTitles.application}`,
        field: 'name',
        render: (row: Application): ReactNode =>
          getBaseUrl(row) ? (
            <Link href={`${buildAppUrl(row)}`} target="_blank" rel="noopener">
              {row.metadata.name}{' '}
              <IconButton
                color="primary"
                size="small"
                aria-label={t(
                  'deploymentLifecycle.deploymentLifecycleHeader.openInArgoCD',
                  { appName: row.metadata.name },
                )}
              >
                <ExternalLinkIcon />
              </IconButton>
            </Link>
          ) : (
            row.metadata.name
          ),
      },
      {
        title: `${columnTitles.namespace}`,
        field: 'namespace',
        render: (row: Application): ReactNode => {
          return <>{row.spec.destination.namespace}</>;
        },
      },
      {
        title: `${columnTitles.instance}`,
        field: 'instance',
        render: (row: Application): ReactNode => {
          return <>{row.metadata?.instance?.name}</>;
        },
      },
      {
        title: `${columnTitles.server}`,
        field: 'server',
        render: (row: Application): ReactNode => {
          return (
            <>{row.spec.destination.server || row.spec.destination.name}</>
          );
        },
      },
      {
        title: `${columnTitles.revision}`,
        field: 'revision',
        render: (row: Application): ReactNode => {
          const historyList = row.status?.history ?? [];
          const latestRev = historyList.at(-1);
          const sources = latestRev?.sources ?? row.spec.sources;

          // Multi-source: build a combined revision display (e.g. "6.49.0 / abc1234")
          // showing Helm chart versions in full and git SHAs truncated to 7 chars.
          if (latestRev?.revisions && sources?.length) {
            const revisionText = sources
              .map((source, idx) => {
                const rev = latestRev.revisions?.[idx];
                if (!rev) return null;
                return source.chart ? rev : rev.substring(0, 7);
              })
              .filter(Boolean)
              .join(' / ');

            // Link to the first git source commit
            const gitIdx = sources.findIndex(s => !s.chart);
            const gitRev =
              gitIdx >= 0 ? latestRev.revisions?.[gitIdx] ?? '' : '';
            const gitRepoUrl =
              gitIdx >= 0 ? sources[gitIdx]?.repoURL ?? '' : '';
            const commitUrl = gitRev
              ? getCommitUrl(
                  gitRepoUrl,
                  gitRev,
                  entity?.metadata?.annotations || {},
                )
              : undefined;

            return commitUrl ? (
              <Link href={commitUrl} target="_blank" rel="noopener">
                {revisionText || '-'}
              </Link>
            ) : (
              <>{revisionText || '-'}</>
            );
          }

          // Single-source fallback
          const repoUrl = row?.spec?.source?.repoURL ?? '';
          const latestRevision = latestRev?.revision ?? '';
          const commitUrl = isAppHelmChartType(row)
            ? repoUrl
            : getCommitUrl(
                repoUrl,
                latestRevision,
                entity?.metadata?.annotations || {},
              );
          let latestRevisionLinkText = '-';
          if (latestRevision !== '') {
            latestRevisionLinkText = isAppHelmChartType(row)
              ? latestRevision
              : latestRevision.substring(0, 7);
          }
          return (
            <Link href={commitUrl} target="_blank" rel="noopener">
              {latestRevisionLinkText}
            </Link>
          );
        },
      },

      {
        id: 'test',
        title: `${columnTitles.lastDeployed}`,
        field: 'lastdeployed',
        customSort: (a: Application, b: Application) => {
          const bHistory = b?.status?.history ?? [];
          const bDeployedAt = bHistory?.at(-1)?.deployedAt;

          const aHistory = a?.status?.history ?? [];
          const aDeployedAt = aHistory?.at(-1)?.deployedAt;

          return moment(aDeployedAt).diff(moment(bDeployedAt));
        },
        render: (row: Application): ReactNode => {
          const history = row?.status?.history ?? [];
          const finishedAt = history.at(-1)?.deployedAt;
          return (
            <>
              {finishedAt
                ? moment(finishedAt).local().format('D/MM/YYYY, H:mm:ss')
                : null}
            </>
          );
        },
      },
      {
        title: `${columnTitles.syncStatus}`,
        field: 'syncstatus',
        customSort: (a: Application, b: Application): number => {
          const syncStatusOrder: string[] = Object.values(SyncStatuses);
          return (
            syncStatusOrder.indexOf(a?.status?.sync?.status) -
            syncStatusOrder.indexOf(b?.status?.sync?.status)
          );
        },
        render: (row: Application): ReactNode => <AppSyncStatus app={row} />,
      },
      {
        title: `${columnTitles.healthStatus}`,
        field: 'healthstatus',
        customSort: (a: Application, b: Application): number => {
          const healthStatusOrder: string[] = Object.values(HealthStatus);
          return (
            healthStatusOrder.indexOf(a?.status?.health?.status) -
            healthStatusOrder.indexOf(b?.status?.health?.status)
          );
        },
        render: (row: Application): ReactNode => <AppHealthStatus app={row} />,
      },
    ];
  }, [baseUrl, columnTitles, entity, t]);

  const visibleColumns = useMemo(
    () =>
      columns.filter(col => {
        if (!showInstance && col.field === 'instance') return false;
        if (!showServer && col.field === 'server') return false;
        return true;
      }),
    [columns, showInstance, showServer],
  );

  return !error && hasArgocdViewAccess ? (
    <Table
      title={tableTitle}
      options={{
        paging: true,
        search: false,
        draggable: false,
        padding: 'dense',
      }}
      isLoading={loading}
      data={apps}
      columns={visibleColumns}
    />
  ) : null;
};
export default DeploymentSummary;
