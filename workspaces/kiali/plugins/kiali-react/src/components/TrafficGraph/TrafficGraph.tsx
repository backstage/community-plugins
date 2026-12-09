/*
 * Copyright 2025 The Backstage Authors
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
  action,
  createTopologyControlButtons,
  defaultControlButtonsOptions,
  Model,
  TopologyControlBar,
  TopologyView,
  Visualization,
  VisualizationProvider,
  VisualizationSurface,
} from '@patternfly/react-topology';
// Required for nodes/edges to render; without these CSS files the graph
// collapses to black bars / fragments (especially under RHDH dynamic plugins).
import '@patternfly/react-topology/dist/esm/css/topology-view.css';
import '@patternfly/react-topology/dist/esm/css/topology-components.css';
import '@patternfly/react-topology/dist/esm/css/topology-controlbar.css';
import { useEffect, useState, useRef, useCallback } from 'react';
import { KialiComponentFactory } from './factories/KialiComponentFactory';
import { KialiLayoutFactory } from './factories/KialiLayoutFactory';

const FIT_PADDING = 40;

const getVisualization = (): Visualization => {
  const vis = new Visualization();

  vis.registerLayoutFactory(KialiLayoutFactory);
  vis.registerComponentFactory(KialiComponentFactory);
  vis.setFitToScreenOnLayout(true);

  return vis;
};

/**
 * TrafficGraph component for visualizing traffic topology.
 *
 * @public
 */
export const TrafficGraph = (props: { model: Model }) => {
  const [controller] = useState(getVisualization());
  const prevModelRef = useRef<Model | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const fitGraph = useCallback(() => {
    const graph = controller.getGraph();
    if (!graph) {
      return;
    }
    // Skip fit while the host still has no measurable size (RHDH/% height).
    const host = containerRef.current;
    if (host && (host.clientHeight < 100 || host.clientWidth < 100)) {
      return;
    }
    graph.fit(FIT_PADDING);
  }, [controller]);

  useEffect(() => {
    // Only update if model actually changed
    if (prevModelRef.current === props.model) {
      return;
    }

    const hasData =
      (props.model.nodes?.length ?? 0) > 0 ||
      (props.model.edges?.length ?? 0) > 0;

    if (hasData) {
      controller.fromModel(props.model, true);
      // Layout + host size settle asynchronously under dynamic plugins.
      requestAnimationFrame(() => {
        setTimeout(fitGraph, 100);
      });
    }

    prevModelRef.current = props.model;
  }, [props.model, controller, fitGraph]);

  // Re-fit when the RHDH layout finally assigns a real height.
  useEffect(() => {
    const host = containerRef.current;
    if (!host || typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    let lastH = 0;
    const ro = new ResizeObserver(entries => {
      const h = entries[0]?.contentRect.height ?? 0;
      if (h >= 100 && Math.abs(h - lastH) > 20) {
        lastH = h;
        fitGraph();
      }
    });
    ro.observe(host);
    return () => ro.disconnect();
  }, [fitGraph]);

  return (
    <div
      ref={containerRef}
      style={{ flex: 1, minHeight: 0, height: '100%', width: '100%' }}
    >
      <TopologyView
        style={{ height: '100%', minHeight: 0 }}
        controlBar={
          <TopologyControlBar
            controlButtons={createTopologyControlButtons({
              ...defaultControlButtonsOptions,
              zoomInCallback: action(() => {
                controller.getGraph().scaleBy(4 / 3);
              }),
              zoomOutCallback: action(() => {
                controller.getGraph().scaleBy(0.75);
              }),
              fitToScreenCallback: action(() => {
                controller.getGraph().fit(FIT_PADDING);
              }),
              resetViewCallback: action(() => {
                controller.getGraph().reset();
                controller.getGraph().layout();
              }),
              legend: false,
              zoomInAriaLabel: '',
              zoomOutAriaLabel: '',
              fitToScreenAriaLabel: '',
              resetViewAriaLabel: '',
              zoomInTip: '',
              zoomOutTip: '',
              fitToScreenTip: '',
              resetViewTip: '',
            })}
          />
        }
      >
        <VisualizationProvider controller={controller}>
          <VisualizationSurface />
        </VisualizationProvider>
      </TopologyView>
    </div>
  );
};
