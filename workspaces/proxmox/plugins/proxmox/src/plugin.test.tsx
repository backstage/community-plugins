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

import {
  createExtensionTester,
  renderInTestApp,
} from '@backstage/frontend-test-utils';
import { EntityProvider } from '@backstage/plugin-catalog-react';
import {
  EntityCardBlueprint,
  EntityContentBlueprint,
} from '@backstage/plugin-catalog-react/alpha';
import { FormFieldBlueprint } from '@backstage/plugin-scaffolder-react/alpha';
import { SearchResultListItemBlueprint } from '@backstage/plugin-search-react/alpha';
import { screen } from '@testing-library/react';
import {
  annotatedEntity,
  ingestedEntity,
  runningVm,
  unrelatedEntity,
} from './__fixtures__/details';
import { guestHistory } from './__fixtures__/usage';
import { proxmoxApiRef } from './api/ProxmoxApi';
// The package entry, as an app's feature discovery loads it.
import proxmoxPlugin, { isProxmoxAvailable } from './index';

describe('proxmoxPlugin', () => {
  const getEntityDetails = jest.fn(async () => runningVm);
  const getEntityUsageHistory = jest.fn(async () => guestHistory);
  const apis = [
    [proxmoxApiRef, { getEntityDetails, getEntityUsageHistory }],
  ] as const;

  beforeEach(() => getEntityDetails.mockClear());

  it('is a new frontend system plugin with an API, a card and a tab', () => {
    expect(proxmoxPlugin.$$type).toBe('@backstage/FrontendPlugin');
    expect(proxmoxPlugin.getExtension('api:proxmox')).toBeDefined();
    expect(
      proxmoxPlugin.getExtension('entity-card:proxmox/details'),
    ).toBeDefined();
    expect(
      proxmoxPlugin.getExtension('entity-content:proxmox/details'),
    ).toBeDefined();
  });

  it('gives scaffolder templates form fields that offer what Proxmox has', async () => {
    const fields = await Promise.all(
      (
        [
          'scaffolder-form-field:proxmox/connection-picker',
          'scaffolder-form-field:proxmox/node-picker',
          'scaffolder-form-field:proxmox/vm-picker',
          'scaffolder-form-field:proxmox/container-picker',
          'scaffolder-form-field:proxmox/template-picker',
          'scaffolder-form-field:proxmox/storage-picker',
          'scaffolder-form-field:proxmox/pool-picker',
          'scaffolder-form-field:proxmox/os-template-picker',
        ] as const
      ).map(id =>
        createExtensionTester(proxmoxPlugin.getExtension(id)).get(
          FormFieldBlueprint.dataRefs.formFieldLoader,
        )(),
      ),
    );
    // What a template names as `ui:field`.
    expect(
      fields.map(field => (field as unknown as { name: string }).name),
    ).toEqual([
      'ProxmoxConnectionPicker',
      'ProxmoxNodePicker',
      'ProxmoxVmPicker',
      'ProxmoxContainerPicker',
      'ProxmoxTemplatePicker',
      'ProxmoxStoragePicker',
      'ProxmoxPoolPicker',
      'ProxmoxOsTemplatePicker',
    ]);
  });

  it('shows the Proxmox documents of the search page, and only those', async () => {
    const extension = proxmoxPlugin.getExtension(
      'search-result-list-item:proxmox',
    );
    const item = createExtensionTester(extension).get(
      SearchResultListItemBlueprint.dataRefs.item,
    );
    const result = (type: string) => ({
      type,
      document: {
        title: 'web-01',
        text: '',
        location: '/proxmox/instances/pve.example.com%3A8006/guests/101',
        kind: 'vm',
        instance: 'pve.example.com:8006',
        instanceTitle: 'Homelab',
        node: 'pve1',
        vmid: 101,
        status: 'running',
      },
    });
    expect(item.predicate?.(result('proxmox'))).toBe(true);
    expect(item.predicate?.(result('software-catalog'))).toBe(false);

    const Item = item.component;
    await renderInTestApp(
      <Item result={result('proxmox').document} rank={1} />,
    );
    expect(await screen.findByRole('link', { name: 'web-01' })).toHaveAttribute(
      'href',
      '/proxmox/instances/pve.example.com%3A8006/guests/101',
    );
    expect(
      screen.getByText('Virtual machine 101 · node pve1 · Homelab'),
    ).toBeInTheDocument();
  });

  it('applies to every entity with a Proxmox annotation, whatever its kind', () => {
    const withAnnotations = (annotations?: Record<string, string>) => ({
      ...unrelatedEntity,
      metadata: { name: 'x', annotations },
    });

    expect(isProxmoxAvailable(ingestedEntity)).toBe(true);
    expect(isProxmoxAvailable(annotatedEntity)).toBe(true);
    expect(
      isProxmoxAvailable(withAnnotations({ 'proxmox.com/node': 'pve1' })),
    ).toBe(true);
    expect(
      isProxmoxAvailable(
        withAnnotations({ 'proxmox.com/instance': 'pve.example.com:8006' }),
      ),
    ).toBe(true);

    expect(
      isProxmoxAvailable(withAnnotations({ 'proxmox.com/tag': 'shop' })),
    ).toBe(true);
    expect(
      isProxmoxAvailable(withAnnotations({ 'proxmox.com/pool': 'pool-prod' })),
    ).toBe(true);

    expect(isProxmoxAvailable(unrelatedEntity)).toBe(false);
    expect(isProxmoxAvailable(withAnnotations(undefined))).toBe(false);
    expect(
      isProxmoxAvailable(withAnnotations({ 'proxmox.com/vmid': ' ' })),
    ).toBe(false);
    expect(
      isProxmoxAvailable(withAnnotations({ 'proxmox.com/other': 'x' })),
    ).toBe(false);
  });

  it('renders the card for ingested and hand-annotated entities only', async () => {
    const card = createExtensionTester(
      proxmoxPlugin.getExtension('entity-card:proxmox/details'),
      { apis },
    );
    const filter = card.get(EntityCardBlueprint.dataRefs.filterFunction)!;
    expect(filter(ingestedEntity)).toBe(true);
    expect(filter(annotatedEntity)).toBe(true);
    expect(filter(unrelatedEntity)).toBe(false);

    for (const [entity, ref] of [
      [ingestedEntity, 'resource:default/pve.example.com-8006-100'],
      [annotatedEntity, 'component:default/shop'],
    ] as const) {
      const { unmount } = renderInTestApp(
        <EntityProvider entity={entity}>{card.reactElement()}</EntityProvider>,
        { apis },
      );
      expect(
        await screen.findByRole('heading', {
          name: 'Virtual machine web-01 (100)',
        }),
      ).toBeInTheDocument();
      expect(getEntityDetails).toHaveBeenLastCalledWith(ref);
      unmount();
    }
  });

  it('renders the "Proxmox" tab for ingested and hand-annotated entities only', async () => {
    const content = createExtensionTester(
      proxmoxPlugin.getExtension('entity-content:proxmox/details'),
      { apis },
    );
    const filter = content.get(EntityContentBlueprint.dataRefs.filterFunction)!;
    expect(filter(ingestedEntity)).toBe(true);
    expect(filter(annotatedEntity)).toBe(true);
    expect(filter(unrelatedEntity)).toBe(false);
    expect(content.get(EntityContentBlueprint.dataRefs.title)).toBe('Proxmox');
    expect(content.get(EntityContentBlueprint.dataRefs.group)).toBe(
      'operation',
    );

    for (const [entity, ref] of [
      [ingestedEntity, 'resource:default/pve.example.com-8006-100'],
      [annotatedEntity, 'component:default/shop'],
    ] as const) {
      const { unmount } = renderInTestApp(
        <EntityProvider entity={entity}>
          {content.reactElement()}
        </EntityProvider>,
        { apis },
      );
      expect(
        await screen.findByRole('heading', { name: 'All configuration' }),
      ).toBeInTheDocument();
      expect(getEntityDetails).toHaveBeenLastCalledWith(ref);
      unmount();
    }
  });
});
