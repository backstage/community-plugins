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
import { Entity } from '@backstage/catalog-model';
import { ConfigReader } from '@backstage/config';
import { ScmIntegrations } from '@backstage/integration';
import {
  ANNOTATION_ADR_LOCATION,
  getAdrLocationUrl,
  isUrlInEntityRepository,
} from './index';

const scmIntegrations = ScmIntegrations.fromConfig(
  new ConfigReader({
    integrations: {
      azure: [{ host: 'dev.azure.com' }, { host: 'ado.example.com' }],
      gitea: [
        { host: 'gitea.example.com' },
        {
          host: 'gitea.subpath.example.com',
          baseUrl: 'https://gitea.subpath.example.com/git',
        },
      ],
      bitbucketServer: [
        {
          host: 'bitbucket.example.com',
          apiBaseUrl: 'https://bitbucket.example.com/rest/api/1.0',
        },
      ],
    },
  }),
);

const createEntity = (
  sourceLocation: string,
  adrLocation = 'docs/adrs',
): Entity => ({
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'Component',
  metadata: {
    name: 'test',
    annotations: {
      'backstage.io/source-location': `url:${sourceLocation}`,
      [ANNOTATION_ADR_LOCATION]: adrLocation,
    },
  },
});

const resolve = (
  sourceLocation: string,
  adrFilePath?: string,
  adrLocation?: string,
) =>
  getAdrLocationUrl(
    createEntity(sourceLocation, adrLocation),
    scmIntegrations,
    adrFilePath,
  );

describe('getAdrLocationUrl', () => {
  it('resolves ADR locations for Bitbucket Server source locations', () => {
    const repo = 'https://bitbucket.example.com/projects/PROJ/repos/repo';

    // Source locations that already point at repository content
    expect(resolve(`${repo}/browse/`)).toBe(`${repo}/browse/docs/adrs`);
    expect(resolve(`${repo}/browse/`, '0001-adr.md')).toBe(
      `${repo}/browse/docs/adrs/0001-adr.md`,
    );
    expect(resolve(`${repo}/browse/projects/a/repos/b/`)).toBe(
      `${repo}/browse/projects/a/repos/b/docs/adrs`,
    );
    expect(resolve(`${repo}/browse/?at=refs%2Fheads%2Fmain`)).toBe(
      `${repo}/browse/docs/adrs?at=refs%2Fheads%2Fmain`,
    );
    expect(
      resolve(`${repo}/browse/?at=refs%2Fheads%2Fmain`, '0001-adr.md'),
    ).toBe(`${repo}/browse/docs/adrs/0001-adr.md?at=refs%2Fheads%2Fmain`);

    // Source locations pointing at the repository without a /browse/ segment
    expect(resolve(`${repo}/`)).toBe(`${repo}/browse/docs/adrs`);
    expect(resolve(`${repo}/`, '0001-adr.md')).toBe(
      `${repo}/browse/docs/adrs/0001-adr.md`,
    );
    expect(resolve(repo)).toBe(`${repo}/browse/docs/adrs`);
    expect(resolve(`${repo}/catalog-info.yaml`)).toBe(
      `${repo}/browse/docs/adrs`,
    );
    expect(resolve(`${repo}/?at=refs%2Fheads%2Fmain`, '0001-adr.md')).toBe(
      `${repo}/browse/docs/adrs/0001-adr.md?at=refs%2Fheads%2Fmain`,
    );

    // Personal repositories and different annotation formats
    expect(
      resolve('https://bitbucket.example.com/users/jdoe/repos/repo/'),
    ).toBe(
      'https://bitbucket.example.com/users/jdoe/repos/repo/browse/docs/adrs',
    );
    expect(resolve(`${repo}/`, undefined, '/docs/adrs/')).toBe(
      `${repo}/browse/docs/adrs`,
    );
    expect(resolve(`${repo}/`, undefined, './docs/adrs')).toBe(
      `${repo}/browse/docs/adrs`,
    );

    // Clone URLs
    const bitbucket = 'https://bitbucket.example.com';
    expect(resolve(`${bitbucket}/scm/proj/repo.git`)).toBe(
      `${bitbucket}/projects/proj/repos/repo/browse/docs/adrs`,
    );
    expect(
      resolve(`${bitbucket}/scm/proj/repo.git`, undefined, '/docs/adrs'),
    ).toBe(`${bitbucket}/projects/proj/repos/repo/browse/docs/adrs`);
    expect(
      resolve(
        `${bitbucket}/scm/proj/repo.git`,
        undefined,
        `${repo}/browse/docs/adrs`,
      ),
    ).toBe(`${repo}/browse/docs/adrs`);
    expect(resolve(`${bitbucket}/scm/~jdoe/repo`, '0001-adr.md')).toBe(
      `${bitbucket}/users/jdoe/repos/repo/browse/docs/adrs/0001-adr.md`,
    );
    expect(() =>
      resolve(
        `${bitbucket}/scm/proj/repo.git`,
        undefined,
        `${bitbucket}/projects/PROJ/repos/other/browse/docs/adrs`,
      ),
    ).toThrow(ANNOTATION_ADR_LOCATION);
  });

  it('leaves source locations for other providers unchanged', () => {
    expect(resolve('https://github.com/org/repo/tree/main/')).toBe(
      'https://github.com/org/repo/tree/main/docs/adrs',
    );
    expect(
      resolve('https://github.com/org/repo/tree/main/', '0001-adr.md'),
    ).toBe('https://github.com/org/repo/tree/main/docs/adrs/0001-adr.md');
    expect(resolve('https://gitlab.com/org/repo/-/tree/main/')).toBe(
      'https://gitlab.com/org/repo/-/tree/main/docs/adrs',
    );
    expect(resolve('https://bitbucket.org/org/repo/src/main/')).toBe(
      'https://bitbucket.org/org/repo/src/main/docs/adrs',
    );
  });

  it('only resolves ADR locations in the entity repository', () => {
    const source = 'https://github.com/org/repo/tree/main/';

    expect(
      resolve(
        source,
        undefined,
        'https://github.com/org/repo/tree/other-branch/adrs',
      ),
    ).toBe('https://github.com/org/repo/tree/other-branch/adrs');

    const outside = [
      'https://github.com/org/other/tree/main/adrs',
      'https://github.com/other-org/repo/tree/main/adrs',
      'https://gitlab.com/org/repo/-/tree/main/adrs',
      '../../../../other/tree/main/adrs',
    ];
    for (const adrLocation of outside) {
      expect(() => resolve(source, undefined, adrLocation)).toThrow(
        `The ${ANNOTATION_ADR_LOCATION} annotation must point to a location in the same repository as the entity source location`,
      );
    }
    expect(() =>
      resolve(
        'https://bitbucket.example.com/projects/PROJ/repos/repo/browse/',
        undefined,
        'https://bitbucket.example.com/projects/PROJ/repos/other/browse/adrs',
      ),
    ).toThrow(ANNOTATION_ADR_LOCATION);
  });

  it('resolves absolute ADR locations for GitLab repository URLs', () => {
    const adrLocation =
      'https://gitlab.com/org/sub/service/-/tree/main/docs/adrs';
    for (const source of [
      'https://gitlab.com/org/sub/service/',
      'https://gitlab.com/org/sub/service',
      'https://gitlab.com/org/sub/service/blob/main/catalog-info.yaml',
      'https://gitlab.com/org/sub/service/-/blob/main/catalog-info.yaml',
    ]) {
      expect(resolve(source, undefined, adrLocation)).toBe(adrLocation);
    }
    expect(() =>
      resolve('https://gitlab.com/org/sub/', undefined, adrLocation),
    ).toThrow(ANNOTATION_ADR_LOCATION);

    for (const source of [
      'https://gitlab.com/org/sub/service/',
      'https://gitlab.com/org/sub/service',
      'https://gitlab.com/org/tree/service/',
      'https://gitlab.com/org/blob/service',
    ]) {
      for (const relativeLocation of [
        'docs/adrs',
        './docs/adrs',
        '/docs/adrs',
      ]) {
        expect(() => resolve(source, undefined, relativeLocation)).toThrow(
          'The entity source location must include a branch, such as /-/tree/main/',
        );
      }
    }
    expect(
      resolve(
        'https://gitlab.com/org/sub/service/-/tree/main/',
        undefined,
        'docs/adrs',
      ),
    ).toBe('https://gitlab.com/org/sub/service/-/tree/main/docs/adrs');
  });

  it('reads GitLab ADR files from blob URLs', () => {
    const source = 'https://gitlab.com/org/service/-/tree/main/';
    expect(resolve(source)).toBe(
      'https://gitlab.com/org/service/-/tree/main/docs/adrs',
    );
    expect(resolve(source, '0001-decision.md')).toBe(
      'https://gitlab.com/org/service/-/blob/main/docs/adrs/0001-decision.md',
    );
    expect(
      resolve('https://github.com/org/service/tree/main/', '0001-decision.md'),
    ).toBe(
      'https://github.com/org/service/tree/main/docs/adrs/0001-decision.md',
    );
  });

  it('returns the normalized ADR location that is checked', () => {
    for (const [source, adrLocation, expected] of [
      [
        'https://gitea.example.com/org/service/src/branch/main/',
        'https://gitea.example.com/org/private/../service/src/branch/main/docs/adrs',
        'https://gitea.example.com/org/service/src/branch/main/docs/adrs',
      ],
      [
        'https://github.com/org/service/tree/main/',
        'https://github.com/org/private/%2e%2e/service/tree/main/docs/adrs',
        'https://github.com/org/service/tree/main/docs/adrs',
      ],
    ]) {
      expect(resolve(source, undefined, adrLocation)).toBe(expected);
    }
  });

  it('rejects source locations that identify more than one repository', () => {
    for (const source of [
      'https://gitlab.com/org/service/-/tree/main/projects/private/repos/secret/browse/',
      'https://github.com/org/service/tree/main/projects/private/repos/secret/browse/',
    ]) {
      expect(() => resolve(source)).toThrow(ANNOTATION_ADR_LOCATION);
    }
  });

  it('only resolves ADR file paths inside the ADR location', () => {
    const source = 'https://github.com/org/repo/tree/main/';

    expect(resolve(source, 'sub/0001-adr.md')).toBe(
      'https://github.com/org/repo/tree/main/docs/adrs/sub/0001-adr.md',
    );
    expect(resolve(source, '/0001-adr.md')).toBe(
      'https://github.com/org/repo/tree/main/docs/adrs/0001-adr.md',
    );
    expect(resolve(source, '0001-%25252525a.md')).toBe(
      'https://github.com/org/repo/tree/main/docs/adrs/0001-%25252525a.md',
    );
    expect(resolve(source, '0001-50%-done.md')).toBe(
      'https://github.com/org/repo/tree/main/docs/adrs/0001-50%-done.md',
    );

    const invalid = [
      '../README.md',
      'sub/../../README.md',
      '%2e%2e/README.md',
      '%252e%252e/README.md',
      `%${'25'.repeat(7000)}2e/0001-adr.md`,
      '%25252525252e/0001-adr.md',
      '.\t./README.md',
      '.%09./README.md',
      'sub/.\n./../README.md',
      './0001-adr.md',
      'https://github.com/org/other/blob/main/README.md',
      '0001-adr.md?raw=true',
      '..\\README.md',
      '..%20',
      '%20../README.md',
      'sub/.. /../README.md',
      '%2e%2e%zz/../../README.md',
      '%2e%zz/%2e%2e/README.md',
    ];
    for (const adrFilePath of invalid) {
      expect(() => resolve(source, adrFilePath)).toThrow(
        `Invalid ADR file path: ${adrFilePath}`,
      );
    }
  });

  it('throws when the ADR annotation is missing', () => {
    const entity = createEntity('https://github.com/org/repo/tree/main/');
    delete entity.metadata.annotations![ANNOTATION_ADR_LOCATION];

    expect(() => getAdrLocationUrl(entity, scmIntegrations)).toThrow(
      `Missing ADR annotation: ${ANNOTATION_ADR_LOCATION}`,
    );
  });
});

describe('isUrlInEntityRepository', () => {
  it('compares repositories using the URL format of each integration', () => {
    const cases: Array<[source: string, inside: string[], outside: string[]]> =
      [
        [
          'https://github.com/org/service/tree/main/',
          ['https://github.com/org/service/blob/other/assets/image.png'],
          [
            'https://github.com/org/other/blob/main/image.png',
            'https://github.com/org/other/blob/main/projects/org/repos/service/image.png',
          ],
        ],
        [
          'https://gitlab.com/org/service/-/tree/main/',
          [
            'https://gitlab.com/org/service/-/blob/main/assets/image.png',
            'https://gitlab.com/org/service/blob/main/image.png',
            'https://gitlab.com/org/service/tree/main/docs',
            'https://gitlab.com/org/%73ervice/-/tree/main/docs/adrs',
          ],
          [
            'http://gitlab.com/org/service/-/blob/main/image.png',
            'https://gitlab.com/org/other/-/blob/main/projects/org/repos/service/image.png',
            'https://gitlab.com/org/other/blob/main/projects/org/repos/service/image.png',
            'https://gitlab.com/org/service/sub/-/blob/main/image.png',
            'https://gitlab.com/org/service/docs/image.png',
          ],
        ],
        [
          'https://gitlab.com/org/tree/service/-/tree/main/',
          [
            'https://gitlab.com/org/tree/service/-/blob/main/image.png',
            'https://gitlab.com/org/tree/service/-/tree/main/docs/tree/adrs',
          ],
          [
            'https://gitlab.com/org/tree/-/blob/main/image.png',
            'https://gitlab.com/org/tree/service/sub/-/blob/main/image.png',
          ],
        ],
        [
          'https://gitlab.com/org/tree/service/',
          [
            'https://gitlab.com/org/tree/service/-/tree/main/docs/adrs',
            'https://gitlab.com/org/tree/service/-/blob/main/image.png',
          ],
          [
            'https://gitlab.com/org/-/blob/main/image.png',
            'https://gitlab.com/org/tree/main/image.png',
          ],
        ],
        [
          // GitLab reads files of projects in a group named `blob` from the
          // wrong project, so only folders can be listed
          'https://gitlab.com/org/blob/service',
          ['https://gitlab.com/org/blob/service/-/tree/main/docs/adrs'],
          [
            'https://gitlab.com/org/blob/service/-/blob/main/image.png',
            'https://gitlab.com/org/blob/other/-/tree/main/docs/adrs',
          ],
        ],
        [
          'https://gitlab.com/org/team/blob/main/-/tree/main/',
          ['https://gitlab.com/org/team/blob/main/-/tree/main/docs/adrs'],
          [
            'https://gitlab.com/org/team/blob/main/-/blob/main/image.png',
            'https://gitlab.com/org/team/-/blob/main/image.png',
          ],
        ],
        [
          'https://gitlab.com/org/blob/service/-/tree/main/',
          ['https://gitlab.com/org/blob/service/-/tree/main/docs/adrs'],
          [
            'https://gitlab.com/org/blob/service/-/blob/main/image.png',
            'https://gitlab.com/org/blob/other/-/tree/main/docs/adrs',
          ],
        ],
        [
          'https://gitlab.com/org/sub/service',
          ['https://gitlab.com/org/sub/service/-/blob/main/image.png'],
          [
            'https://gitlab.com/org/sub/-/blob/main/image.png',
            'https://gitlab.com/org/service/-/blob/main/image.png',
          ],
        ],
        [
          'https://gitea.example.com/org/service/src/branch/main/',
          [
            'https://gitea.example.com/org/service/src/branch/main/image.png',
            'https://gitea.example.com/org/service/src/branch/main/docs/tree/adrs',
            'https://gitea.example.com/org/service/src/branch/main/docs/blob/adrs',
            'https://gitea.example.com/org/service/src/branch/main/docs/-/adrs',
            'https://gitea.example.com/org/service/src/commit/abc123/docs/adrs',
          ],
          [
            'https://gitea.example.com/org/other/src/branch/main/projects/org/repos/service/image.png',
          ],
        ],
        [
          'https://gitea.example.com/org/service.git',
          ['https://gitea.example.com/org/service/src/branch/main/docs/adrs'],
          ['https://gitea.example.com/org/other/src/branch/main/docs/adrs'],
        ],
        [
          'https://gitea.subpath.example.com/git/org/service/src/branch/main/',
          [
            'https://gitea.subpath.example.com/git/org/service/src/branch/main/image.png',
            'https://gitea.subpath.example.com/git/org/service/src/branch/main/a/tree/b',
          ],
          [
            'https://gitea.subpath.example.com/git/org/other/src/branch/main/image.png',
            'https://gitea.subpath.example.com/org/service/src/branch/main/image.png',
          ],
        ],
        [
          'https://github.com/org/my%20service/tree/main/',
          ['https://github.com/org/my%20service/blob/main/image.png'],
          ['https://github.com/org/my%20other/blob/main/image.png'],
        ],
        [
          'https://dev.azure.com/org/My%20Project/_git/my%20service',
          [
            'https://dev.azure.com/org/My%20Project/_git/my%20service?path=/assets/image.png',
          ],
          [
            'https://dev.azure.com/org/My%20Project/_git/other?path=/image.png',
            'https://dev.azure.com/org/Other%20Project/_git/my%20service?path=/image.png',
          ],
        ],
        [
          'https://ado.example.com/DefaultCollection/project/_git/service',
          [
            'https://ado.example.com/DefaultCollection/project/_git/service?path=/assets/image.png',
          ],
          [
            'https://ado.example.com/DefaultCollection/project/_git/other?path=/image.png',
            'https://ado.example.com/OtherCollection/project/_git/service?path=/image.png',
            'https://ado.example.com/project/_git/service?path=/image.png',
          ],
        ],
        [
          'https://ado.example.com/tfs/collection/project/_git/service',
          [
            'https://ado.example.com/tfs/collection/project/_git/service?path=/assets/image.png',
          ],
          [
            'https://ado.example.com/tfs/collection/project/_git/other?path=/image.png',
            'https://ado.example.com/tfs/other/project/_git/service?path=/image.png',
          ],
        ],
        [
          'https://bitbucket.example.com/projects/PROJ/repos/service/browse/',
          [
            'https://bitbucket.example.com/projects/PROJ/repos/service/browse/image.png?at=main',
          ],
          [
            'https://bitbucket.example.com/projects/PROJ/repos/other/browse/projects/PROJ/repos/service/image.png',
          ],
        ],
        [
          'https://bitbucket.example.com/projects/PROJ/repos/service/browse/',
          [
            'https://bitbucket.example.com/projects/PROJ/repos/service/browse/image.png',
            'https://bitbucket.example.com/projects/%50ROJ/repos/%73ervice/browse/image.png',
          ],
          [
            'https://bitbucket.example.com/projects/%50ROJ/repos/other/browse/image.png',
          ],
        ],
        [
          'https://bitbucket.example.com/scm/proj/service.git',
          [
            'https://bitbucket.example.com/projects/PROJ/repos/service/browse/image.png',
          ],
          [
            'https://bitbucket.example.com/projects/PROJ/repos/other/browse/image.png',
            'https://bitbucket.example.com/projects/OTHER/repos/service/browse/image.png',
          ],
        ],
        [
          'https://bitbucket.example.com/scm/~jdoe/service.git',
          [
            'https://bitbucket.example.com/users/jdoe/repos/service/browse/image.png',
            'https://bitbucket.example.com/projects/~JDOE/repos/service/browse/image.png',
          ],
          [
            'https://bitbucket.example.com/projects/JDOE/repos/service/browse/image.png',
          ],
        ],
        [
          'https://bitbucket.example.com/bitbucket/scm/proj/service.git',
          [
            'https://bitbucket.example.com/bitbucket/projects/PROJ/repos/service/browse/image.png',
          ],
          [
            'https://bitbucket.example.com/projects/PROJ/repos/service/browse/image.png',
          ],
        ],
        [
          'https://github.com/org/service.git',
          ['https://github.com/org/service/blob/main/image.png'],
          ['https://github.com/org/other/blob/main/image.png'],
        ],
        [
          'https://gitlab.com/org/sub/service.git',
          ['https://gitlab.com/org/sub/service/-/blob/main/image.png'],
          ['https://gitlab.com/org/sub/-/blob/main/image.png'],
        ],
        [
          'https://bitbucket.example.com/users/jdoe/repos/service/browse/',
          [
            'https://bitbucket.example.com/users/jdoe/repos/service/browse/image.png',
            'https://bitbucket.example.com/projects/~JDOE/repos/service/browse/image.png',
            'https://bitbucket.example.com/projects/%7Ejdoe/repos/service/browse/image.png',
          ],
          [
            'https://bitbucket.example.com/projects/JDOE/repos/service/browse/image.png',
            'https://bitbucket.example.com/users/other/repos/service/browse/image.png',
            'https://bitbucket.example.com/projects/~jdoe/repos/other/browse/image.png',
          ],
        ],
        [
          'https://bitbucket.example.com/projects/~jdoe/repos/service/browse/',
          [
            'https://bitbucket.example.com/users/jdoe/repos/service/browse/image.png',
          ],
          [],
        ],
        [
          'https://dev.azure.com/org/project/_git/service',
          [
            'https://dev.azure.com/org/project/_git/service?path=/assets/image.png',
            'https://dev.azure.com/org/project/%5Fgit/service?path=/image.png',
            'https://dev.azure.com/org/project/%5fgit/service?path=/image.png',
          ],
          [
            'https://dev.azure.com/org/project/_git/other?path=/image.png',
            'https://dev.azure.com/org/other/_git/service?path=/image.png',
            'http://dev.azure.com/org/project/_git/service?path=/image.png',
            'https://dev.azure.com/org/project/%5Fgit/other?path=/image.png',
          ],
        ],
        [
          'https://dev.azure.com/org/project/_git/50%-service',
          [
            'https://dev.azure.com/org/project/_git/50%-service?path=/image.png',
          ],
          ['https://dev.azure.com/org/project/_git/50%25?path=/image.png'],
        ],
        [
          'https://dev.azure.com/org/_git/service',
          [
            'https://dev.azure.com/org/service/_git/service?path=/image.png',
            'https://dev.azure.com/org/_git/service?path=/image.png',
          ],
          [
            'https://dev.azure.com/org/project/_git/service?path=/image.png',
            'https://dev.azure.com/org/_git/other?path=/image.png',
          ],
        ],
      ];

    for (const [source, inside, outside] of cases) {
      const entity = createEntity(source);
      for (const url of inside) {
        expect([
          url,
          isUrlInEntityRepository(entity, scmIntegrations, url),
        ]).toEqual([url, true]);
      }
      for (const url of outside) {
        expect([
          url,
          isUrlInEntityRepository(entity, scmIntegrations, url),
        ]).toEqual([url, false]);
      }
    }

    expect(
      isUrlInEntityRepository(
        createEntity('https://example.com/org/service/'),
        scmIntegrations,
        'https://example.com/org/service/image.png',
      ),
    ).toBe(false);
  });
});
