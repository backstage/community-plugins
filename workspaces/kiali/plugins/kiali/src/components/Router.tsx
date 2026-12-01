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
import {
  ANNOTATION_SUPPORTED,
  pluginId,
} from '@backstage-community/plugin-kiali-common';
import { Entity } from '@backstage/catalog-model';
import { Content, Page } from '@backstage/core-components';
import { makeStyles } from '@material-ui/core/styles';
import { useEntity } from '@backstage/plugin-catalog-react';
import { Route, Routes } from 'react-router-dom';
import '@patternfly/patternfly/patternfly.css';
import '@patternfly/patternfly/patternfly-addons.css';
import '@patternfly/patternfly/patternfly-charts.css';
import { PATTERNFLY_CSS_LOADED } from '../styles/patternflyImports';
import { HeaderBackgroundProvider } from '../contexts/HeaderBackgroundContext';

void PATTERNFLY_CSS_LOADED;
import { AppDetailsPage } from '../pages/AppDetails/AppDetailsPage';
import { AppListPage } from '../pages/AppList/AppListPage';
import { IstioConfigDetailsPage } from '../pages/IstioConfigDetails/IstioConfigDetailsPage';
import { IstioConfigListPage } from '../pages/IstioConfigList/IstioConfigListPage';
import { KialiNoPath } from '../pages/Kiali';
import { KialiHeader } from '../pages/Kiali/Header/KialiHeader';
import { KialiHeaderEntity } from '../pages/Kiali/Header/KialiHeaderEntity';
import { KialiTabs } from '../pages/Kiali/Header/KialiTabs';
import { KialiEntity } from '../pages/Kiali/KialiEntity';
import { KialiNoAnnotation } from '../pages/Kiali/KialiNoAnnotation';
import { OverviewPage } from '../pages/Overview/OverviewPage';
import { ServiceDetailsPage } from '../pages/ServiceDetails/ServiceDetailsPage';
import { ServiceListPage } from '../pages/ServiceList/ServiceListPage';
import TrafficGraphPage from '../pages/TrafficGraph/TrafficGraphPage';
import { WorkloadDetailsPage } from '../pages/WorkloadDetails/WorkloadDetailsPage';
import { WorkloadListPage } from '../pages/WorkloadList/WorkloadListPage';
import {
  appDetailRouteRef,
  appsRouteRef,
  istioConfigDetailRouteRef,
  istioConfigRouteRef,
  overviewRouteRef,
  servicesDetailRouteRef,
  servicesRouteRef,
  trafficGraphRouteRef,
  workloadsDetailRouteRef,
  workloadsRouteRef,
} from '../routes';
import { KialiProvider } from '../store/KialiProvider';
import { TechPreviewWarning } from './Banners/TechPreviewWarning';

const useStyles = makeStyles(theme => ({
  // PatternFly global CSS can force a light page surface; pin Content to the
  // Backstage theme so light stays white and dark follows palette.background.
  content: {
    backgroundColor: theme.palette.background.default,
  },
}));

export const KIALI_PROVIDER = 'kiali.io/provider';

export const isKialiAvailable = (entity: Entity) => {
  let validated = false;
  ANNOTATION_SUPPORTED.forEach(key => {
    if (entity.metadata.annotations?.[key]) {
      validated = true;
    }
  });
  return validated;
};

/*
  Router for entity
*/

export const getEntityRoutes = () => {
  return (
    <Routes>
      <Route path="/*" element={<KialiEntity />} />
      <Route
        path={`${workloadsDetailRouteRef.path}`}
        element={<WorkloadDetailsPage entity />}
      />
      <Route
        path={`${servicesDetailRouteRef.path}`}
        element={<ServiceDetailsPage entity />}
      />
      <Route
        path={`${appDetailRouteRef.path}`}
        element={<AppDetailsPage entity />}
      />
      <Route
        path={`${istioConfigDetailRouteRef.path}`}
        element={<IstioConfigDetailsPage entity />}
      />
      <Route
        path={`${trafficGraphRouteRef.path}`}
        element={<TrafficGraphPage />}
      />
      <Route path="*" element={<KialiNoPath />} />
    </Routes>
  );
};
export const EmbeddedRouter = () => {
  const { entity } = useEntity();

  return !isKialiAvailable(entity) ? (
    <KialiNoAnnotation />
  ) : (
    <KialiProvider entity={entity}>
      <KialiHeaderEntity />
      <TechPreviewWarning />
      {getEntityRoutes()}
    </KialiProvider>
  );
};

export const getRoutes = (dev?: boolean) => {
  return (
    <Routes>
      <Route path="/*" element={<OverviewPage />} />
      <Route
        path={dev ? `/${pluginId}/overview` : overviewRouteRef.path}
        element={<OverviewPage />}
      />
      <Route
        path={dev ? `/${pluginId}/workloads` : workloadsRouteRef.path}
        element={<WorkloadListPage />}
      />
      <Route
        path={dev ? `/${pluginId}/services` : servicesRouteRef.path}
        element={<ServiceListPage />}
      />
      <Route
        path={dev ? `/${pluginId}/applications` : appsRouteRef.path}
        element={<AppListPage />}
      />
      <Route
        path={dev ? `/${pluginId}/istio` : istioConfigRouteRef.path}
        element={<IstioConfigListPage />}
      />
      <Route
        path={dev ? `/${pluginId}/graph` : trafficGraphRouteRef.path}
        element={<TrafficGraphPage />}
      />
      <Route
        path={
          dev
            ? `/${pluginId}/workloads/:namespace/:workload`
            : workloadsDetailRouteRef.path
        }
        element={<WorkloadDetailsPage />}
      />
      <Route
        path={
          dev
            ? `/${pluginId}/services/:namespace/:service`
            : servicesDetailRouteRef.path
        }
        element={<ServiceDetailsPage />}
      />
      <Route
        path={
          dev
            ? `/${pluginId}/applications/:namespace/:app`
            : appDetailRouteRef.path
        }
        element={<AppDetailsPage />}
      />
      <Route
        path={
          dev
            ? `/${pluginId}/istio/:namespace/:objectType/:object`
            : istioConfigDetailRouteRef.path
        }
        element={<IstioConfigDetailsPage />}
      />
      {dev && (
        <Route path={`/${pluginId}/kiali/entity`} element={<KialiEntity />} />
      )}
      <Route path="*" element={<KialiNoPath />} />
    </Routes>
  );
};

export const Router = () => {
  const classes = useStyles();
  return (
    <KialiProvider>
      <Page themeId="service">
        <HeaderBackgroundProvider>
          <KialiHeader />
          <KialiTabs />
        </HeaderBackgroundProvider>
        <Content stretch className={classes.content}>
          <TechPreviewWarning />
          {getRoutes()}
        </Content>
      </Page>
    </KialiProvider>
  );
};
