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

import { useEffect, useRef } from 'react';

/**
 * Calls the given refresh functions when the token changes, but not when
 * the component is shown: what it reads then, it reads by itself.
 */
export function useRefreshOn(token: number, ...refreshes: Array<() => void>) {
  const latest = useRef(refreshes);
  latest.current = refreshes;
  const seen = useRef(token);
  useEffect(() => {
    if (seen.current !== token) {
      seen.current = token;
      latest.current.forEach(refresh => refresh());
    }
  }, [token]);
}
