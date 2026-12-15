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
import { useApi } from '@backstage/frontend-plugin-api';

import { renderHook, waitFor } from '@testing-library/react';

import { formatDate } from '../utils';
import { useTags } from './quay';

jest.mock('@backstage/frontend-plugin-api', () => ({
  ...jest.requireActual('@backstage/frontend-plugin-api'),
  useApi: jest.fn().mockReturnValue({
    getSecurityDetails: jest
      .fn()
      .mockReturnValue({ data: null, status: 'unsupported' }),
    getTags: jest.fn().mockReturnValue({
      tags: [{ name: 'tag1', manifest_digest: 'manifestDigest' }],
    }),
  }),
}));

describe('useTags', () => {
  it('should return tags for provided instance, org and repo', async () => {
    const { result } = renderHook(() => useTags(undefined, 'foo', 'bar'));
    await waitFor(() => {
      expect(result.current.loading).toBeFalsy();
      expect(result.current.data).toHaveLength(1);
      expect(result.current.data[0].securityStatus).toBe('unsupported');
    });
  });

  it('should return security status for tags', async () => {
    (useApi as jest.Mock).mockReturnValue({
      getSecurityDetails: jest
        .fn()
        .mockReturnValue({ data: null, status: 'unsupported' }),
      getTags: jest.fn().mockReturnValue({
        tags: [{ name: 'tag1', manifest_digest: 'manifestDigest' }],
      }),
    });
    const { result } = renderHook(() => useTags(undefined, 'foo', 'bar'));
    await waitFor(() => {
      expect(result.current.loading).toBeFalsy();
      expect(result.current.data).toHaveLength(1);
      expect(result.current.data[0].securityStatus).toBe('unsupported');
      expect(result.current.data[0].securityDetails).toBeUndefined();
    });
  });

  it('should return tag layers as security details for tags', async () => {
    (useApi as jest.Mock).mockReturnValue({
      getSecurityDetails: jest
        .fn()
        .mockReturnValue({ data: { Layer: {} }, status: 'scanned' }),
      getTags: jest.fn().mockReturnValue({
        tags: [{ name: 'tag1', manifest_digest: 'manifestDigest' }],
      }),
    });
    const { result } = renderHook(() => useTags(undefined, 'foo', 'bar'));
    await waitFor(() => {
      expect(result.current.loading).toBeFalsy();
      expect(result.current.data).toHaveLength(1);
      expect(result.current.data[0].securityStatus).toBe('scanned');
      expect(result.current.data[0].securityDetails).toEqual({});
    });
  });

  it('should format last_modified and expiration consistently', async () => {
    const lastModified = 'Wed, 15 Mar 2023 18:22:18 -0000';
    const expiration = 'Tue, 06 Feb 2031 09:39:24 -0000';
    (useApi as jest.Mock).mockReturnValue({
      getSecurityDetails: jest
        .fn()
        .mockReturnValue({ data: null, status: 'unsupported' }),
      getTags: jest.fn().mockReturnValue({
        tags: [
          {
            name: 'tag1',
            manifest_digest: 'sha256:abc123',
            last_modified: lastModified,
            expiration: expiration,
            size: 1000,
          },
        ],
      }),
    });
    const { result } = renderHook(() => useTags(undefined, 'foo', 'bar'));
    await waitFor(() => {
      expect(result.current.loading).toBeFalsy();
      expect(result.current.data).toHaveLength(1);
      expect(result.current.data[0].last_modified).toBe(
        formatDate(lastModified),
      );
      expect(result.current.data[0].expiration).toBe(formatDate(expiration));
    });
  });

  it('should return empty data and stop loading when instance not found', async () => {
    (useApi as jest.Mock).mockReturnValueOnce({
      getSecurityDetails: jest.fn(),
      getTags: jest
        .fn()
        .mockRejectedValue(
          new Error('Quay instance "unknown" not found in configuration.'),
        ),
    });

    const { result } = renderHook(() => useTags('unknown', 'foo', 'bar'));

    await waitFor(() => {
      expect(result.current.loading).toBeFalsy();
      expect(result.current.data).toEqual([]);
    });
  });
});
