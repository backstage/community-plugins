/*
 * Copyright 2021 The Backstage Authors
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
  TechInsightCheckRegistry,
  TechInsightsStore,
} from '@backstage-community/plugin-tech-insights-node';
import {
  JSON_RULE_ENGINE_CHECK_TYPE,
  JsonRulesEngineFactCheckerFactory,
} from '../index';
import { TechInsightJsonRuleCheck } from '../types';
import { Operator } from 'json-rules-engine';
import { mockServices } from '@backstage/backend-test-utils';
import {
  CheckFilter,
  FactSchema,
} from '@backstage-community/plugin-tech-insights-common';
import { catalogServiceMock } from '@backstage/plugin-catalog-node/testUtils';

const testChecks: Record<string, TechInsightJsonRuleCheck[]> = {
  broken: [
    {
      id: 'brokenTestCheck',
      name: 'brokenTestCheck',
      type: JSON_RULE_ENGINE_CHECK_TYPE,
      description: 'Broken Check For Testing',
      factIds: ['test-factretriever'],
      rule: {
        conditions: {
          all: [
            {
              fact: 'testnumberfact',
              operator: 'largerThan',
              value: 1,
            },
          ],
        },
      },
    },
  ],
  broken2: [
    {
      id: 'brokenTestCheck2',
      name: 'brokenTestCheck2',
      type: JSON_RULE_ENGINE_CHECK_TYPE,
      description: 'Second Broken Check For Testing',
      factIds: ['test-factretriever'],
      rule: {
        conditions: {
          any: [
            {
              fact: 'somefact',
              operator: 'lessThan',
              value: 1,
            },
          ],
        },
      },
    },
  ],
  brokennotfound: [
    {
      id: 'brokenTestCheckNotFound',
      name: 'brokenTestCheckNotFound',
      type: JSON_RULE_ENGINE_CHECK_TYPE,
      description: 'Third Broken Check For Testing',
      factIds: ['non-existing-factretriever'],
      rule: {
        conditions: {
          any: [
            {
              fact: 'somefact',
              operator: 'lessThan',
              value: 1,
            },
          ],
        },
      },
    },
  ],
  simple: [
    {
      id: 'simpleTestCheck',
      name: 'simpleTestCheck',
      type: JSON_RULE_ENGINE_CHECK_TYPE,
      description: 'Simple Check For Testing',
      factIds: ['test-factretriever'],
      rule: {
        conditions: {
          all: [
            {
              fact: 'testnumberfact',
              operator: 'lessThan',
              value: 5,
            },
          ],
        },
      },
    },
  ],

  simple2: [
    {
      id: 'simpleTestCheck2',
      name: 'simpleTestCheck2',
      type: JSON_RULE_ENGINE_CHECK_TYPE,
      description: 'Second Simple Check For Testing',
      factIds: ['test-factretriever'],
      rule: {
        conditions: {
          all: [
            {
              fact: 'testnumberfact',
              operator: 'greaterThan',
              value: 2,
            },
          ],
        },
      },
    },
  ],

  missingFactData: [
    {
      id: 'missingFactDataCheck',
      name: 'missingFactDataCheck',
      type: JSON_RULE_ENGINE_CHECK_TYPE,
      description: 'Missing fact data, FactRetriever is defined OK.',
      factIds: ['test-factretriever'],
      rule: {
        conditions: {
          all: [
            {
              fact: 'dataNotDefinedDataFact',
              operator: 'greaterThan',
              value: 2,
            },
          ],
        },
      },
    },
  ],

  twoRetrieversSame: [
    {
      id: 'twoRetrieversSameCheck',
      name: 'twoRetrieversSameCheck',
      type: JSON_RULE_ENGINE_CHECK_TYPE,
      description: 'Two Retriever Check For Testing',
      factIds: ['test-factretriever', 'test-factretriever-same-fact'],
      rule: {
        conditions: {
          all: [
            {
              fact: 'testnumberfact',
              operator: 'greaterThan',
              value: 2,
            },
          ],
        },
      },
    },
  ],

  twoRetrieversDifferent: [
    {
      id: 'twoRetrieversDifferentCheck',
      name: 'twoRetrieversDifferentCheck',
      type: JSON_RULE_ENGINE_CHECK_TYPE,
      description: 'Two Retriever Check For Testing',
      factIds: ['test-factretriever-different-fact', 'test-factretriever'],
      rule: {
        conditions: {
          all: [
            {
              fact: 'testnumberfact',
              operator: 'greaterThan',
              value: 2,
            },
          ],
        },
      },
    },
  ],

  twoRetrieversDifferentOrder: [
    {
      id: 'twoRetrieversDifferentOrderCheck',
      name: 'twoRetrieversDifferentOrderCheck',
      type: JSON_RULE_ENGINE_CHECK_TYPE,
      description: 'Two Retriever Check For Testing',
      factIds: ['test-factretriever', 'test-factretriever-different-fact'],
      rule: {
        conditions: {
          all: [
            {
              fact: 'testnumberfact',
              operator: 'greaterThan',
              value: 2,
            },
          ],
        },
      },
    },
  ],

  twoRetrieversOnlyOneData: [
    {
      id: 'twoRetrieversOnlyOneDataCheck',
      name: 'twoRetrieversOnlyOneDataCheck',
      type: JSON_RULE_ENGINE_CHECK_TYPE,
      description: 'Two Retriever Check For Testing',
      factIds: ['test-factretriever', 'test-factretriever-no-fact'],
      rule: {
        conditions: {
          all: [
            {
              fact: 'testnumberfact',
              operator: 'greaterThan',
              value: 2,
            },
          ],
        },
      },
    },
  ],

  customOperator: [
    {
      id: 'customOperatorTestCheck',
      name: 'customOperatorTestCheck',
      type: JSON_RULE_ENGINE_CHECK_TYPE,
      description: 'Check For Testing using Custom Operator',
      factIds: ['test-factretriever'],
      rule: {
        conditions: {
          all: [
            {
              fact: 'testnumberfact',
              operator: 'isDivisibleBy',
              value: 2,
            },
          ],
        },
      },
    },
  ],

  invalidCustomOperator: [
    {
      id: 'invalidCustomOperatorTestCheck',
      name: 'invalidCustomOperatorTestCheck',
      type: JSON_RULE_ENGINE_CHECK_TYPE,
      description:
        'Check For Testing using a Custom Operator that is not registered',
      factIds: ['test-factretriever'],
      rule: {
        conditions: {
          all: [
            {
              fact: 'testnumberfact',
              operator: 'isOdd',
              value: 2,
            },
          ],
        },
      },
    },
  ],

  metadata: [
    {
      id: 'metadataTestCheck',
      name: 'metadataTestCheck',
      type: JSON_RULE_ENGINE_CHECK_TYPE,
      description: 'Metadata Check For Testing',
      factIds: ['test-factretriever'],
      metadata: {
        rank: 1,
        filter: { lifescycle: ['production'] },
      },
      rule: {
        conditions: {
          all: [
            {
              fact: 'testnumberfact',
              operator: 'lessThan',
              value: 5,
            },
          ],
        },
      },
    },
  ],

  // Filter test cases
  filterMatchingSingleField: [
    {
      id: 'filterMatchingSingleFieldCheck',
      name: 'filterMatchingSingleFieldCheck',
      type: JSON_RULE_ENGINE_CHECK_TYPE,
      description: 'Check with filter matching single field',
      factIds: ['test-factretriever'],
      filter: { kind: 'Component' },
      rule: {
        conditions: {
          all: [
            {
              fact: 'testnumberfact',
              operator: 'lessThan',
              value: 5,
            },
          ],
        },
      },
    },
  ],

  filterNotMatching: [
    {
      id: 'filterNotMatchingCheck',
      name: 'filterNotMatchingCheck',
      type: JSON_RULE_ENGINE_CHECK_TYPE,
      description: 'Check with filter not matching',
      factIds: ['test-factretriever'],
      filter: { kind: 'API' },
      rule: {
        conditions: {
          all: [
            {
              fact: 'testnumberfact',
              operator: 'lessThan',
              value: 5,
            },
          ],
        },
      },
    },
  ],

  filterMultipleObjects: [
    {
      id: 'filterMultipleObjectsCheck',
      name: 'filterMultipleObjectsCheck',
      type: JSON_RULE_ENGINE_CHECK_TYPE,
      description: 'Check with multiple filter objects (OR logic)',
      factIds: ['test-factretriever'],
      filter: [{ kind: 'API' }, { kind: 'Component' }],
      rule: {
        conditions: {
          all: [
            {
              fact: 'testnumberfact',
              operator: 'lessThan',
              value: 5,
            },
          ],
        },
      },
    },
  ],

  filterArrayValues: [
    {
      id: 'filterArrayValuesCheck',
      name: 'filterArrayValuesCheck',
      type: JSON_RULE_ENGINE_CHECK_TYPE,
      description: 'Check with array values in filter',
      factIds: ['test-factretriever'],
      filter: { kind: ['Component', 'Service'] },
      rule: {
        conditions: {
          all: [
            {
              fact: 'testnumberfact',
              operator: 'lessThan',
              value: 5,
            },
          ],
        },
      },
    },
  ],

  filterNestedProperty: [
    {
      id: 'filterNestedPropertyCheck',
      name: 'filterNestedPropertyCheck',
      type: JSON_RULE_ENGINE_CHECK_TYPE,
      description: 'Check with nested property access',
      factIds: ['test-factretriever'],
      filter: { 'spec.lifecycle': 'production' },
      rule: {
        conditions: {
          all: [
            {
              fact: 'testnumberfact',
              operator: 'lessThan',
              value: 5,
            },
          ],
        },
      },
    },
  ],

  filterCaseInsensitive: [
    {
      id: 'filterCaseInsensitiveCheck',
      name: 'filterCaseInsensitiveCheck',
      type: JSON_RULE_ENGINE_CHECK_TYPE,
      description: 'Check with case-insensitive matching',
      factIds: ['test-factretriever'],
      filter: { kind: 'component' },
      rule: {
        conditions: {
          all: [
            {
              fact: 'testnumberfact',
              operator: 'lessThan',
              value: 5,
            },
          ],
        },
      },
    },
  ],

  filterMultipleFields: [
    {
      id: 'filterMultipleFieldsCheck',
      name: 'filterMultipleFieldsCheck',
      type: JSON_RULE_ENGINE_CHECK_TYPE,
      description: 'Check with multiple fields in filter (AND logic)',
      factIds: ['test-factretriever'],
      filter: { kind: 'Component', 'spec.type': 'service' },
      rule: {
        conditions: {
          all: [
            {
              fact: 'testnumberfact',
              operator: 'lessThan',
              value: 5,
            },
          ],
        },
      },
    },
  ],

  filterEntityArrayProperty: [
    {
      id: 'filterEntityArrayPropertyCheck',
      name: 'filterEntityArrayPropertyCheck',
      type: JSON_RULE_ENGINE_CHECK_TYPE,
      description: 'Check matching against entity array property',
      factIds: ['test-factretriever'],
      filter: { 'metadata.tags': 'backend' },
      rule: {
        conditions: {
          all: [
            {
              fact: 'testnumberfact',
              operator: 'lessThan',
              value: 5,
            },
          ],
        },
      },
    },
  ],
  filterArrayValueNotMatching: [
    {
      id: 'filterArrayValueNotMatchingCheck',
      name: 'filterArrayValueNotMatchingCheck',
      type: JSON_RULE_ENGINE_CHECK_TYPE,
      description: 'Check with array values that dont match',
      factIds: ['test-factretriever'],
      filter: { kind: ['API', 'System'] }, // Component won't match
      rule: {
        conditions: {
          all: [
            {
              fact: 'testnumberfact',
              operator: 'lessThan',
              value: 5,
            },
          ],
        },
      },
    },
  ],
  filterUndefinedProperty: [
    {
      id: 'filterUndefinedPropertyCheck',
      name: 'filterUndefinedPropertyCheck',
      type: JSON_RULE_ENGINE_CHECK_TYPE,
      description: 'Check with filter for undefined property',
      factIds: ['test-factretriever'],
      filter: { 'metadata.tags': 'backend' }, // incomplete-entity has no tags
      rule: {
        conditions: {
          all: [
            {
              fact: 'testnumberfact',
              operator: 'lessThan',
              value: 5,
            },
          ],
        },
      },
    },
  ],
  filterAnnotationValue: [
    {
      id: 'filterAnnotationValueCheck',
      name: 'filterAnnotationValueCheck',
      type: JSON_RULE_ENGINE_CHECK_TYPE,
      description: 'Check matching specific annotation value',
      factIds: ['test-factretriever'],
      filter: { 'metadata.annotations.deployment-env': 'production' },
      rule: {
        conditions: {
          all: [
            {
              fact: 'testnumberfact',
              operator: 'lessThan',
              value: 5,
            },
          ],
        },
      },
    },
  ],
  filterAnnotationValueNotMatching: [
    {
      id: 'filterAnnotationValueNotMatchingCheck',
      name: 'filterAnnotationValueNotMatchingCheck',
      type: JSON_RULE_ENGINE_CHECK_TYPE,
      description: 'Check with annotation value that does not match',
      factIds: ['test-factretriever'],
      filter: { 'metadata.annotations.deployment-env': 'staging' },
      rule: {
        conditions: {
          all: [
            {
              fact: 'testnumberfact',
              operator: 'lessThan',
              value: 5,
            },
          ],
        },
      },
    },
  ],
  factRetrieverIdBothPass: [
    {
      id: 'factRetrieverIdBothPassCheck',
      name: 'factRetrieverIdBothPassCheck',
      type: JSON_RULE_ENGINE_CHECK_TYPE,
      description: 'Both retrievers should satisfy their conditions',
      factIds: ['test-factretriever', 'test-factretriever-same-fact'],
      rule: {
        conditions: {
          all: [
            {
              fact: 'testnumberfact',
              params: { factRetrieverId: 'test-factretriever' },
              operator: 'equal',
              value: 3,
            },
            {
              fact: 'testnumberfact',
              params: { factRetrieverId: 'test-factretriever-same-fact' },
              operator: 'equal',
              value: 3,
            },
          ],
        },
      },
    },
  ],

  factRetrieverIdOneFails: [
    {
      id: 'factRetrieverIdOneFailsCheck',
      name: 'factRetrieverIdOneFailsCheck',
      type: JSON_RULE_ENGINE_CHECK_TYPE,
      description:
        "One retriever's value does not satisfy its qualified condition",
      factIds: ['test-factretriever', 'test-factretriever-different-fact'],
      rule: {
        conditions: {
          all: [
            {
              fact: 'testnumberfact',
              params: { factRetrieverId: 'test-factretriever' },
              operator: 'equal',
              value: 3,
            },
            {
              fact: 'testnumberfact',
              params: {
                factRetrieverId: 'test-factretriever-different-fact',
              },
              operator: 'equal',
              value: 3,
            },
          ],
        },
      },
    },
  ],

  factRetrieverIdDistinctValues: [
    {
      id: 'factRetrieverIdDistinctValuesCheck',
      name: 'factRetrieverIdDistinctValuesCheck',
      type: JSON_RULE_ENGINE_CHECK_TYPE,
      description:
        'Same fact name resolved against two retrievers yields distinct values',
      factIds: ['test-factretriever', 'test-factretriever-different-fact'],
      rule: {
        conditions: {
          all: [
            {
              fact: 'testnumberfact',
              params: { factRetrieverId: 'test-factretriever' },
              operator: 'equal',
              value: 3,
            },
            {
              fact: 'testnumberfact',
              params: {
                factRetrieverId: 'test-factretriever-different-fact',
              },
              operator: 'equal',
              value: 1,
            },
          ],
        },
      },
    },
  ],

  factRetrieverIdUnlistedRetriever: [
    {
      id: 'factRetrieverIdUnlistedRetrieverCheck',
      name: 'factRetrieverIdUnlistedRetrieverCheck',
      type: JSON_RULE_ENGINE_CHECK_TYPE,
      description: 'References a retriever not listed in factIds',
      factIds: ['test-factretriever'],
      rule: {
        conditions: {
          all: [
            {
              fact: 'testnumberfact',
              params: { factRetrieverId: 'test-factretriever-same-fact' },
              operator: 'equal',
              value: 3,
            },
          ],
        },
      },
    },
  ],

  factRetrieverIdRetrieverMissingFact: [
    {
      id: 'factRetrieverIdRetrieverMissingFactCheck',
      name: 'factRetrieverIdRetrieverMissingFactCheck',
      type: JSON_RULE_ENGINE_CHECK_TYPE,
      description: 'Named retriever did not produce the referenced fact',
      factIds: ['test-factretriever', 'test-factretriever-no-fact'],
      rule: {
        conditions: {
          all: [
            {
              fact: 'testnumberfact',
              params: { factRetrieverId: 'test-factretriever-no-fact' },
              operator: 'equal',
              value: 3,
            },
          ],
        },
      },
    },
  ],

  factRetrieverIdMixedConditions: [
    {
      id: 'factRetrieverIdMixedConditionsCheck',
      name: 'factRetrieverIdMixedConditionsCheck',
      type: JSON_RULE_ENGINE_CHECK_TYPE,
      description: 'Mix qualified and unqualified conditions in the same rule',
      // Order matters here: the legacy flat-merge reduces in factIds order,
      // so test-factretriever (value 3) is last and wins for the unqualified
      // condition. The qualified condition explicitly reads the other
      // retriever's value (1).
      factIds: ['test-factretriever-different-fact', 'test-factretriever'],
      rule: {
        conditions: {
          all: [
            {
              fact: 'testnumberfact',
              operator: 'equal',
              value: 3,
            },
            {
              fact: 'testnumberfact',
              params: {
                factRetrieverId: 'test-factretriever-different-fact',
              },
              operator: 'equal',
              value: 1,
            },
          ],
        },
      },
    },
  ],

  filterAnnotationMissing: [
    {
      id: 'filterAnnotationMissingCheck',
      name: 'filterAnnotationMissingCheck',
      type: JSON_RULE_ENGINE_CHECK_TYPE,
      description: 'Check for annotation on entity with no annotations',
      factIds: ['test-factretriever'],
      filter: { 'metadata.annotations.some-key': 'some-value' },
      rule: {
        conditions: {
          all: [
            {
              fact: 'testnumberfact',
              operator: 'lessThan',
              value: 5,
            },
          ],
        },
      },
    },
  ],
};

const latestSchemasMock = jest.fn().mockImplementation((...args) => {
  if (args[0].includes('non-existing-factretriever')) {
    return [] as FactSchema[];
  }
  return [
    {
      testnumberfact: {
        type: 'integer',
        description: '',
      },
    },
    {
      testnumberfact3: {
        type: 'integer',
        description: '',
      },
    },
    {
      testnumberfact: {
        type: 'integer',
        description: '',
      },
    },
    {
      testnumberfact: {
        type: 'integer',
        description: '',
      },
    },
    {
      testnumberfact: {
        type: 'integer',
        description: '',
      },
    },
    {
      dataNotDefinedDataFact: {
        type: 'integer',
        description: '',
      },
    },
  ] as FactSchema[];
});
const factsBetweenTimestampsByIdsMock = jest.fn();
const latestFactsByIdsMock = jest
  .fn()
  .mockImplementation((factIds: string[]) => {
    const facts = [
      {
        id: 'test-factretriever-different-fact',
        facts: {
          testnumberfact: 1,
        },
      },
      {
        id: 'test-factretriever-same-fact',
        facts: {
          testnumberfact: 3,
        },
      },
      {
        id: 'test-factretriever',
        facts: {
          testnumberfact: 3,
        },
      },
      {
        id: 'test-factretriever-no-fact',
        facts: {},
      },
    ];

    const factResults = Object.fromEntries(
      factIds
        .map(factId => facts.filter(fact => fact.id === factId))
        .flat()
        .map(fact => [fact.id, fact]),
    );

    return factResults;
  });
const mockCheckRegistry = {
  getAll(checks: string[]) {
    return checks.flatMap(check => testChecks[check]);
  },
} as unknown as TechInsightCheckRegistry<TechInsightJsonRuleCheck>;

const mockRepository: TechInsightsStore = {
  getLatestFactsByIds: latestFactsByIdsMock,
  getFactsBetweenTimestampsByIds: factsBetweenTimestampsByIdsMock,
  getLatestSchemas: latestSchemasMock,
} as unknown as TechInsightsStore;

// Mock catalog entities for filter testing
const mockCatalogEntities: Record<string, any> = {
  'component:default/test-service': {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Component',
    metadata: {
      name: 'test-service',
      namespace: 'default',
      tags: ['backend', 'typescript'],
    },
    spec: {
      type: 'service',
      lifecycle: 'production',
      owner: 'team-a',
    },
  },
  'api:default/test-api': {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'API',
    metadata: {
      name: 'test-api',
      namespace: 'default',
      tags: ['rest', 'public'],
    },
    spec: {
      type: 'openapi',
      lifecycle: 'experimental',
      owner: 'team-b',
    },
  },
  'component:default/test-library': {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Component',
    metadata: {
      name: 'test-library',
      namespace: 'default',
      tags: ['frontend', 'react'],
    },
    spec: {
      type: 'library',
      lifecycle: 'production',
      owner: 'team-a',
    },
  },
  // Add entity with missing properties for edge case testing
  'component:default/incomplete-entity': {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Component',
    metadata: {
      name: 'incomplete-entity',
      namespace: 'default',
      // No tags
    },
    spec: {
      // No type, lifecycle
      owner: 'team-c',
    },
  },
  // Add entity with annotations for annotation filter testing
  'component:default/annotated-service': {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Component',
    metadata: {
      name: 'annotated-service',
      namespace: 'default',
      annotations: {
        'backstage.io/techdocs-ref': 'dir:.',
        'github.com/project-slug': 'my-org/my-repo',
        'deployment-env': 'production',
      },
    },
    spec: {
      type: 'service',
      lifecycle: 'production',
      owner: 'team-a',
    },
  },
};

const mockCatalogService = catalogServiceMock.mock({
  getEntityByRef: jest.fn((entityRef: string) => {
    return Promise.resolve(mockCatalogEntities[entityRef] || undefined);
  }),
});

describe('JsonRulesEngineFactChecker', () => {
  const factChecker = new JsonRulesEngineFactCheckerFactory({
    checkRegistry: mockCheckRegistry,
    checks: [],
    operators: [
      new Operator<number, number>('isDivisibleBy', (a, b) => a % b === 0),
    ],
    logger: mockServices.logger.mock(),
    catalog: mockCatalogService,
    auth: mockServices.auth.mock(),
  }).construct(mockRepository);

  describe('when running checks', () => {
    it('should throw on incorrectly configured checks conditions', async () => {
      const cur = async () => await factChecker.runChecks('a/a/a', ['broken']);
      await expect(cur()).rejects.toThrow(
        'Failed to run rules engine, Unknown operator: largerThan',
      );
    });

    it('should handle cases where wrong facts are referenced', async () => {
      const cur = async () => await factChecker.runChecks('a/a/a', ['broken2']);
      await expect(cur()).rejects.toThrow(
        'Not all facts are defined: somefact',
      );
    });

    it('should skip checks where fact data is missing', async () => {
      const skipped = async () =>
        await factChecker.runChecks('a/a/a', ['missingFactData']);
      await expect(skipped()).resolves.toEqual([]);

      const partial = async () =>
        await factChecker.runChecks('a/a/a', ['missingFactData', 'simple']);
      await expect(partial()).resolves.toEqual([
        expect.objectContaining({
          check: expect.objectContaining({ id: 'simpleTestCheck' }),
        }),
      ]);
    });

    it('should respond with result, facts, fact schemas and checks', async () => {
      const results = await factChecker.runChecks('a/a/a', ['simple']);
      expect(results).toHaveLength(1);
      expect(results[0]).toMatchObject({
        facts: {
          testnumberfact: {
            value: 3,
            type: 'integer',
            description: '',
          },
        },
        result: true,
        check: {
          id: 'simpleTestCheck',
          type: JSON_RULE_ENGINE_CHECK_TYPE,
          name: 'simpleTestCheck',
          description: 'Simple Check For Testing',
          factIds: ['test-factretriever'],
          rule: {
            conditions: {
              all: [
                {
                  fact: 'testnumberfact',
                  factResult: 3,
                  operator: 'lessThan',
                  result: true,
                  value: 5,
                },
              ],
              priority: 1,
            },
          },
        },
      });
    });

    it('should respond with result, facts, fact schemas and checks for multiple retrievers', async () => {
      const results = await factChecker.runChecks('a/a/a', [
        'twoRetrieversSame',
      ]);
      expect(results).toHaveLength(1);
      expect(results[0]).toMatchObject({
        facts: {
          testnumberfact: {
            value: 3,
            type: 'integer',
            description: '',
          },
        },
        result: true,
        check: {
          id: 'twoRetrieversSameCheck',
          type: JSON_RULE_ENGINE_CHECK_TYPE,
          name: 'twoRetrieversSameCheck',
          description: 'Two Retriever Check For Testing',
          factIds: ['test-factretriever', 'test-factretriever-same-fact'],
          rule: {
            conditions: {
              all: [
                {
                  fact: 'testnumberfact',
                  factResult: 3,
                  operator: 'greaterThan',
                  result: true,
                  value: 2,
                },
              ],
              priority: 1,
            },
          },
        },
      });
    });

    it('should respond with result, facts, fact schemas and checks for multiple retrievers with the last fact winning', async () => {
      const results = await factChecker.runChecks('a/a/a', [
        'twoRetrieversDifferent',
        'twoRetrieversDifferentOrder',
      ]);

      expect(results).toHaveLength(2);
      expect(results[0]).toMatchObject({
        facts: {
          testnumberfact: {
            value: 3,
            type: 'integer',
            description: '',
          },
        },
        result: true,
        check: {
          id: 'twoRetrieversDifferentCheck',
          type: JSON_RULE_ENGINE_CHECK_TYPE,
          name: 'twoRetrieversDifferentCheck',
          description: 'Two Retriever Check For Testing',
          factIds: ['test-factretriever-different-fact', 'test-factretriever'],
          rule: {
            conditions: {
              all: [
                {
                  fact: 'testnumberfact',
                  factResult: 3,
                  operator: 'greaterThan',
                  result: true,
                  value: 2,
                },
              ],
              priority: 1,
            },
          },
        },
      });
      expect(results[1]).toMatchObject({
        facts: {
          testnumberfact: {
            value: 3,
            type: 'integer',
            description: '',
          },
        },
        result: true,
        check: {
          id: 'twoRetrieversDifferentOrderCheck',
          type: JSON_RULE_ENGINE_CHECK_TYPE,
          name: 'twoRetrieversDifferentOrderCheck',
          description: 'Two Retriever Check For Testing',
          factIds: ['test-factretriever', 'test-factretriever-different-fact'],
          rule: {
            conditions: {
              all: [
                {
                  fact: 'testnumberfact',
                  factResult: 3,
                  operator: 'greaterThan',
                  result: true,
                  value: 2,
                },
              ],
              priority: 1,
            },
          },
        },
      });
    });

    it('the ordering of the factIds do not effect the result, its just which fact is last.', async () => {
      const resultsDIfferentFirst = await factChecker.runChecks('a/a/a', [
        'twoRetrieversDifferent',
      ]);
      const resultsDIfferentSecond = await factChecker.runChecks('a/a/a', [
        'twoRetrieversDifferentOrder',
      ]);

      expect(resultsDIfferentFirst[0].result).not.toEqual(
        resultsDIfferentSecond[0].result,
      );
    });

    it('should respond with result, facts, fact schemas and checks for multiple retrievers one without data', async () => {
      const results = await factChecker.runChecks('a/a/a', [
        'twoRetrieversOnlyOneData',
      ]);
      expect(results).toHaveLength(1);
      expect(results[0]).toMatchObject({
        facts: {
          testnumberfact: {
            value: 3,
            type: 'integer',
            description: '',
          },
        },
        result: true,
        check: {
          id: 'twoRetrieversOnlyOneDataCheck',
          type: JSON_RULE_ENGINE_CHECK_TYPE,
          name: 'twoRetrieversOnlyOneDataCheck',
          description: 'Two Retriever Check For Testing',
          factIds: ['test-factretriever', 'test-factretriever-no-fact'],
          rule: {
            conditions: {
              all: [
                {
                  fact: 'testnumberfact',
                  factResult: 3,
                  operator: 'greaterThan',
                  result: true,
                  value: 2,
                },
              ],
              priority: 1,
            },
          },
        },
      });
    });

    it('should use custom operators when defined', async () => {
      const results = await factChecker.runChecks('a/a/a', ['customOperator']);
      expect(results).toHaveLength(1);
      expect(results[0]).toMatchObject({
        facts: {
          testnumberfact: {
            value: 3,
            type: 'integer',
            description: '',
          },
        },
        result: false,
        check: {
          id: 'customOperatorTestCheck',
          type: JSON_RULE_ENGINE_CHECK_TYPE,
          name: 'customOperatorTestCheck',
          description: 'Check For Testing using Custom Operator',
          factIds: ['test-factretriever'],
          rule: {
            conditions: {
              all: [
                {
                  fact: 'testnumberfact',
                  factResult: 3,
                  operator: 'isDivisibleBy',
                  result: false,
                  value: 2,
                },
              ],
              priority: 1,
            },
          },
        },
      });
    });

    it('should gracefully handle multiple check at once', async () => {
      const results = await factChecker.runChecks('a/a/a', [
        'simple',
        'simple2',
      ]);
      expect(results).toMatchObject([
        {
          facts: {
            testnumberfact: {
              value: 3,
              type: 'integer',
              description: '',
            },
          },
          result: true,
          check: {
            id: 'simpleTestCheck',
            type: JSON_RULE_ENGINE_CHECK_TYPE,
            name: 'simpleTestCheck',
            description: 'Simple Check For Testing',
            factIds: ['test-factretriever'],
            rule: {
              conditions: {
                priority: 1,
                all: [
                  {
                    operator: 'lessThan',
                    value: 5,
                    fact: 'testnumberfact',
                    factResult: 3,
                    result: true,
                  },
                ],
              },
            },
          },
        },
        {
          facts: {
            testnumberfact: {
              value: 3,
              type: 'integer',
              description: '',
            },
          },
          result: true,
          check: {
            id: 'simpleTestCheck2',
            type: JSON_RULE_ENGINE_CHECK_TYPE,
            name: 'simpleTestCheck2',
            description: 'Second Simple Check For Testing',
            factIds: ['test-factretriever'],
            rule: {
              conditions: {
                priority: 1,
                all: [
                  {
                    operator: 'greaterThan',
                    value: 2,
                    fact: 'testnumberfact',
                    factResult: 3,
                    result: true,
                  },
                ],
              },
            },
          },
        },
      ]);
    });

    describe('params.factRetrieverId', () => {
      it('passes when each retriever-qualified condition is satisfied', async () => {
        const results = await factChecker.runChecks('a/a/a', [
          'factRetrieverIdBothPass',
        ]);
        expect(results).toHaveLength(1);
        expect(results[0].result).toBe(true);
      });

      it('fails when one retriever-qualified condition is not satisfied', async () => {
        const results = await factChecker.runChecks('a/a/a', [
          'factRetrieverIdOneFails',
        ]);
        expect(results).toHaveLength(1);
        expect(results[0].result).toBe(false);
      });

      it('resolves the same fact name to different values per retriever', async () => {
        const results = await factChecker.runChecks('a/a/a', [
          'factRetrieverIdDistinctValues',
        ]);
        expect(results).toHaveLength(1);
        expect(results[0].result).toBe(true);
      });

      it('skips and does not abort the run when factRetrieverId references a retriever not in factIds', async () => {
        const results = await factChecker.runChecks('a/a/a', [
          'factRetrieverIdUnlistedRetriever',
          'simple',
        ]);
        expect(results.map(r => r.check.id)).toEqual(['simpleTestCheck']);
      });

      it('skips checks when the named retriever did not produce the fact', async () => {
        const results = await factChecker.runChecks('a/a/a', [
          'factRetrieverIdRetrieverMissingFact',
        ]);
        expect(results).toEqual([]);
      });

      it('mixes qualified and unqualified conditions within one rule', async () => {
        const results = await factChecker.runChecks('a/a/a', [
          'factRetrieverIdMixedConditions',
        ]);
        expect(results).toHaveLength(1);
        expect(results[0].result).toBe(true);
      });
    });

    it('should respond with result, facts, fact schemas and checks with metadatas', async () => {
      const results = await factChecker.runChecks('a/a/a', ['metadata']);
      expect(results).toHaveLength(1);
      expect(results[0]).toMatchObject({
        facts: {
          testnumberfact: {
            value: 3,
            type: 'integer',
            description: '',
          },
        },
        result: true,
        check: {
          id: 'metadataTestCheck',
          type: JSON_RULE_ENGINE_CHECK_TYPE,
          name: 'metadataTestCheck',
          description: 'Metadata Check For Testing',
          factIds: ['test-factretriever'],
          metadata: {
            rank: 1,
            filter: { lifescycle: ['production'] },
          },
          rule: {
            conditions: {
              all: [
                {
                  fact: 'testnumberfact',
                  factResult: 3,
                  operator: 'lessThan',
                  result: true,
                  value: 5,
                },
              ],
              priority: 1,
            },
          },
        },
      });
    });
  });

  describe('when reading fact schemas', () => {
    const checkerWith = (getLatestSchemas: jest.Mock) =>
      new JsonRulesEngineFactCheckerFactory({
        checkRegistry: mockCheckRegistry,
        checks: [],
        logger: mockServices.logger.mock(),
      }).construct({
        ...mockRepository,
        getLatestSchemas,
      } as unknown as TechInsightsStore);

    it('reads them once across entities and check results', async () => {
      const getLatestSchemas = jest.fn(latestSchemasMock);
      const checker = checkerWith(getLatestSchemas);

      await checker.runChecks('component:default/a', ['simple', 'simple2']);
      await checker.runChecks('component:default/b', ['simple', 'simple2']);

      expect(getLatestSchemas).toHaveBeenCalledTimes(1);
    });

    it('reads them again after a failed lookup', async () => {
      const getLatestSchemas = jest
        .fn()
        .mockRejectedValueOnce(new Error('database unavailable'))
        .mockImplementation(latestSchemasMock);
      const checker = checkerWith(getLatestSchemas);

      await expect(
        checker.runChecks('component:default/a', ['simple']),
      ).rejects.toThrow('database unavailable');
      await expect(
        checker.runChecks('component:default/a', ['simple']),
      ).resolves.toHaveLength(1);
      expect(getLatestSchemas).toHaveBeenCalledTimes(2);
    });

    describe('when a lookup expires', () => {
      beforeEach(() => jest.useFakeTimers());
      afterEach(() => jest.useRealTimers());

      it('drops it from memory', async () => {
        const checker = checkerWith(jest.fn(latestSchemasMock));
        const cache = (
          checker as unknown as { schemaCache: Map<string, unknown> }
        ).schemaCache;

        await checker.runChecks('component:default/a', ['simple']);
        expect(cache.size).toBeGreaterThan(0);

        jest.advanceTimersByTime(60_000);
        expect(cache.size).toBe(0);
      });

      it('keeps a newer lookup for the same fact ids', async () => {
        const getLatestSchemas = jest
          .fn()
          .mockRejectedValueOnce(new Error('database unavailable'))
          .mockImplementation(latestSchemasMock);
        const checker = checkerWith(getLatestSchemas);

        await expect(
          checker.runChecks('component:default/a', ['simple']),
        ).rejects.toThrow('database unavailable');
        jest.advanceTimersByTime(30_000);
        await checker.runChecks('component:default/a', ['simple']);
        // The failed lookup's minute is up; the newer one has 30 s left.
        jest.advanceTimersByTime(30_000);
        await checker.runChecks('component:default/a', ['simple']);

        expect(getLatestSchemas).toHaveBeenCalledTimes(2);
      });
    });
  });

  describe('when validating checks', () => {
    [testChecks.simple[0], testChecks.customOperator[0]].forEach(check => {
      it(`should succeed on valid rule: ${check.name}`, async () => {
        const validationResponse = await factChecker.validate(check);
        expect(validationResponse.valid).toBeTruthy();
      });
    });

    [testChecks.broken[0], testChecks.invalidCustomOperator[0]].forEach(
      check => {
        it(`should fail on broken rules: ${check.name}`, async () => {
          const validationResponse = await factChecker.validate(
            testChecks.broken[0],
          );
          expect(validationResponse.valid).toBeFalsy();
        });
      },
    );

    it('should succeed when params.factRetrieverId references a listed retriever', async () => {
      const validationResponse = await factChecker.validate(
        testChecks.factRetrieverIdBothPass[0],
      );
      expect(validationResponse.valid).toBe(true);
    });

    it('should fail when params.factRetrieverId references a retriever not in factIds', async () => {
      const validationResponse = await factChecker.validate(
        testChecks.factRetrieverIdUnlistedRetriever[0],
      );
      expect(validationResponse).toMatchObject({
        valid: false,
        message:
          'Condition references factRetrieverId "test-factretriever-same-fact" which is not in this check\'s factIds list: [test-factretriever]',
      });
    });
  });

  describe('when filtering checks by entity criteria', () => {
    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('combines alternatives with an exclusion and preserves missing-field semantics', async () => {
      const check: TechInsightJsonRuleCheck = {
        ...testChecks.simple[0],
        filter: {
          $all: [
            { $any: [{ kind: 'component' }, { 'metadata.tags': 'internal' }] },
            { $not: { 'spec.type': { $in: ['Library', 'website'] } } },
          ],
        },
      };
      const checker = new JsonRulesEngineFactCheckerFactory({
        checks: [check],
        logger: mockServices.logger.mock(),
        catalog: mockCatalogService,
        auth: mockServices.auth.mock(),
      }).construct(mockRepository);

      expect(await checker.validate(check)).toMatchObject({ valid: true });
      await expect(
        checker.runChecks('component:default/test-service'),
      ).resolves.toHaveLength(1);
      await expect(
        checker.runChecks('component:default/test-library'),
      ).resolves.toHaveLength(0);
      await expect(
        checker.runChecks('component:default/incomplete-entity'),
      ).resolves.toHaveLength(1);
      await expect(
        checker.runChecks('api:default/test-api'),
      ).resolves.toHaveLength(0);
    });

    it('skips invalid filters for known and unknown entities', async () => {
      const invalid: TechInsightJsonRuleCheck = {
        ...testChecks.simple[0],
        filter: { $not: { $unknown: 'service' } } as unknown as CheckFilter,
      };
      const logger = mockServices.logger.mock();
      const checker = new JsonRulesEngineFactCheckerFactory({
        checks: [invalid, testChecks.simple2[0]],
        logger,
        catalog: mockCatalogService,
        auth: mockServices.auth.mock(),
      }).construct(mockRepository);

      expect(await checker.validate(invalid)).toMatchObject({
        valid: false,
        message: expect.stringContaining('$unknown'),
      });
      for (const ref of [
        'component:default/test-service',
        'component:default/missing',
      ]) {
        const results = await checker.runChecks(ref);
        expect(results.map(result => result.check.id)).toEqual([
          testChecks.simple2[0].id,
        ]);
      }
      const filterWarnings = logger.warn.mock.calls.filter(([message]) =>
        String(message).includes('Unknown filter operator $unknown'),
      );
      // once at startup and once for the explicit validate call above
      expect(filterWarnings).toHaveLength(2);
    });

    it('runs checks with boolean filter values', async () => {
      const check: TechInsightJsonRuleCheck = {
        ...testChecks.simple[0],
        filter: {
          $all: [{ kind: 'component' }, { $not: { 'spec.deprecated': true } }],
        },
      };
      const checker = new JsonRulesEngineFactCheckerFactory({
        checks: [check],
        logger: mockServices.logger.mock(),
        catalog: mockCatalogService,
        auth: mockServices.auth.mock(),
      }).construct(mockRepository);

      expect(await checker.validate(check)).toMatchObject({ valid: true });
      await expect(
        checker.runChecks('component:default/test-service'),
      ).resolves.toHaveLength(1);
    });

    describe('basic filtering', () => {
      it('should run check when filter matches entity kind', async () => {
        const results = await factChecker.runChecks(
          'component:default/test-service',
          ['filterMatchingSingleField'],
        );

        expect(mockCatalogService.getEntityByRef).toHaveBeenCalledWith(
          'component:default/test-service',
          expect.any(Object),
        );
        expect(results).toHaveLength(1);
        expect(results[0].check.id).toBe('filterMatchingSingleFieldCheck');
        expect(results[0].result).toBe(true);
      });

      it('should not run check when filter does not match entity kind', async () => {
        const results = await factChecker.runChecks(
          'component:default/test-service',
          ['filterNotMatching'],
        );

        expect(mockCatalogService.getEntityByRef).toHaveBeenCalledWith(
          'component:default/test-service',
          expect.any(Object),
        );
        expect(results).toHaveLength(0);
      });
    });

    describe('multiple filter objects (OR logic)', () => {
      it('should run check when any filter object matches', async () => {
        const results = await factChecker.runChecks(
          'component:default/test-service',
          ['filterMultipleObjects'],
        );

        expect(results).toHaveLength(1);
        expect(results[0].check.id).toBe('filterMultipleObjectsCheck');
      });
    });

    describe('array values in filters', () => {
      it('should run check when entity matches one value in filter array', async () => {
        const results = await factChecker.runChecks(
          'component:default/test-service',
          ['filterArrayValues'],
        );

        expect(results).toHaveLength(1);
        expect(results[0].check.id).toBe('filterArrayValuesCheck');
      });

      it('should not run check when entity does not match any value in filter array', async () => {
        const results = await factChecker.runChecks(
          'component:default/test-service',
          ['filterArrayValueNotMatching'],
        );

        expect(results).toHaveLength(0);
      });
    });

    describe('nested properties', () => {
      it('should support nested property access in filters', async () => {
        const results = await factChecker.runChecks(
          'component:default/test-service',
          ['filterNestedProperty'],
        );

        expect(results).toHaveLength(1);
        expect(results[0].check.id).toBe('filterNestedPropertyCheck');
      });

      it('should not run check when nested property does not match', async () => {
        const results = await factChecker.runChecks('api:default/test-api', [
          'filterNestedProperty',
        ]);

        expect(results).toHaveLength(0);
      });
    });

    describe('string matching', () => {
      it('should perform case-insensitive matching for string values', async () => {
        const results = await factChecker.runChecks(
          'component:default/test-service',
          ['filterCaseInsensitive'],
        );

        expect(results).toHaveLength(1);
        expect(results[0].check.id).toBe('filterCaseInsensitiveCheck');
      });
    });

    describe('multiple fields (AND logic)', () => {
      it('should match when all fields in filter match', async () => {
        const results = await factChecker.runChecks(
          'component:default/test-service',
          ['filterMultipleFields'],
        );

        expect(results).toHaveLength(1);
        expect(results[0].check.id).toBe('filterMultipleFieldsCheck');
      });

      it('should not match when one field in filter does not match', async () => {
        const results = await factChecker.runChecks(
          'component:default/test-library',
          ['filterMultipleFields'],
        );

        expect(results).toHaveLength(0);
      });
    });

    describe('entity array properties', () => {
      it('should match filter value against entity array property', async () => {
        const results = await factChecker.runChecks(
          'component:default/test-service',
          ['filterEntityArrayProperty'],
        );

        expect(results).toHaveLength(1);
        expect(results[0].check.id).toBe('filterEntityArrayPropertyCheck');
      });

      it('should not match when filter value not in entity array property', async () => {
        const results = await factChecker.runChecks(
          'component:default/test-library',
          ['filterEntityArrayProperty'],
        );

        expect(results).toHaveLength(0);
      });
    });

    describe('annotation filtering', () => {
      it('should run check when annotation value matches', async () => {
        const results = await factChecker.runChecks(
          'component:default/annotated-service',
          ['filterAnnotationValue'],
        );

        expect(results).toHaveLength(1);
        expect(results[0].check.id).toBe('filterAnnotationValueCheck');
      });

      it('should not run check when annotation value does not match', async () => {
        const results = await factChecker.runChecks(
          'component:default/annotated-service',
          ['filterAnnotationValueNotMatching'],
        );

        expect(results).toHaveLength(0);
      });

      it('should not run check when entity has no annotations', async () => {
        const results = await factChecker.runChecks(
          'component:default/test-service',
          ['filterAnnotationMissing'],
        );

        expect(results).toHaveLength(0);
      });
    });

    describe('edge cases and error handling', () => {
      it('should not run check when entity property is undefined', async () => {
        const results = await factChecker.runChecks(
          'component:default/incomplete-entity',
          ['filterUndefinedProperty'],
        );

        expect(results).toHaveLength(0);
      });

      it('should run all checks when entity cannot be fetched from catalog', async () => {
        mockCatalogService.getEntityByRef.mockResolvedValueOnce(undefined);

        const results = await factChecker.runChecks(
          'component:default/non-existent',
          ['filterMatchingSingleField', 'simple'],
        );

        expect(results).toHaveLength(2);
      });

      it('should handle catalog service error gracefully and run all checks', async () => {
        mockCatalogService.getEntityByRef.mockRejectedValueOnce(
          new Error('Catalog unavailable'),
        );

        const results = await factChecker.runChecks(
          'component:default/test-service',
          ['filterMatchingSingleField', 'simple'],
        );

        expect(results).toHaveLength(2);
      });
    });

    describe('mixed scenarios', () => {
      it('should run checks without filter regardless of entity', async () => {
        const results = await factChecker.runChecks(
          'component:default/test-service',
          ['simple', 'filterNotMatching'],
        );

        expect(results).toHaveLength(1);
        expect(results[0].check.id).toBe('simpleTestCheck');
      });

      it('should handle multiple checks with different filter results', async () => {
        const results = await factChecker.runChecks(
          'component:default/test-service',
          ['filterMatchingSingleField', 'filterNotMatching', 'simple'],
        );

        expect(results).toHaveLength(2);
        expect(results.map(r => r.check.id)).toEqual([
          'filterMatchingSingleFieldCheck',
          'simpleTestCheck',
        ]);
      });
    });

    describe('performance considerations', () => {
      it('should only fetch entity once even with multiple filtered checks', async () => {
        await factChecker.runChecks('component:default/test-service', [
          'filterMatchingSingleField',
          'filterArrayValues',
          'filterNestedProperty',
        ]);

        expect(mockCatalogService.getEntityByRef).toHaveBeenCalledTimes(1);
      });

      it('should not fetch entity when no checks have filters', async () => {
        await factChecker.runChecks('component:default/test-service', [
          'simple',
          'simple2',
        ]);

        expect(mockCatalogService.getEntityByRef).not.toHaveBeenCalled();
      });
    });
  });
});
