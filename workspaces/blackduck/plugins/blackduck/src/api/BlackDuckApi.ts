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
import { createApiRef } from '@backstage/core-plugin-api';

/** @public */
export const blackduckApiRef = createApiRef<BlackDuckApi>({
  id: 'plugin.blackduck.service',
});

/** @public */
export interface BlackDuckApi {
  /**
   * Returns the vulnerable components of the Black Duck project bound to the
   * entity. Defaults to the version in the entity annotation; another version
   * of the same project can be requested.
   */
  getVulns(entityRef: string, projectVersion?: string): Promise<any>;

  /**
   * Returns the risk profile of the Black Duck project version bound to the
   * entity.
   */
  getRiskProfile(entityRef: string): Promise<any>;

  /**
   * Returns the versions of the Black Duck project bound to the entity.
   */
  getProjectVersions(entityRef: string): Promise<any>;
}
