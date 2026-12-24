/*
 * Copyright 2020 The Backstage Authors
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
import { useState, useEffect } from 'react';
import { Website } from '@backstage-community/plugin-lighthouse-common';
import { lighthouseApiRef } from '../../api';
import useInterval from 'react-use/esm/useInterval';
import {
  formatTime,
  CATEGORIES,
  CATEGORY_LABELS,
  buildSparklinesDataForItem,
} from '../../utils';
import { generatePath, resolvePath, useResolvedPath } from 'react-router-dom';
import AuditStatusIcon from '../AuditStatusIcon';

import { Table, TableColumn } from '@backstage/core-components';
import { ScoreTrendLine } from './ScoreTrendLine';
import { useApi } from '@backstage/core-plugin-api';
import { Flex, Link, Text } from '@backstage/ui';

const columns: TableColumn[] = [
  {
    title: 'Website URL',
    field: 'websiteUrl',
  },
  ...CATEGORIES.map(category => ({
    title: CATEGORY_LABELS[category],
    field: category,
  })),
  {
    title: 'Last Report',
    field: 'lastReport',
    cellStyle: {
      whiteSpace: 'nowrap',
    },
  },
  {
    title: 'Last Audit Triggered',
    field: 'lastAuditTriggered',
    cellStyle: {
      minWidth: 120,
    },
  },
];

export const AuditListTable = ({ items }: { items: Website[] }) => {
  const [websiteState, setWebsiteState] = useState(items);
  const lighthouseApi = useApi(lighthouseApiRef);
  const basePath = useResolvedPath('.').pathname;

  useEffect(() => {
    setWebsiteState(items);
  }, [items]);

  const runRefresh = (websites: Website[]) => {
    websites.forEach(async website => {
      const response = await lighthouseApi.getWebsiteForAuditId(
        website.lastAudit.id,
      );
      const auditStatus = response.lastAudit.status;
      if (auditStatus === 'COMPLETED' || auditStatus === 'FAILED') {
        const newWebsiteData = websiteState.slice(0);
        newWebsiteData[newWebsiteData.findIndex(w => w.url === response.url)] =
          response;
        setWebsiteState(newWebsiteData);
      }
    });
  };

  const runningWebsiteAudits = websiteState
    ? websiteState.filter(website => website.lastAudit.status === 'RUNNING')
    : [];

  useInterval(
    () => runRefresh(runningWebsiteAudits),
    runningWebsiteAudits.length > 0 ? 5000 : null,
  );

  const data = websiteState.map(website => {
    const trendlineData = buildSparklinesDataForItem(website);
    const trendlines: any = {};
    CATEGORIES.forEach(category => {
      trendlines[category] = (
        <ScoreTrendLine
          title={`trendline for ${CATEGORY_LABELS[category]} category of ${website.url}`}
          data={trendlineData[category] || []}
        />
      );
    });

    return {
      websiteUrl: (
        <Link
          href={
            resolvePath(
              generatePath('audit/:id', { id: website.lastAudit.id }),
              basePath,
            ).pathname
          }
        >
          {website.url}
        </Link>
      ),
      ...trendlines,
      lastReport: (
        <Flex align="center" gap="1">
          <AuditStatusIcon audit={website.lastAudit} />
          <Text as="span">
            {website.lastAudit.status.toLocaleUpperCase('en-US')}
          </Text>
        </Flex>
      ),
      lastAuditTriggered: formatTime(website.lastAudit.timeCreated),
    };
  });

  return (
    <Table
      options={{
        paging: false,
        toolbar: false,
      }}
      columns={columns}
      data={data}
    />
  );
};

export default AuditListTable;
