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
import { KIALI_PROVIDER } from '@backstage-community/plugin-kiali-common';
import {
  EdgeLabelMode,
  ENTITY,
  GraphDefinition,
  GraphType,
  TrafficRate,
} from '@backstage-community/plugin-kiali-common/types';
import { TrafficGraph } from '@backstage-community/plugin-kiali-react';
import { Entity } from '@backstage/catalog-model';
import { Content, InfoCard } from '@backstage/core-components';
import { useApi } from '@backstage/core-plugin-api';
import { CircularProgress } from '@material-ui/core';
import { Model } from '@patternfly/react-topology';
import {
  useRef,
  useState,
  useMemo,
  useCallback,
  useContext,
  useEffect,
} from 'react';
import { DefaultSecondaryMasthead } from '../../components/DefaultSecondaryMasthead/DefaultSecondaryMasthead';
import * as FilterHelper from '../../components/FilterList/FilterHelper';
import { TimeDurationComponent } from '../../components/Time/TimeDurationComponent';
import { getEntityNs } from '../../helpers/namespaces';
import { getErrorString, kialiApiRef } from '../../services/Api';
import { KialiAppState, KialiContext } from '../../store';
import { kialiStyle } from '../../styles/StyleUtils';
import { decorateGraphData } from './util/GraphDecorator';
import { generateDataModel } from './util/GraphGenerator';

// RHDH/NFS full-page graph: parent outlet has no height, so % heights collapse.
const graphFullPageStyle = kialiStyle({
  display: 'flex',
  flexDirection: 'column',
  height: 'calc(100dvh - var(--bui-header-height, 64px) - 340px)',
  minHeight: '320px',
  maxHeight: 'calc(100dvh - var(--bui-header-height, 64px) - 340px)',
  overflow: 'hidden',
  paddingBottom: 0,
});

// Entity catalog cards already set a fixed outer height (see TrafficGraphCard).
const graphEntityStyle = kialiStyle({
  display: 'flex',
  flexDirection: 'column',
  height: '100%',
  minHeight: '280px',
  overflow: 'hidden',
  paddingBottom: 0,
});

const graphBodyStyle = kialiStyle({
  flex: 1,
  minHeight: 0,
  display: 'flex',
  flexDirection: 'column',
});

const graphConfig = {
  id: 'g1',
  type: 'graph',
  // Use Dagre for the initial layout (clean/structured). Nodes are still draggable after render.
  layout: 'Dagre',
};

const getActiveNamespaceNames = (
  entity: Entity | undefined,
  activeNamespaces: KialiAppState['namespaces']['activeNamespaces'],
) => {
  if (entity) {
    return getEntityNs(entity);
  }
  return activeNamespaces.map(ns => ns.name);
};

const getActiveProvider = (
  entity: Entity | undefined,
  defaultProvider: string,
) => {
  return entity?.metadata?.annotations?.[KIALI_PROVIDER] ?? defaultProvider;
};
function TrafficGraphPage(props: { view?: string; entity?: Entity }) {
  const kialiState = useContext(KialiContext) as KialiAppState;
  const [errorProvider, setErrorProvider] = useState<string | undefined>(
    undefined,
  );
  const kialiClient = useApi(kialiApiRef);
  const alertUtilsRef = useRef(kialiState.alertUtils);
  alertUtilsRef.current = kialiState.alertUtils;

  const [duration, setDuration] = useState(FilterHelper.currentDuration());
  const [model, setModel] = useState<Model>({
    nodes: [],
    edges: [],
    graph: graphConfig,
  });
  const [loading, setLoading] = useState(true);

  const activeNamespacesKey = useMemo(
    () =>
      getActiveNamespaceNames(
        props.entity,
        kialiState.namespaces.activeNamespaces,
      ).join(','),
    [props.entity, kialiState.namespaces.activeNamespaces],
  );

  const activeNamespaces = useMemo(
    () => (activeNamespacesKey ? activeNamespacesKey.split(',') : []),
    [activeNamespacesKey],
  );

  const activeProvider = useMemo(
    () => getActiveProvider(props.entity, kialiState.providers.activeProvider),
    [props.entity, kialiState.providers.activeProvider],
  );

  const lastFetchedKey = useRef<string>('');
  const graphRequestIdRef = useRef(0);

  const fetchGraph = useCallback(
    async (requestId: number) => {
      const isCurrentRequest = () => requestId === graphRequestIdRef.current;

      kialiClient.setAnnotation(
        KIALI_PROVIDER,
        props.entity?.metadata.annotations?.[KIALI_PROVIDER] ||
          kialiState.providers.activeProvider,
      );

      if (activeNamespaces.length === 0) {
        if (isCurrentRequest()) {
          setModel({ nodes: [], edges: [], graph: graphConfig });
        }
        return;
      }

      const graphQueryElements = {
        appenders: 'health,deadNode,istio,serviceEntry,meshCheck,workloadEntry',
        activeNamespaces: activeNamespaces.join(','),
        namespaces: activeNamespaces.join(','),
        // Kiali graph API expects duration (e.g. "600s"). This makes the "From: 10m" dropdown actually affect the graph.
        duration: `${duration}s`,
        graphType: GraphType.VERSIONED_APP,
        injectServiceNodes: true,
        boxByNamespace: true,
        boxByCluster: true,
        showOutOfMesh: false,
        showSecurity: false,
        showVirtualServices: false,
        edgeLabels: [
          EdgeLabelMode.TRAFFIC_RATE,
          EdgeLabelMode.TRAFFIC_DISTRIBUTION,
        ],
        trafficRates: [
          TrafficRate.HTTP_REQUEST,
          TrafficRate.GRPC_TOTAL,
          TrafficRate.TCP_TOTAL,
        ],
      };

      try {
        const response = await kialiClient.getGraphElements(graphQueryElements);

        if (!isCurrentRequest()) {
          return;
        }

        if ('verify' in response) {
          setErrorProvider(
            `Error providing namespaces for ${activeProvider}, verify configuration for this provider: ${response.verify}`,
          );
          return;
        }

        const graphData = decorateGraphData(
          (response as GraphDefinition).elements,
          (response as GraphDefinition).duration,
        );
        const g = generateDataModel(graphData, graphQueryElements);
        setModel({
          nodes: g.nodes,
          edges: g.edges,
          graph: graphConfig,
        });
      } catch (error: any) {
        if (!isCurrentRequest()) {
          return;
        }
        setErrorProvider(error.toString());
        alertUtilsRef.current?.add(
          `Could not fetch services: ${getErrorString(error)}`,
        );
      }
    },
    [
      activeNamespaces,
      activeProvider,
      duration,
      props.entity,
      kialiClient,
      kialiState.providers.activeProvider,
    ],
  );

  // Fetch graph when dependencies change
  useEffect(() => {
    const currentKey = `${activeNamespacesKey}|${duration}|${activeProvider}`;
    const requestId = ++graphRequestIdRef.current;

    if (currentKey !== lastFetchedKey.current) {
      lastFetchedKey.current = currentKey;
      setErrorProvider(undefined);
      setLoading(true);

      fetchGraph(requestId).finally(() => {
        if (requestId === graphRequestIdRef.current) {
          setLoading(false);
        }
      });
    } else {
      setLoading(false);
    }

    return () => {
      graphRequestIdRef.current += 1;
    };
  }, [activeNamespacesKey, duration, activeProvider, fetchGraph]);

  const refresh = useCallback(async () => {
    lastFetchedKey.current = '';
    const requestId = ++graphRequestIdRef.current;
    setLoading(true);
    setErrorProvider(undefined);
    await fetchGraph(requestId);
    if (requestId === graphRequestIdRef.current) {
      setLoading(false);
    }
  }, [fetchGraph]);

  const graphStyle =
    props.view === ENTITY ? graphEntityStyle : graphFullPageStyle;

  if (loading) {
    return (
      <Content className={graphStyle} data-test="kiali-graph-card">
        <CircularProgress />
      </Content>
    );
  }

  // Don't show anything if no namespaces are selected
  if (activeNamespaces.length === 0) {
    return null;
  }

  const hasGraphData =
    (model.nodes?.length ?? 0) > 0 || (model.edges?.length ?? 0) > 0;

  return (
    <Content className={graphStyle} data-test="kiali-graph-card">
      {errorProvider ? (
        <InfoCard>{errorProvider}</InfoCard>
      ) : (
        <>
          {props.view !== ENTITY && (
            <DefaultSecondaryMasthead
              elements={[
                <TimeDurationComponent
                  key="DurationDropdown"
                  id="graph-duration-dropdown"
                  disabled={false}
                  duration={duration.toString()}
                  setDuration={setDuration}
                  label="From:"
                />,
              ]}
              onRefresh={refresh}
            />
          )}
          {hasGraphData ? (
            <div className={graphBodyStyle}>
              <TrafficGraph model={model} />
            </div>
          ) : (
            <InfoCard>No graph data for the selected namespaces.</InfoCard>
          )}
        </>
      )}
    </Content>
  );
}

export default TrafficGraphPage;
