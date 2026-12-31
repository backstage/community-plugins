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
import { ProxmoxFetch } from '../client/ProxmoxClient';

/**
 * A request the fake Proxmox instance received.
 *
 * @public
 */
export type FakeProxmoxRequest = {
  method: string;
  path: string;
  query: URLSearchParams;
  body: URLSearchParams;
  headers: Record<string, string>;
  dispatcher: unknown;
};

/**
 * What a route responds with. `data` is wrapped in the Proxmox envelope.
 *
 * @public
 */
export type FakeProxmoxResponse = {
  status?: number;
  data?: unknown;
  raw?: string;
  errors?: Record<string, string>;
};

/**
 * A stand-in for the Proxmox VE API. Routes are matched on method and path
 * (the `/api2/json` prefix and the query string are stripped first), and every
 * request is recorded so tests can assert on headers and bodies.
 *
 * @public
 */
export class FakeProxmox {
  readonly requests: FakeProxmoxRequest[] = [];
  private readonly routes = new Map<
    string,
    FakeProxmoxResponse | ((request: FakeProxmoxRequest) => FakeProxmoxResponse)
  >();

  static create() {
    return new FakeProxmox();
  }

  on(
    method: string,
    path: string,
    responder:
      | FakeProxmoxResponse
      | ((request: FakeProxmoxRequest) => FakeProxmoxResponse),
  ): this {
    this.routes.set(`${method} ${path}`, responder);
    return this;
  }

  /** Requests recorded for one route. */
  requestsFor(method: string, path: string): FakeProxmoxRequest[] {
    return this.requests.filter(
      request => request.method === method && request.path === path,
    );
  }

  get fetch(): ProxmoxFetch {
    return async (url, init) => {
      const parsed = new URL(url);
      const path = parsed.pathname.replace(/^\/api2\/json/, '');
      const request: FakeProxmoxRequest = {
        method: init.method,
        path,
        query: parsed.searchParams,
        body: new URLSearchParams(init.body ?? ''),
        headers: init.headers,
        dispatcher: init.dispatcher,
      };
      this.requests.push(request);

      const route = this.routes.get(`${init.method} ${path}`);
      if (!route) {
        return jsonResponse({
          status: 501,
          raw: `no fake route for ${init.method} ${path}`,
        });
      }
      return jsonResponse(typeof route === 'function' ? route(request) : route);
    };
  }
}

function jsonResponse(response: FakeProxmoxResponse) {
  const status = response.status ?? 200;
  const body =
    response.raw ??
    JSON.stringify(
      response.errors
        ? { data: null, errors: response.errors }
        : { data: response.data ?? null },
    );
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 200 ? 'OK' : `Status ${status}`,
    text: async () => body,
  };
}

/**
 * A logger that records what it was told, for assertions on warnings.
 *
 * @public
 */
export function recordingLogger() {
  const entries: Array<{ level: string; message: string }> = [];
  const record = (level: string) => (message: string) =>
    entries.push({ level, message });
  return {
    entries,
    logger: {
      error: record('error'),
      warn: record('warn'),
      info: record('info'),
      debug: record('debug'),
      child: () => recordingLogger().logger,
    } as any,
    messages: () => entries.map(entry => entry.message),
  };
}
