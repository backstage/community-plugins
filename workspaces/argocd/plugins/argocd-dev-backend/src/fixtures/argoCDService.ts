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

import type {
  Application,
  InstanceApplications,
  RevisionInfo,
} from '@backstage-community/plugin-argocd-common';

import { DEV_INSTANCE_APPLICATIONS, mockIdRevisions } from './fixtureData';

/**
 * Fixture-backed stand-in for ArgoCDService used by the e2e/dev harness.
 * Serves the same DEV_INSTANCE_APPLICATIONS payloads the previous in-browser
 * MockArgoCDApiClient used, so Playwright scenarios stay stable without a
 * live Argo CD.
 */
export class FixtureArgoCDService {
  async listArgoApps(
    instanceName: string,
    options?: {
      selector?: string;
      name?: string;
      appNamespace?: string;
      project?: string;
    },
  ): Promise<{ items: Application[] }> {
    let apps = DEV_INSTANCE_APPLICATIONS[instanceName] ?? [];

    if (options?.name) {
      apps = apps.filter(app => app.metadata.name === options.name);
    }

    if (options?.selector) {
      const decodedSelector = decodeURIComponent(options.selector);
      const [labelKey, labelValue] = decodedSelector.split('=', 2);
      apps = apps.filter(app => app.metadata.labels?.[labelKey] === labelValue);
    }

    // Intentionally ignore project / appNamespace filters — fixture app
    // metadata uses project "janus" while e2e entities annotate
    // argocd/project-name: project-name (same as the previous in-browser mock).

    return { items: apps };
  }

  async getApplication(
    instanceName: string,
    options?: {
      appNamespace?: string;
      appName?: string;
      project?: string;
    },
  ): Promise<Application> {
    if (!DEV_INSTANCE_APPLICATIONS[instanceName]) {
      throw new Error(
        `Failed to fetch Application from Instance ${instanceName} : ArgoCD Instance ${instanceName} not found`,
      );
    }

    const result = DEV_INSTANCE_APPLICATIONS[instanceName].find(
      app => app.metadata.name === options?.appName,
    );
    if (!result) {
      throw new Error(
        `Failed to fetch data, status 403: Insufficient permissions for ArgoCD server`,
      );
    }
    return result;
  }

  async getRevisionDetails(
    _instanceName: string,
    _appName: string,
    revisionID: string,
    _options?: {
      appNamespace?: string;
      sourceIndex?: string;
    },
  ): Promise<RevisionInfo> {
    const revision = mockIdRevisions[revisionID];
    if (!revision) {
      return {
        author: 'unknown',
        date: new Date(0),
        message: `Fixture revision ${revisionID}`,
        revisionID,
      };
    }
    return revision;
  }

  async findApplications(options: {
    appName: string;
    project?: string;
    appNamespace?: string;
    expand?: string;
  }): Promise<InstanceApplications[]> {
    const { appName, project, appNamespace, expand } = options;
    const includeApplications = expand === 'applications';
    const result: InstanceApplications[] = [];

    // project / appNamespace ignored — see listArgoApps.
    void project;
    void appNamespace;

    for (const [instanceName, apps] of Object.entries(
      DEV_INSTANCE_APPLICATIONS,
    )) {
      const matchingApps = apps.filter(app => app.metadata.name === appName);

      if (matchingApps.length === 0) {
        continue;
      }

      result.push({
        name: instanceName,
        url: matchingApps[0].metadata.instance.url,
        appName: [appName],
        ...(includeApplications && { applications: matchingApps }),
      });
    }

    return result;
  }
}
