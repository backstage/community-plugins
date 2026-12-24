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
import { readdirSync, readFileSync } from 'fs';
import { resolve } from 'path';
import { parse } from 'yaml';
import {
  PROXMOX_INSTANCE_ANNOTATION,
  PROXMOX_VMID_ANNOTATION,
} from '@backstage-community/plugin-proxmox-common';
import { PROXMOX_ACTION_NAMES } from './index';
import { setupActions } from '../__testUtils__/actionHarness';

const TEMPLATE_DIR = resolve(
  __dirname,
  '../../../../examples/proxmox-templates',
);

type Template = {
  metadata: { name: string; title: string; description: string };
  spec: {
    owner: string;
    type: string;
    parameters: Array<{
      required?: string[];
      properties?: Record<string, unknown>;
    }>;
    steps: Array<{
      id: string;
      action: string;
      if?: string;
      input: Record<string, unknown> & { waitForCompletion?: boolean };
    }>;
    output?: { links?: Array<{ url?: string }>; text?: unknown[] };
  };
};

const SHOWCASE_DIR = resolve(TEMPLATE_DIR, 'showcase');
const SELF_SERVICE_DIR = resolve(TEMPLATE_DIR, 'self-service');

function load(dir: string): Array<[string, Template]> {
  return readdirSync(dir)
    .filter(file => file.endsWith('.yaml'))
    .map(file => [file, parse(readFileSync(resolve(dir, file), 'utf8'))]);
}

// Per-action templates live at the top level; multi-step showcase templates
// live in their own directory, so the one-template-per-action invariant below
// stays meaningful.
const templates = load(TEMPLATE_DIR);
const showcases = load(SHOWCASE_DIR);
const selfService = load(SELF_SERVICE_DIR);
// The first day of a guest, and what comes after.
const requests = selfService.filter(([file]) => file.startsWith('request-'));
const dayTwo = selfService.filter(([file]) => !file.startsWith('request-'));

describe('Proxmox software templates', () => {
  it('ships exactly one template per action', () => {
    const actions = templates.map(
      ([, template]) => template.spec.steps[0].action,
    );

    expect(actions.sort()).toEqual(
      PROXMOX_ACTION_NAMES.map(name => `proxmox:${name}`).sort(),
    );
    expect(new Set(actions).size).toBe(templates.length);
  });

  it('ships at least one showcase template, kept apart from the per-action ones', () => {
    expect(showcases.length).toBeGreaterThan(0);
    expect(templates.map(([file]) => file)).not.toContain('showcase');
  });

  it('runs exactly one step per per-action template', () => {
    for (const [file, template] of templates) {
      expect([file, template.spec.steps.length]).toEqual([file, 1]);
    }
  });

  it('names the action it invokes in its description', () => {
    for (const [file, template] of templates) {
      expect([file, template.metadata.description]).toEqual([
        file,
        expect.stringContaining(template.spec.steps[0].action),
      ]);
    }
  });

  it('declares a consistent owner and type', () => {
    for (const [file, template] of templates) {
      expect([file, template.spec.owner, template.spec.type]).toEqual([
        file,
        'user:guest',
        'proxmox-action',
      ]);
    }
  });

  it('marks as required exactly the inputs the action requires', async () => {
    const { registry } = setupActions();
    const { actions } = await registry.list();
    const required = Object.fromEntries(
      actions.map(action => [
        `proxmox:${action.name}`,
        (
          (action.schema.input as { required?: string[] }).required ?? []
        ).sort(),
      ]),
    );

    for (const [file, template] of templates) {
      const action = template.spec.steps[0].action;
      const templateRequired = template.spec.parameters
        .flatMap(section => section.required ?? [])
        .sort();

      expect([file, templateRequired]).toEqual([file, required[action]]);
    }
  });

  it('passes every parameter it collects through to the action', () => {
    for (const [file, template] of templates) {
      const parameters = template.spec.parameters.flatMap(section =>
        Object.keys(section.properties ?? {}),
      );
      const input = template.spec.steps[0].input;

      for (const parameter of parameters) {
        expect([file, parameter, input[parameter]]).toEqual([
          file,
          parameter,
          `\${{ parameters.${parameter} }}`,
        ]);
      }
    }
  });

  it('only passes inputs the action accepts', async () => {
    const { registry } = setupActions();
    const { actions } = await registry.list();
    const accepted = Object.fromEntries(
      actions.map(action => [
        `proxmox:${action.name}`,
        Object.keys(
          (action.schema.input as { properties?: object }).properties ?? {},
        ),
      ]),
    );

    for (const [file, template] of templates) {
      const action = template.spec.steps[0].action;
      for (const key of Object.keys(template.spec.steps[0].input)) {
        expect([file, key]).toEqual([
          file,
          expect.stringMatching(
            new RegExp(`^(${accepted[action].join('|')})$`),
          ),
        ]);
      }
    }
  });

  it('reports the connection and the identifying values it acted on', () => {
    for (const [file, template] of templates) {
      const rendered = JSON.stringify(template.spec.output);
      expect([file, rendered]).toEqual([
        file,
        expect.stringContaining('connectionTitle'),
      ]);
    }
  });

  describe('showcase templates', () => {
    it('only reference registered actions', async () => {
      const { registry } = setupActions();
      const { actions } = await registry.list();
      const registered = actions.map(action => `proxmox:${action.name}`);

      for (const [file, template] of showcases) {
        for (const step of template.spec.steps) {
          expect([file, step.action]).toEqual([
            file,
            expect.stringMatching(new RegExp(`^(${registered.join('|')})$`)),
          ]);
        }
      }
    });

    it('chain more than one step, which is what makes them showcases', () => {
      for (const [file, template] of showcases) {
        expect([file, template.spec.steps.length > 1]).toEqual([file, true]);
      }
    });

    it('are typed apart from the per-action templates', () => {
      for (const [file, template] of showcases) {
        expect([file, template.spec.type]).toEqual([file, 'proxmox-showcase']);
      }
    });

    it('pass every parameter they collect through to a step', () => {
      for (const [file, template] of showcases) {
        const parameters = template.spec.parameters.flatMap(section =>
          Object.keys(section.properties ?? {}),
        );
        const used = JSON.stringify(template.spec.steps);

        for (const parameter of parameters) {
          expect([
            file,
            parameter,
            used.includes(`parameters.${parameter}`),
          ]).toEqual([file, parameter, true]);
        }
      }
    });

    it('feed the task ids of their non-waiting steps into a waiting step', () => {
      for (const [file, template] of showcases) {
        const waiting = template.spec.steps.filter(
          step => step.action === 'proxmox:wait-for-tasks',
        );
        if (waiting.length === 0) {
          continue;
        }
        const notWaiting = template.spec.steps.filter(
          step => step.input?.waitForCompletion === false,
        );
        expect([file, notWaiting.length > 1]).toEqual([file, true]);

        const awaited = JSON.stringify(waiting.map(step => step.input));
        for (const step of notWaiting) {
          expect([
            file,
            step.id,
            awaited.includes(`steps['${step.id}'].output.taskId`),
          ]).toEqual([file, step.id, true]);
        }
      }
    });
  });

  describe('self-service templates', () => {
    // What the scaffolder brings along; everything else has to be ours.
    const BUILT_IN = ['fetch:template', 'debug:log'];
    const skeleton = readFileSync(
      resolve(SELF_SERVICE_DIR, 'skeleton/catalog-info.yaml'),
      'utf8',
    );

    it('request, resize and retire a virtual machine and a container, apart from the other templates', () => {
      expect(selfService.map(([file]) => file).sort()).toEqual([
        'request-container.yaml',
        'request-vm.yaml',
        'resize-container.yaml',
        'resize-vm.yaml',
        'retire-container.yaml',
        'retire-vm.yaml',
      ]);
      for (const [file, template] of selfService) {
        expect([file, template.spec.owner, template.spec.type]).toEqual([
          file,
          'user:guest',
          'proxmox-self-service',
        ]);
      }
      for (const [file, template] of requests) {
        // They ask who and what it is for, and how big.
        const required = template.spec.parameters.flatMap(
          section => section.required ?? [],
        );
        expect([file, required]).toEqual([
          file,
          expect.arrayContaining(['name', 'owner', 'size']),
        ]);
      }
    });

    it('pick what exists from Proxmox, each field following the ones before it', () => {
      const fields = (file: string) => {
        const properties: Record<
          string,
          { type?: string; 'ui:field'?: string; 'ui:options'?: object }
        > = Object.assign(
          {},
          ...selfService
            .find(([name]) => name === file)![1]
            .spec.parameters.map(section => section.properties),
        );
        return Object.fromEntries(
          Object.entries(properties)
            .filter(([, property]) =>
              property['ui:field']?.startsWith('Proxmox'),
            )
            .map(([name, property]) => [
              name,
              [property['ui:field'], property.type, property['ui:options']],
            ]),
        );
      };
      const connection = { connectionField: 'connection' };
      const onNode = { ...connection, nodeField: 'node' };

      expect(fields('request-vm.yaml')).toEqual({
        connection: ['ProxmoxConnectionPicker', 'string', undefined],
        node: ['ProxmoxNodePicker', 'string', connection],
        // Only a virtual machine can be cloned into one.
        template: [
          'ProxmoxTemplatePicker',
          'number',
          { ...onNode, guestType: 'vm' },
        ],
        pool: ['ProxmoxPoolPicker', 'string', connection],
      });
      expect(fields('request-container.yaml')).toEqual({
        connection: ['ProxmoxConnectionPicker', 'string', undefined],
        node: ['ProxmoxNodePicker', 'string', connection],
        ostemplate: ['ProxmoxOsTemplatePicker', 'string', onNode],
        // Where the volume of a container can live.
        storage: [
          'ProxmoxStoragePicker',
          'string',
          { ...onNode, content: ['rootdir'] },
        ],
        pool: ['ProxmoxPoolPicker', 'string', connection],
      });

      // The per-action templates document the inputs of the actions, as
      // text and numbers.
      expect(
        [...templates, ...showcases].filter(([, template]) =>
          JSON.stringify(template.spec.parameters).includes(
            'ui:field":"Proxmox',
          ),
        ),
      ).toEqual([]);
    });

    it('use registered actions with inputs they accept, and all they require', async () => {
      const { registry } = setupActions();
      const { actions } = await registry.list();
      const schemas = Object.fromEntries(
        actions.map(action => [
          `proxmox:${action.name}`,
          action.schema.input as {
            properties?: object;
            required?: string[];
          },
        ]),
      );

      const used: string[] = [];
      for (const [file, template] of selfService) {
        for (const step of template.spec.steps) {
          if (BUILT_IN.includes(step.action)) {
            continue;
          }
          const schema = schemas[step.action];
          expect([file, step.action, Boolean(schema)]).toEqual([
            file,
            step.action,
            true,
          ]);
          used.push(step.action);
          const given = Object.keys(step.input);
          for (const key of given) {
            expect([
              file,
              step.id,
              Object.keys(schema.properties ?? {}),
            ]).toEqual([file, step.id, expect.arrayContaining([key])]);
          }
          expect([file, step.id, given]).toEqual([
            file,
            step.id,
            expect.arrayContaining(schema.required ?? []),
          ]);
        }
      }
      expect([...new Set(used)].sort()).toEqual([
        'proxmox:clone-vm',
        'proxmox:create-container',
        'proxmox:delete-container',
        'proxmox:delete-vm',
        'proxmox:set-vm-power-state',
        'proxmox:update-container-config',
        'proxmox:update-vm-config',
        'proxmox:wait-for-guest-addresses',
      ]);
    });

    it('use every parameter they collect, and size the guest by the chosen size', () => {
      for (const [file, template] of selfService) {
        const parameters = template.spec.parameters.flatMap(section =>
          Object.keys(section.properties ?? {}),
        );
        const used = JSON.stringify(template.spec.steps);
        for (const parameter of parameters) {
          expect([
            file,
            parameter,
            used.includes(`parameters.${parameter}`),
          ]).toEqual([file, parameter, true]);
        }

        const sized = template.spec.steps.find(step => 'cores' in step.input);
        // Retiring a guest is the one thing that has no size.
        expect([file, Boolean(sized)]).toEqual([
          file,
          !file.startsWith('retire-'),
        ]);
        for (const key of sized ? ['cores', 'memory'] : []) {
          // One expression and nothing else, so that the number stays one.
          expect([file, key, sized!.input[key]]).toEqual([
            file,
            key,
            expect.stringMatching(
              /^\$\{\{ \d+ if parameters\.size == .* \}\}$/,
            ),
          ]);
        }
      }

      // Starting is the user's choice, not a consequence of asking.
      const [, vm] = selfService.find(([file]) => file === 'request-vm.yaml')!;
      const start = vm.spec.steps.find(
        step => step.action === 'proxmox:set-vm-power-state',
      )!;
      expect(start.if).toBe('${{ parameters.start }}');
      expect(start.input.state).toBe('start');

      // Access goes in with the size, in one change of the configuration.
      const sized = vm.spec.steps.find(step => 'cores' in step.input)!;
      expect(sized.input).toMatchObject({
        ciuser: '${{ parameters.ciuser }}',
        sshKeys: '${{ parameters.sshKeys }}',
        ipconfig0: '${{ parameters.ipconfig0 }}',
      });
      // No password, and nothing about access is required.
      const asked = vm.spec.parameters.flatMap(section =>
        Object.keys(section.properties ?? {}),
      );
      expect(asked.filter(name => /pass/i.test(name))).toEqual([]);
      expect(
        vm.spec.parameters.flatMap(section => section.required ?? []),
      ).not.toEqual(expect.arrayContaining(['ciuser', 'sshKeys', 'ipconfig0']));

      // The address is waited for only when the machine was started and the
      // requester asked for it; the result copes with the step being skipped.
      const address = vm.spec.steps.find(
        step => step.action === 'proxmox:wait-for-guest-addresses',
      )!;
      expect(address.if).toBe(
        '${{ parameters.start and parameters.waitForAddress }}',
      );
      expect(vm.spec.steps.indexOf(address)).toBeGreaterThan(
        vm.spec.steps.indexOf(start),
      );
      expect(JSON.stringify(vm.spec.output)).toMatch(
        /steps\['address'\]\.output\.ipAddress or '/,
      );
    });

    it('annotate the component with the guest that was created, and link to it', () => {
      expect(skeleton).toContain('kind: Component');
      expect(skeleton).toContain(
        `${PROXMOX_INSTANCE_ANNOTATION}: \${{ values.instance }}`,
      );
      // An id is a number; an annotation has to be a string.
      expect(skeleton).toContain(
        `${PROXMOX_VMID_ANNOTATION}: '\${{ values.vmid }}'`,
      );
      for (const value of ['name', 'owner', 'description']) {
        expect(skeleton).toContain(`values.${value}`);
      }

      for (const [file, template] of requests) {
        const [creating] = template.spec.steps;
        expect([file, creating.action]).toEqual([
          file,
          expect.stringMatching(/^proxmox:(clone-vm|create-container)$/),
        ]);
        const created = `steps['${creating.id}'].output`;

        const render = template.spec.steps.find(
          step => step.action === 'fetch:template',
        )!;
        expect([file, render.input]).toEqual([
          file,
          {
            url: './skeleton',
            values: {
              name: '${{ parameters.name }}',
              description: '${{ parameters.description }}',
              owner: '${{ parameters.owner }}',
              instance: `\${{ ${created}.instance }}`,
              vmid: `\${{ ${created}.vmid }}`,
            },
          },
        ]);

        expect([file, template.spec.output?.links?.[0].url]).toEqual([
          file,
          `/proxmox/instances/\${{ ${created}.instance }}/guests/\${{ ${created}.vmid }}`,
        ]);
        const shown = JSON.stringify(template.spec.output?.text);
        expect(shown).toContain(
          `${PROXMOX_INSTANCE_ANNOTATION}: \${{ ${created}.instance }}`,
        );
        expect(shown).toContain(
          `${PROXMOX_VMID_ANNOTATION}: '\${{ ${created}.vmid }}'`,
        );
        expect(shown).toContain('connectionTitle');
      }
    });

    it('resize a guest to the sizes of the requests, and retire only the guest that was named and confirmed', () => {
      expect(dayTwo).toHaveLength(4);
      const of = (file: string) =>
        selfService.find(([name]) => name === file)![1];
      const sizes = (file: string) => {
        const { input } = of(file).spec.steps.find(
          step => 'cores' in step.input,
        )!;
        return [input.cores, input.memory];
      };

      for (const kind of ['vm', 'container']) {
        // The numbers a request of that size would have used.
        expect([kind, sizes(`resize-${kind}.yaml`)]).toEqual([
          kind,
          sizes(`request-${kind}.yaml`),
        ]);
        const resize = of(`resize-${kind}.yaml`);
        expect(resize.spec.steps.map(step => step.action)).toEqual([
          kind === 'vm'
            ? 'proxmox:update-vm-config'
            : 'proxmox:update-container-config',
        ]);
        expect(resize.spec.output?.links?.[0].url).toBe(
          "/proxmox/instances/${{ steps['resize'].output.instance }}/guests/${{ steps['resize'].output.vmid }}",
        );
        expect(JSON.stringify(resize.spec.output?.text)).toContain(
          'connectionTitle',
        );

        const retire = of(`retire-${kind}.yaml`);
        expect(retire.metadata.description).toMatch(/cannot be undone/);
        expect(retire.spec.steps).toHaveLength(1);
        const [step] = retire.spec.steps;
        expect([kind, step.action, step.if]).toEqual([
          kind,
          `proxmox:delete-${kind}`,
          '${{ parameters.confirm }}',
        ]);
        // The guest is picked, and the pick is its whole address: tied to
        // the name that came with it, and gone for good.
        expect(step.input).toEqual({
          connection: `\${{ parameters.${kind}.connection }}`,
          node: `\${{ parameters.${kind}.node }}`,
          vmid: `\${{ parameters.${kind}.vmid }}`,
          expectedName: `\${{ parameters.${kind}.name }}`,
          stopIfRunning: true,
          purge: true,
        });
        expect(
          retire.spec.parameters.flatMap(section => section.required ?? []),
        ).toEqual([kind, 'confirm']);
        // Only "yes" is an answer.
        const properties = Object.assign(
          {},
          ...retire.spec.parameters.map(section => section.properties),
        );
        const picker =
          kind === 'vm' ? 'ProxmoxVmPicker' : 'ProxmoxContainerPicker';
        for (const template of [resize, retire]) {
          const asked = Object.assign(
            {},
            ...template.spec.parameters.map(section => section.properties),
          );
          expect(asked[kind]).toMatchObject({
            type: 'object',
            'ui:field': picker,
          });
          expect(Object.keys(asked)).not.toEqual(
            expect.arrayContaining(['connection', 'node', 'vmid', 'name']),
          );
        }
        expect(resize.spec.steps[0].input).toMatchObject({
          connection: `\${{ parameters.${kind}.connection }}`,
          node: `\${{ parameters.${kind}.node }}`,
          vmid: `\${{ parameters.${kind}.vmid }}`,
        });
        expect(properties.confirm).toMatchObject({
          type: 'boolean',
          enum: [true],
        });
      }
    });
  });
});
