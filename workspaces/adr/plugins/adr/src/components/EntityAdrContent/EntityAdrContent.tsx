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

import { Key, ReactNode, useEffect, useState } from 'react';

import { useNavigate, useSearchParams } from 'react-router-dom';
import useAsync from 'react-use/esm/useAsync';

import groupBy from 'lodash/groupBy';

import {
  Content,
  ContentHeader,
  ErrorPanel,
  InfoCard,
  Progress,
  SupportButton,
} from '@backstage/core-components';
import { configApiRef, useApi, useRouteRef } from '@backstage/core-plugin-api';
import { scmIntegrationsApiRef } from '@backstage/integration-react';
import {
  AdrFilePathFilterFn,
  ANNOTATION_ADR_LOCATION,
  getAdrLocationUrl,
  isAdrAvailable,
  madrFilePathFilter,
} from '@backstage-community/plugin-adr-common';
import {
  useEntity,
  MissingAnnotationEmptyState,
} from '@backstage/plugin-catalog-react';
import {
  Accordion,
  AccordionPanel,
  AccordionTrigger,
  Grid,
  List,
  ListRow,
  Tab,
  TabList,
  Tabs,
  Tag,
  TagGroup,
  Text,
} from '@backstage/ui';

import { adrApiRef, AdrFileInfo } from '../../api';
import { rootRouteRef } from '../../routes';
import { AdrContentDecorator, AdrReader } from '../AdrReader';
import { useTranslationRef } from '@backstage/core-plugin-api/alpha';
import { adrTranslationRef } from '../../translations';
import { EntityAdrListItemContext } from './EntityAdrListItemContext';
import styles from './EntityAdrContent.module.css';

const AdrListContainer = (props: {
  adrs: AdrFileInfo[];
  selectedAdr: string;
  title: string;
  statusComponent?: ReactNode;
}) => {
  const { adrs, selectedAdr, title, statusComponent } = props;
  const rootLink = useRouteRef(rootRouteRef);
  const navigate = useNavigate();

  // ponytail: text color only, BUI Tag doesn't expose a background/border
  // override prop like the previous MUI Chip did.
  const getStatusClass = (status: string) => {
    switch (status.toLowerCase()) {
      case 'accepted':
        return styles.adrLabelGood;
      case 'deprecated':
        return styles.adrLabelWarning;
      case 'rejected':
        return styles.adrLabelDangerous;
      default:
        return undefined;
    }
  };

  // React Aria renders list rows outside their collection tree, so a provider
  // around ListRow does not reach the rendered custom actions.
  const list = (
    <List
      aria-label={title || 'ADRs'}
      selectionMode="single"
      selectedKeys={selectedAdr ? [selectedAdr] : []}
      onSelectionChange={keys => {
        const [path] = keys;
        if (path) navigate(`${rootLink()}?record=${path}`);
      }}
    >
      {adrs.map(adr => (
        <ListRow
          id={adr.path}
          key={adr.path}
          textValue={adr.title ?? adr.name}
          description={adr.date}
          customActions={
            <EntityAdrListItemContext.Provider value={{ adr }}>
              {statusComponent ||
                (adr.status && (
                  <TagGroup>
                    <Tag size="small" className={getStatusClass(adr.status)}>
                      {adr.status}
                    </Tag>
                  </TagGroup>
                ))}
            </EntityAdrListItemContext.Provider>
          }
        >
          {adr.title ?? adr?.name.replace(/\.md$/, '')}
        </ListRow>
      ))}
    </List>
  );

  if (!title) {
    return list;
  }

  return (
    <Accordion defaultExpanded>
      <AccordionTrigger title={title} />
      <AccordionPanel>{list}</AccordionPanel>
    </Accordion>
  );
};

/**
 * Configuration for document categories in EntityAdrContent.
 * @public
 */
export type AdrCategoryConfig = {
  /** The category or type value defined in document front-matter (e.g. 'adr', 'legal', 'finance', 'rfc') */
  type: string;
  /** Display label for the category tab */
  label: string;
};

/**
 * Component for browsing ADRs on an entity page.
 * @public
 */
export const EntityAdrContent = (props: {
  contentDecorators?: AdrContentDecorator[];
  filePathFilterFn?: AdrFilePathFilterFn;
  statusComponent?: ReactNode;
  categories?: AdrCategoryConfig[];
}) => {
  const { contentDecorators, filePathFilterFn, statusComponent, categories } =
    props;
  const { entity } = useEntity();
  const [adrList, setAdrList] = useState<AdrFileInfo[]>([]);
  const [searchParams, setSearchParams] = useSearchParams();
  const scmIntegrations = useApi(scmIntegrationsApiRef);
  const adrApi = useApi(adrApiRef);
  const entityHasAdrs = isAdrAvailable(entity);
  const { t } = useTranslationRef(adrTranslationRef);

  const config = useApi(configApiRef);
  const appSupportConfigured = config?.getOptionalConfig('app.support');

  const { value, loading, error } = useAsync(async () => {
    const url = getAdrLocationUrl(entity, scmIntegrations);
    return adrApi.listAdrs(url);
  }, [entity, scmIntegrations]);

  const activeCategory =
    categories && categories.length > 0
      ? searchParams.get('category') ?? categories[0].type
      : undefined;

  const filteredAdrs = activeCategory
    ? adrList.filter(
        adr =>
          (adr.category ?? 'adr').toLowerCase() ===
          activeCategory.toLowerCase(),
      )
    : adrList;

  const selectedAdr =
    filteredAdrs.find(adr => adr.path === searchParams.get('record'))?.path ??
    '';

  const adrSubDirectoryFunc = (adr: AdrFileInfo) => {
    return adr.path.split('/').slice(0, -1).join('/');
  };

  useEffect(() => {
    if (filteredAdrs.length && !selectedAdr) {
      searchParams.set('record', filteredAdrs[0].path);
      setSearchParams(searchParams, { replace: true });
    }
  });

  useEffect(() => {
    if (!value?.data) {
      return;
    }

    const adrs: AdrFileInfo[] = value.data.filter(
      (item: AdrFileInfo) =>
        item.type === 'file' &&
        (filePathFilterFn
          ? filePathFilterFn(item.path)
          : madrFilePathFilter(item.path)),
    );

    setAdrList(adrs);
  }, [filePathFilterFn, value]);

  const handleCategoryChange = (key: Key) => {
    const newCategory = String(key);
    searchParams.set('category', newCategory);
    const newCategoryAdrs = adrList.filter(
      adr =>
        (adr.category ?? 'adr').toLowerCase() === newCategory.toLowerCase(),
    );
    if (newCategoryAdrs.length > 0) {
      searchParams.set('record', newCategoryAdrs[0].path);
    } else {
      searchParams.delete('record');
    }
    setSearchParams(searchParams, { replace: true });
  };

  const adrListGrouped = Object.entries(
    groupBy(filteredAdrs, adrSubDirectoryFunc),
  ).sort();

  return (
    <Content>
      <ContentHeader title={t('contentHeaderTitle')}>
        {appSupportConfigured && <SupportButton />}
      </ContentHeader>

      {!entityHasAdrs && (
        <MissingAnnotationEmptyState annotation={ANNOTATION_ADR_LOCATION} />
      )}

      {loading && <Progress />}

      {entityHasAdrs && !loading && error && (
        <ErrorPanel title={t('failedToFetch')} error={error} />
      )}

      {entityHasAdrs &&
        !loading &&
        !error &&
        (adrList.length ? (
          <>
            {categories && categories.length > 0 && (
              <div className={styles.categoryTabs}>
                <Tabs
                  selectedKey={activeCategory}
                  onSelectionChange={handleCategoryChange}
                >
                  <TabList aria-label="Document Categories">
                    {categories.map(cat => (
                      <Tab key={cat.type} id={cat.type}>
                        {cat.label}
                      </Tab>
                    ))}
                  </TabList>
                </Tabs>
              </div>
            )}
            {filteredAdrs.length ? (
              <Grid.Root columns={{ sm: '12' }} gap="4">
                <Grid.Item colSpan={{ sm: '3' }}>
                  <InfoCard>
                    <div className={styles.adrMenu}>
                      {adrListGrouped.map(([title, adrs]) => (
                        <AdrListContainer
                          adrs={adrs}
                          key={title}
                          selectedAdr={selectedAdr}
                          title={title}
                          statusComponent={statusComponent}
                        />
                      ))}
                    </div>
                  </InfoCard>
                </Grid.Item>
                <Grid.Item colSpan={{ sm: '9' }}>
                  {selectedAdr && (
                    <AdrReader
                      adr={selectedAdr}
                      decorators={contentDecorators}
                    />
                  )}
                </Grid.Item>
              </Grid.Root>
            ) : (
              <Text>{t('notFound')}</Text>
            )}
          </>
        ) : (
          <Text>{t('notFound')}</Text>
        ))}
    </Content>
  );
};
