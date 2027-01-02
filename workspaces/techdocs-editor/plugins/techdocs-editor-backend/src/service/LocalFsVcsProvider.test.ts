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

import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { LocalFsVcsProvider } from './LocalFsVcsProvider';

describe('LocalFsVcsProvider', () => {
  let tmpDir: string;
  let provider: LocalFsVcsProvider;

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'techdocs-editor-'));
    provider = new LocalFsVcsProvider();
  });

  afterEach(async () => {
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  describe('listFiles', () => {
    it('does not descend into node_modules even when it is inside the docs directory', async () => {
      await fs.writeFile(path.join(tmpDir, 'index.md'), '# Home');
      const scopedPkgDir = path.join(
        tmpDir,
        'node_modules',
        '@apidevtools',
        'json-schema-ref-parser',
      );
      await fs.mkdir(scopedPkgDir, { recursive: true });
      await fs.writeFile(
        path.join(scopedPkgDir, 'CHANGELOG.md'),
        '# Changelog',
      );

      const files = await provider.listFiles({
        repoUrl: `file://${tmpDir}`,
        ref: 'local',
        dirPath: '.',
      });

      expect(files).toEqual(['index.md']);
    });

    it('returns an empty list when the directory does not exist', async () => {
      const files = await provider.listFiles({
        repoUrl: `file://${tmpDir}`,
        ref: 'local',
        dirPath: 'missing',
      });

      expect(files).toEqual([]);
    });

    it('includes .webp assets in listed files', async () => {
      await fs.writeFile(path.join(tmpDir, 'index.md'), '# Home');
      await fs.writeFile(path.join(tmpDir, 'diagram.webp'), Buffer.from([1]));

      const files = await provider.listFiles({
        repoUrl: `file://${tmpDir}`,
        ref: 'local',
        dirPath: '.',
      });

      expect(files).toEqual(['diagram.webp', 'index.md']);
    });
  });

  describe('readFile', () => {
    it('returns image files as base64 payloads', async () => {
      const pngBytes = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
      await fs.writeFile(path.join(tmpDir, 'logo.png'), pngBytes);

      const file = await provider.readFile({
        repoUrl: `file://${tmpDir}`,
        ref: 'local',
        filePath: 'logo.png',
      });

      expect(file.encoding).toBe('base64');
      expect(file.mimeType).toBe('image/png');
      expect(file.content).toBe(pngBytes.toString('base64'));
    });

    it('rejects reading through a symlink that points outside basePath', async () => {
      const outsideDir = await fs.mkdtemp(
        path.join(os.tmpdir(), 'techdocs-outside-'),
      );
      try {
        const secretPath = path.join(outsideDir, 'secret.md');
        await fs.writeFile(secretPath, 'top secret');
        await fs.symlink(secretPath, path.join(tmpDir, 'escape.md'));

        await expect(
          provider.readFile({
            repoUrl: `file://${tmpDir}`,
            ref: 'local',
            filePath: 'escape.md',
          }),
        ).rejects.toThrow(/outside the allowed base path/i);
      } finally {
        await fs.rm(outsideDir, { recursive: true, force: true });
      }
    });
  });

  describe('openPullRequest', () => {
    it('rejects writing through a symlinked parent directory outside basePath', async () => {
      const outsideDir = await fs.mkdtemp(
        path.join(os.tmpdir(), 'techdocs-outside-'),
      );
      try {
        await fs.symlink(outsideDir, path.join(tmpDir, 'linked-dir'));

        await expect(
          provider.openPullRequest({
            repoUrl: `file://${tmpDir}`,
            headBranch: 'local',
            baseBranch: 'local',
            title: 'test',
            commitMessage: 'test',
            authorName: 'test',
            authorEmail: 'test@example.com',
            files: new Map([['linked-dir/new.md', { content: 'pwned' }]]),
          }),
        ).rejects.toThrow(/outside the allowed base path/i);
      } finally {
        await fs.rm(outsideDir, { recursive: true, force: true });
      }
    });

    it('rejects overwriting a symlink target file', async () => {
      const outsideDir = await fs.mkdtemp(
        path.join(os.tmpdir(), 'techdocs-outside-'),
      );
      try {
        const outsideFile = path.join(outsideDir, 'target.md');
        await fs.writeFile(outsideFile, 'original');
        await fs.symlink(outsideFile, path.join(tmpDir, 'link.md'));

        await expect(
          provider.openPullRequest({
            repoUrl: `file://${tmpDir}`,
            headBranch: 'local',
            baseBranch: 'local',
            title: 'test',
            commitMessage: 'test',
            authorName: 'test',
            authorEmail: 'test@example.com',
            files: new Map([['link.md', { content: 'overwritten' }]]),
          }),
        ).rejects.toThrow(/symbolic link/i);
      } finally {
        await fs.rm(outsideDir, { recursive: true, force: true });
      }
    });

    it('ignores ENOENT when deleting a missing file but propagates other errors', async () => {
      const okResult = await provider.openPullRequest({
        repoUrl: `file://${tmpDir}`,
        headBranch: 'local',
        baseBranch: 'local',
        title: 'test',
        commitMessage: 'test',
        authorName: 'test',
        authorEmail: 'test@example.com',
        files: new Map([['does-not-exist.md', null]]),
      });
      expect(okResult.number).toBe(1);

      const unlinkSpy = jest
        .spyOn(fs, 'unlink')
        .mockRejectedValueOnce(
          Object.assign(new Error('permission denied'), { code: 'EACCES' }),
        );
      try {
        await expect(
          provider.openPullRequest({
            repoUrl: `file://${tmpDir}`,
            headBranch: 'local',
            baseBranch: 'local',
            title: 'test',
            commitMessage: 'test',
            authorName: 'test',
            authorEmail: 'test@example.com',
            files: new Map([['protected.md', null]]),
          }),
        ).rejects.toThrow(/permission denied/i);
      } finally {
        unlinkSpy.mockRestore();
      }
    });
  });
});
