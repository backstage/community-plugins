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

import { useApiHolder } from '@backstage/frontend-plugin-api';
import { ProxmoxAccess } from '@backstage-community/plugin-proxmox-common';
import { useEffect, useState } from 'react';
import { ProxmoxApi, proxmoxApiRef } from '../api/ProxmoxApi';

/**
 * What the user may do, as far as it is known: asked once for a page, and
 * shared by everything on it. Nothing when it could not be read, in which
 * case nothing is left out and the backend decides.
 */
const known = new WeakMap<ProxmoxApi, ProxmoxAccess | null>();
const reading = new WeakMap<ProxmoxApi, Promise<ProxmoxAccess | null>>();

function readAccess(api: ProxmoxApi): Promise<ProxmoxAccess | null> {
  let promise = reading.get(api);
  if (!promise) {
    promise = Promise.resolve()
      .then(() => api.getAccess?.() ?? null)
      .catch(() => null)
      .then(access => {
        known.set(api, access);
        return access;
      });
    reading.set(api, promise);
  }
  return promise;
}

/** What is known about permissions the user needs for something. */
export type ProxmoxAccessState = {
  /** Whether it is not known yet. */
  pending: boolean;
  /** The first of the permissions that the user does not have at all. */
  denied?: string;
};

/**
 * Says whether the user has the permissions that something needs, so that a
 * view can leave out what the backend would refuse instead of asking for it.
 * A permission that depends on the resource counts as given: only the
 * backend can tell.
 *
 * @param needs - names of permissions; nothing is asked when there are none
 */
export function useProxmoxAccess(needs: string[] = []): ProxmoxAccessState {
  // A view that is given what it reads works without the API, too.
  const api = useApiHolder().get(proxmoxApiRef);
  const [access, setAccess] = useState<{
    api: ProxmoxApi;
    value: ProxmoxAccess | null;
  }>();
  // An API that cannot say what the user may do leaves nothing to wait for.
  const asked = needs.length > 0 && Boolean(api?.getAccess);

  useEffect(() => {
    if (!asked || !api) {
      return undefined;
    }
    let current = true;
    readAccess(api).then(value => {
      if (current) {
        setAccess({ api, value });
      }
    });
    return () => {
      current = false;
    };
  }, [api, asked]);

  if (!asked || !api) {
    return { pending: false };
  }
  // What an earlier view has read is there at once.
  const value = access?.api === api ? access.value : known.get(api);
  if (value === undefined) {
    return { pending: true };
  }
  return {
    pending: false,
    denied: needs.find(name => value?.permissions[name] === 'denied'),
  };
}

/**
 * Stands in for the refusal of the backend when a request was not made
 * because the user lacks the permission for it.
 */
export class ProxmoxNotAllowedError extends Error {
  readonly response = { status: 403 };

  constructor(readonly permission: string) {
    super(`It requires the "${permission}" permission`);
    this.name = 'NotAllowedError';
  }
}
