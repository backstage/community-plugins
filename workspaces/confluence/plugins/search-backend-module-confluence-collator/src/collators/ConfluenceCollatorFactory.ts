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
import {
  DocumentCollatorFactory,
  IndexableDocument,
} from '@backstage/plugin-search-common';
import { Config } from '@backstage/config';
import { Readable } from 'stream';
import fetch, { RequestInfo, RequestInit, Response } from 'node-fetch';
import { LoggerService } from '@backstage/backend-plugin-api';
import pThrottle from 'p-throttle';

// Fields every search result needs for indexing
const SEARCH_EXPAND = 'body.storage,space,ancestors,version';

/**
 * Pagination links are not guaranteed to repeat the `expand` parameter, so
 * make sure each page is requested with the fields the collator needs.
 */
function withExpand(url: string, expand: string): string {
  const parsed = new URL(url);
  if (!parsed.searchParams.has('expand')) {
    parsed.searchParams.set('expand', expand);
  }
  return parsed.toString();
}

/**
 * Document metadata
 *
 * @public
 */
export type ConfluenceDocumentMetadata = {
  id: string;
  title: string;
  status: string;

  _links: {
    base?: string; // not available when listing documents with search API
    webui: string;
  };
};

/**
 * List of documents
 *
 * @public
 */
export type ConfluenceDocumentList<
  T extends ConfluenceDocumentMetadata = ConfluenceDocumentMetadata,
> = {
  results: T[];
  _links: {
    next?: string;
    base?: string;
  };
};

/**
 * Options for {@link ConfluenceCollatorFactory}
 *
 * @public
 */
export type ConfluenceCollatorFactoryOptions = {
  baseUrl?: string;
  auth?: string;
  token?: string;
  email?: string;
  username?: string;
  password?: string;
  spaces?: string[];
  query?: string;
  maxRequestsPerSecond?: number;
  type?: string;
  logger: LoggerService;
};

/**
 * Document
 *
 * @public
 */
export type ConfluenceDocument = ConfluenceDocumentMetadata & {
  body: {
    storage: {
      value: string;
    };
  };
  version: {
    by: {
      publicName: string;
      displayName?: string;
    };
    when: string;
    friendlyWhen: string;
  };
  space: {
    key: string;
    name: string;
    _links: {
      webui: string;
    };
  };
  ancestors: ConfluenceDocumentMetadata[];
};

/**
 * Parent document
 *
 * @public
 */
export type IndexableAncestorRef = {
  id?: string;
  title: string;
  location: string;
};

/**
 * Extended IndexableDocument with test specific properties
 *
 * @public
 */
export interface IndexableConfluenceDocument extends IndexableDocument {
  spaceKey: string;
  spaceName: string;
  ancestors: IndexableAncestorRef[];
  lastModified: string;
  lastModifiedFriendly: string;
  lastModifiedBy: string;
}

/**
 * Search collator responsible for collecting confluence documents to index.
 *
 * @public
 */
export class ConfluenceCollatorFactory implements DocumentCollatorFactory {
  public readonly type: string;
  private readonly baseUrl: string | undefined;
  private readonly auth: string | undefined;
  private readonly token: string | undefined;
  private readonly email: string | undefined;
  private readonly username: string | undefined;
  private readonly password: string | undefined;
  private readonly spaces: string[] | undefined;
  private readonly query: string | undefined;
  private readonly logger: LoggerService;
  private readonly fetch: (
    url: RequestInfo,
    init?: RequestInit,
  ) => Promise<Response>;

  private constructor(options: ConfluenceCollatorFactoryOptions) {
    this.type = options.type ?? 'confluence';
    this.baseUrl = options.baseUrl;
    this.auth = options.auth;
    this.token = options.token;
    this.email = options.email;
    this.username = options.username;
    this.password = options.password;
    this.spaces = options.spaces;
    this.query = options.query;
    this.logger = options.logger.child({ documentType: this.type });

    if (options.maxRequestsPerSecond) {
      const throttle = pThrottle({
        limit: options.maxRequestsPerSecond,
        interval: 1000,
      });
      this.fetch = throttle(async (url: RequestInfo, init?: RequestInit) => {
        const response = await fetch(url, init);
        return response;
      });
    } else {
      this.fetch = fetch;
    }
  }

  static fromConfig(
    config: Config,
    options: ConfluenceCollatorFactoryOptions,
    instanceKey = 'default',
    type = 'confluence',
  ) {
    // Support both single-instance config (confluence: { baseUrl: ... })
    // and multi-instance config (confluence: { default: { baseUrl: ... }, other: { ... } }).
    const rootConf = config.getConfig('confluence');
    let conf: Config;
    if (rootConf.has(instanceKey)) {
      conf = rootConf.getConfig(instanceKey);
    } else if (rootConf.has('baseUrl')) {
      // single-instance shape (deprecated), use rootConf directly
      conf = rootConf;
    } else {
      // Neither the named instance nor a single-instance config exists -> will throw below when trying to read required values
      conf = rootConf.getConfig(instanceKey);
    }

    const baseUrl = conf.getString('baseUrl');
    const auth = conf.getOptionalString('auth.type') ?? 'bearer';
    const token = conf.getOptionalString('auth.token');
    const email = conf.getOptionalString('auth.email');
    const username = conf.getOptionalString('auth.username');
    const password = conf.getOptionalString('auth.password');
    const spaces = conf.getOptionalStringArray('spaces') ?? [];
    const query = conf.getOptionalString('query') ?? '';

    if ((auth === 'basic' || auth === 'bearer') && !token) {
      throw new Error(
        `No token provided for the configured '${auth}' auth method`,
      );
    }

    if (auth === 'basic' && !email) {
      throw new Error(
        `No email provided for the configured '${auth}' auth method`,
      );
    }

    if (auth === 'userpass' && (!username || !password)) {
      throw new Error(
        `No username/password provided for the configured '${auth}' auth method`,
      );
    }

    return new ConfluenceCollatorFactory({
      ...options,
      baseUrl,
      auth,
      token,
      email,
      username,
      password,
      spaces,
      query,
      maxRequestsPerSecond: conf.getOptionalNumber('maxRequestsPerSecond'),
      type,
    });
  }
  async getCollator() {
    return Readable.from(this.execute());
  }

  async *execute(): AsyncGenerator<IndexableConfluenceDocument> {
    const query = await this.getConfluenceQuery();

    let indexed = 0;
    let failed = 0;
    let firstError: unknown;

    for await (const document of this.getDocuments(query)) {
      let indexable: IndexableConfluenceDocument | undefined;
      try {
        indexable = this.toIndexableDocument(document);
      } catch (err) {
        failed++;
        firstError ??= err;
        this.logger.warn(
          `error while indexing document "${document.id}": ${err}`,
        );
      }
      if (indexable) {
        indexed++;
        yield indexable;
      }
    }

    // Fail the run rather than silently producing an empty index, so the
    // scheduler reports the problem.
    if (failed > 0 && indexed === 0) {
      throw new Error(
        `Failed to index all ${failed} Confluence documents found by the search; first error: ${firstError}`,
      );
    }
  }

  private async getSpacesConfig(): Promise<string[]> {
    const spaceList: string[] = [];
    if (this.spaces?.length === 0) {
      return spaceList;
    }
    return this.spaces || [];
  }

  private async getConfluenceQuery(): Promise<string> {
    const spaceList = await this.getSpacesConfig();
    const spaceQuery =
      spaceList.length > 0
        ? spaceList.map(s => `space="${s}"`).join(' or ')
        : '';
    const additionalQuery = this.query?.trim() ?? '';

    let query = '';
    if (spaceQuery && additionalQuery) {
      query = `(${spaceQuery}) and (${additionalQuery})`;
    } else if (spaceQuery) {
      query = spaceQuery;
    } else if (additionalQuery) {
      query = additionalQuery;
    }
    // If no query is provided, default to fetching all pages, blogposts, comments and attachments (which encompasses all content)
    // https://developer.atlassian.com/server/confluence/advanced-searching-using-cql/#type
    if (query === '') {
      this.logger.info(
        `No confluence query nor spaces provided via config, so will index all pages, blogposts, comments and attachments`,
      );
      query = 'type IN (page, blogpost, comment, attachment)';
    }
    return query;
  }

  // Documents are read with their content directly from the CQL search API,
  // as the per-document content API has been removed from Confluence Cloud.
  private async *getDocuments(
    query: string,
  ): AsyncGenerator<ConfluenceDocument> {
    this.logger.info(`Exploring documents using query: ${query}`);

    let requestUrl: string | undefined = `${
      this.baseUrl
    }/rest/api/content/search?limit=1000&status=current&expand=${SEARCH_EXPAND}&cql=${encodeURIComponent(
      query,
    )}`;
    while (requestUrl) {
      const data: ConfluenceDocumentList<ConfluenceDocument> = await this.get<
        ConfluenceDocumentList<ConfluenceDocument>
      >(requestUrl);
      if (!data.results) {
        break;
      }

      const base = data._links?.base;
      for (const result of data.results) {
        yield {
          ...result,
          _links: { ...result._links, base: result._links?.base ?? base },
        };
      }

      requestUrl = data._links?.next
        ? withExpand(`${this.baseUrl}${data._links.next}`, SEARCH_EXPAND)
        : undefined;
    }
  }

  private toIndexableDocument(
    data: ConfluenceDocument,
  ): IndexableConfluenceDocument | undefined {
    if (!data.status || data.status !== 'current') {
      return undefined;
    }

    const base = data._links.base ?? this.baseUrl;

    const ancestors: IndexableAncestorRef[] = [
      {
        title: data.space.name,
        location: `${base}${data.space._links.webui}`,
      },
    ];

    (data.ancestors ?? []).forEach(ancestor => {
      ancestors.push({
        title: ancestor.title,
        location: `${base}${ancestor._links.webui}`,
      });
    });

    return {
      title: data.title,
      text: this.stripHtml(data.body.storage.value),
      location: `${base}${data._links.webui}`,
      spaceKey: data.space.key,
      spaceName: data.space.name,
      ancestors: ancestors,
      lastModifiedBy: data.version.by.publicName ?? data.version.by.displayName,
      lastModified: data.version.when,
      lastModifiedFriendly: data.version.friendlyWhen,
    };
  }

  private stripHtml(input: string): string {
    // A single pass drops everything from '<' to the next '>'. The storage
    // format escapes '<' in text, so any '<' found here starts markup, while
    // a '>' outside a tag is literal text and is kept.
    let text = '';
    let inTag = false;
    for (const char of input) {
      if (char === '<') {
        inTag = true;
      } else if (char === '>' && inTag) {
        inTag = false;
      } else if (!inTag) {
        text += char;
      }
    }
    return text;
  }

  private getAuthorizationHeader(): string {
    switch (this.auth) {
      case 'bearer':
        return `Bearer ${this.token}`;
      case 'basic': {
        const buffer = Buffer.from(`${this.email}:${this.token}`, 'utf8');
        return `Basic ${buffer.toString('base64')}`;
      }
      case 'userpass': {
        const buffer = Buffer.from(`${this.username}:${this.password}`, 'utf8');
        return `Basic ${buffer.toString('base64')}`;
      }
      default:
        throw new Error(`Unknown auth method '${this.auth}' provided`);
    }
  }

  private async get<T = any>(requestUrl: string): Promise<T> {
    const res = await this.fetch(requestUrl, {
      method: 'get',
      headers: {
        Authorization: this.getAuthorizationHeader(),
      },
    });

    if (!res.ok) {
      this.logger.warn(
        `non-ok response from confluence: "${requestUrl}", status: "${
          res.status
        }", "${await res.text()}"`,
      );

      throw new Error(`Request failed with ${res.status} ${res.statusText}`);
    }
    return await res.json();
  }
}
