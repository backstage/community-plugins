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

import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { InventoryFilters, LIST_FILTERS } from './filters';

/**
 * The filters of the inventory lists, kept in the query of the URL so that a
 * filtered view can be bookmarked and shared: `?status=stopped&tag=prod&tag=web`.
 */
export function useInventoryFilters(): {
  filters: InventoryFilters;
  setFilter: <K extends keyof InventoryFilters>(
    name: K,
    value: InventoryFilters[K],
  ) => void;
  clearFilters: () => void;
  /** The query to carry the filters over to another list. */
  search: string;
} {
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.toString();

  const filters = useMemo(() => {
    const params = new URLSearchParams(search);
    return {
      instance: params.getAll('instance'),
      node: params.getAll('node'),
      type: params.getAll('type'),
      status: params.getAll('status'),
      tag: params.getAll('tag'),
      owner: params.getAll('owner'),
      q: params.get('q') ?? '',
    };
  }, [search]);

  const setFilter = useCallback(
    <K extends keyof InventoryFilters>(name: K, value: InventoryFilters[K]) => {
      setSearchParams(
        previous => {
          const next = new URLSearchParams(previous);
          next.delete(name);
          const values = Array.isArray(value) ? value : [value];
          values.filter(Boolean).forEach(entry => next.append(name, entry));
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const clearFilters = useCallback(() => {
    setSearchParams(
      previous => {
        const next = new URLSearchParams(previous);
        [...LIST_FILTERS, 'q'].forEach(name => next.delete(name));
        return next;
      },
      { replace: true },
    );
  }, [setSearchParams]);

  return {
    filters,
    setFilter,
    clearFilters,
    search: search ? `?${search}` : '',
  };
}
