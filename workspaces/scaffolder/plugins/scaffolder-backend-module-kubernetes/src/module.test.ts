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
import { mockServices, startTestBackend } from '@backstage/backend-test-utils';
import {
  scaffolderActionsExtensionPoint,
  type TemplateAction,
} from '@backstage/plugin-scaffolder-node';
import { createMockActionContext } from '@backstage/plugin-scaffolder-node-test-utils';
import { scaffolderModuleKubernetesAction } from './module';

describe('scaffolderModuleKubernetesAction', () => {
  it('registers kubernetes:create-namespace via the scaffolder extension point', async () => {
    const registeredIds: string[] = [];
    const extensionPoint = {
      addActions: (...actions: { id: string }[]) => {
        registeredIds.push(...actions.map(action => action.id));
      },
    };

    await startTestBackend({
      extensionPoints: [[scaffolderActionsExtensionPoint, extensionPoint]],
      features: [
        scaffolderModuleKubernetesAction,
        mockServices.discovery.factory(),
        mockServices.auth.factory(),
        mockServices.rootConfig.factory({ data: {} }),
      ],
    });

    expect(registeredIds).toEqual(['kubernetes:create-namespace']);
  });

  it('still registers the action when platform-token mode has no clusters', async () => {
    const registered: TemplateAction[] = [];
    const extensionPoint = {
      addActions: (...actions: TemplateAction[]) => {
        registered.push(...actions);
      },
    };

    await startTestBackend({
      extensionPoints: [[scaffolderActionsExtensionPoint, extensionPoint]],
      features: [
        scaffolderModuleKubernetesAction,
        mockServices.discovery.factory(),
        mockServices.auth.factory(),
        mockServices.rootConfig.factory({
          data: {
            scaffolder: {
              kubernetes: {
                allowUserToken: false,
              },
            },
          },
        }),
      ],
    });

    expect(registered.map(action => action.id)).toEqual([
      'kubernetes:create-namespace',
    ]);
    await expect(
      registered[0].handler(
        createMockActionContext({
          input: {
            namespace: 'foo',
            url: 'https://kube-api:5000',
            skipTLSVerify: false,
          },
        }),
      ),
    ).rejects.toThrow(/no config clusters with authProvider serviceAccount/);
  });
});
