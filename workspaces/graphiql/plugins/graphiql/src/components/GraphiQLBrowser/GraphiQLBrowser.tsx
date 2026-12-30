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

import { lazy, useState, Suspense, ComponentProps } from 'react';
import { Tabs, TabList, Tab, TabPanel, Text } from '@backstage/ui';
import 'graphiql/style.css';
import { StorageBucket } from '../../lib/storage';
import { GraphQLEndpoint } from '../../lib/api';
import { Progress } from '@backstage/core-components';
import styles from './GraphiQLBrowser.module.css';

const GraphiQL = lazy(async () => {
  await import('./setupMonacoWorkers');
  const { GraphiQL: GraphiQLComponent, HISTORY_PLUGIN } = await import(
    'graphiql'
  );
  // GraphiQL v5 only adds the history plugin when no plugins are passed,
  // so always include it alongside any endpoint plugins
  return {
    default: (props: ComponentProps<typeof GraphiQLComponent>) => (
      <GraphiQLComponent
        {...props}
        plugins={[HISTORY_PLUGIN, ...(props.plugins ?? [])]}
      />
    ),
  };
});

type GraphiQLBrowserProps = {
  endpoints: GraphQLEndpoint[];
};

export const GraphiQLBrowser = (props: GraphiQLBrowserProps) => {
  const { endpoints } = props;

  const [tabId, setTabId] = useState<string>('0');

  if (!endpoints.length) {
    return (
      <Text as="h4" variant="title-large">
        No endpoints available
      </Text>
    );
  }

  return (
    <div className={styles.root}>
      <Suspense fallback={<Progress />}>
        <Tabs
          className={styles.tabContainer}
          selectedKey={tabId}
          onSelectionChange={key => setTabId(String(key))}
        >
          <TabList className={styles.tabs}>
            {endpoints.map(({ title }, index) => (
              <Tab key={index} id={String(index)}>
                {title}
              </Tab>
            ))}
          </TabList>
          {endpoints.map(({ id, fetcher, plugins }, index) => (
            <TabPanel key={id} id={String(index)} className={styles.tabPanel}>
              <div className={styles.graphiQlWrapper}>
                <GraphiQL
                  key={id}
                  fetcher={fetcher}
                  storage={StorageBucket.forLocalStorage(
                    `plugin/graphiql/data/${id}`,
                  )}
                  plugins={plugins}
                />
              </div>
            </TabPanel>
          ))}
        </Tabs>
      </Suspense>
    </div>
  );
};
