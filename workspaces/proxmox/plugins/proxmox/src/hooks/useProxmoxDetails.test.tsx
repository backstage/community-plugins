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
import { ResponseError } from '@backstage/errors';
import { TestApiProvider } from '@backstage/frontend-test-utils';
import { ProxmoxEntityDetails } from '@backstage-community/plugin-proxmox-common';
import { act, renderHook } from '@testing-library/react';
import { ReactNode } from 'react';
import { proxmoxApiRef } from '../api/ProxmoxApi';
import { LIVE_INTERVAL_MS } from './usePolledValue';
import { REFRESH_INTERVAL_MS, useProxmoxDetails } from './useProxmoxDetails';
import { useProxmoxInventory } from './useProxmoxInventory';

const entity = (name: string): Entity => ({
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'Component',
  metadata: { name, annotations: { 'proxmox.com/vmid': '100' } },
});

const details = (status: string) =>
  ({ type: 'vm', vmid: 100, status } as ProxmoxEntityDetails);

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

async function notFound() {
  return ResponseError.fromResponse(
    new Response(
      JSON.stringify({ error: { name: 'NotFoundError', message: 'gone' } }),
      { status: 404, headers: { 'content-type': 'application/json' } },
    ) as any,
  );
}

function setVisibility(state: 'visible' | 'hidden') {
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    get: () => state,
  });
}

describe('useProxmoxDetails', () => {
  const getEntityDetails = jest.fn();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <TestApiProvider apis={[[proxmoxApiRef, { getEntityDetails }]]}>
      {children}
    </TestApiProvider>
  );

  beforeEach(() => {
    jest.useFakeTimers();
    getEntityDetails.mockReset();
    setVisibility('visible');
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('loads on mount and keeps the last value while refreshing', async () => {
    const first = deferred<ProxmoxEntityDetails>();
    const second = deferred<ProxmoxEntityDetails>();
    getEntityDetails
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);

    const { result } = renderHook(() => useProxmoxDetails(entity('shop')), {
      wrapper,
    });
    expect(result.current.loading).toBe(true);
    expect(result.current.value).toBeUndefined();
    expect(getEntityDetails).toHaveBeenCalledWith('component:default/shop');

    await act(async () => first.resolve(details('running')));
    expect(result.current).toMatchObject({
      loading: false,
      value: { status: 'running' },
    });
    expect(result.current.error).toBeUndefined();

    // A manual refresh does not empty the view.
    act(() => result.current.refresh());
    expect(result.current).toMatchObject({
      loading: true,
      value: { status: 'running' },
    });
    await act(async () => second.resolve(details('stopped')));
    expect(result.current).toMatchObject({
      loading: false,
      value: { status: 'stopped' },
    });
    expect(getEntityDetails).toHaveBeenCalledTimes(2);
  });

  it('reports an error and recovers on a retry', async () => {
    getEntityDetails
      .mockRejectedValueOnce(new Error('Proxmox could not be reached'))
      .mockResolvedValueOnce(details('running'));

    const { result } = renderHook(() => useProxmoxDetails(entity('shop')), {
      wrapper,
    });
    await act(async () => {});
    expect(result.current).toMatchObject({
      loading: false,
      error: expect.objectContaining({
        message: 'Proxmox could not be reached',
      }),
    });
    expect(result.current.value).toBeUndefined();

    await act(async () => result.current.refresh());
    expect(result.current).toMatchObject({
      loading: false,
      value: { status: 'running' },
    });
    expect(result.current.error).toBeUndefined();
  });

  it('refreshes periodically, but only while the page is visible', async () => {
    getEntityDetails.mockResolvedValue(details('running'));
    const { unmount } = renderHook(() => useProxmoxDetails(entity('shop')), {
      wrapper,
    });
    await act(async () => {});
    expect(getEntityDetails).toHaveBeenCalledTimes(1);

    await act(async () => jest.advanceTimersByTime(REFRESH_INTERVAL_MS));
    expect(getEntityDetails).toHaveBeenCalledTimes(2);

    setVisibility('hidden');
    await act(async () => jest.advanceTimersByTime(3 * REFRESH_INTERVAL_MS));
    expect(getEntityDetails).toHaveBeenCalledTimes(2);

    setVisibility('visible');
    await act(async () => jest.advanceTimersByTime(REFRESH_INTERVAL_MS));
    expect(getEntityDetails).toHaveBeenCalledTimes(3);

    unmount();
    await act(async () => jest.advanceTimersByTime(3 * REFRESH_INTERVAL_MS));
    expect(getEntityDetails).toHaveBeenCalledTimes(3);
  });

  it('reads as often as a view with live graphs asks for', async () => {
    getEntityDetails.mockResolvedValue(details('running'));
    renderHook(
      () => useProxmoxDetails(entity('shop'), { intervalMs: LIVE_INTERVAL_MS }),
      { wrapper },
    );
    await act(async () => {});
    expect(getEntityDetails).toHaveBeenCalledTimes(1);
    expect(LIVE_INTERVAL_MS).toBe(5000);
    expect(REFRESH_INTERVAL_MS).toBe(30000);

    await act(async () => jest.advanceTimersByTime(LIVE_INTERVAL_MS));
    expect(getEntityDetails).toHaveBeenCalledTimes(2);
    await act(async () => jest.advanceTimersByTime(REFRESH_INTERVAL_MS));
    expect(getEntityDetails).toHaveBeenCalledTimes(8);

    setVisibility('hidden');
    await act(async () => jest.advanceTimersByTime(REFRESH_INTERVAL_MS));
    expect(getEntityDetails).toHaveBeenCalledTimes(8);
  });

  it('stops polling for a missing object, and ignores answers that were overtaken', async () => {
    getEntityDetails.mockRejectedValueOnce(await notFound());
    const { result, rerender } = renderHook(
      ({ name }) => useProxmoxDetails(entity(name)),
      { wrapper, initialProps: { name: 'shop' } },
    );
    await act(async () => {});
    expect(result.current.error).toMatchObject({ name: 'ResponseError' });

    await act(async () => jest.advanceTimersByTime(3 * REFRESH_INTERVAL_MS));
    expect(getEntityDetails).toHaveBeenCalledTimes(1);

    // Another entity: the answer for the previous one must not show up.
    const slow = deferred<ProxmoxEntityDetails>();
    const fast = deferred<ProxmoxEntityDetails>();
    getEntityDetails
      .mockReturnValueOnce(slow.promise)
      .mockReturnValueOnce(fast.promise);
    act(() => result.current.refresh());
    rerender({ name: 'other' });
    expect(getEntityDetails).toHaveBeenLastCalledWith(
      'component:default/other',
    );
    expect(result.current.loading).toBe(true);
    expect(result.current.error).toBeUndefined();

    await act(async () => fast.resolve(details('running')));
    await act(async () => slow.resolve(details('stale')));
    expect(result.current.value).toMatchObject({ status: 'running' });
  });
});

describe('useProxmoxInventory', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('keeps the previous inventory while refreshing, and does not poll when not allowed', async () => {
    const first = { instances: [], nodes: [], guests: [] };
    const second = deferred<typeof first>();
    const getInventory = jest
      .fn()
      .mockResolvedValueOnce(first)
      .mockReturnValueOnce(second.promise);
    const wrapper = ({ children }: { children: ReactNode }) => (
      <TestApiProvider apis={[[proxmoxApiRef, { getInventory }]]}>
        {children}
      </TestApiProvider>
    );

    const { result, unmount } = renderHook(() => useProxmoxInventory(), {
      wrapper,
    });
    expect(result.current.loading).toBe(true);
    await act(async () => {});
    expect(result.current).toMatchObject({ loading: false, value: first });

    await act(async () => jest.advanceTimersByTime(REFRESH_INTERVAL_MS));
    expect(getInventory).toHaveBeenCalledTimes(2);
    expect(result.current).toMatchObject({ loading: true, value: first });

    const next = { ...first, catalogError: 'x' };
    await act(async () => second.resolve(next));
    expect(result.current).toMatchObject({ loading: false, value: next });
    unmount();

    // A denied permission is not asked for again every 30 seconds.
    const denied = jest
      .fn()
      .mockRejectedValue(
        await ResponseError.fromResponse(
          new Response('{}', { status: 403 }) as any,
        ),
      );
    const { result: deniedResult } = renderHook(() => useProxmoxInventory(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <TestApiProvider apis={[[proxmoxApiRef, { getInventory: denied }]]}>
          {children}
        </TestApiProvider>
      ),
    });
    await act(async () => {});
    expect(deniedResult.current.error).toBeDefined();
    await act(async () => jest.advanceTimersByTime(3 * REFRESH_INTERVAL_MS));
    expect(denied).toHaveBeenCalledTimes(1);
  });
});
