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
import { z } from 'zod';
import { TechRadarLoaderResponseParser } from './schema';
import {
  RadarEntry,
  RadarEntryLink,
  RadarEntrySnapshot,
  MovedState,
  RadarRing,
} from './model';

/**
 * Accepted source-document dialects:
 * 1. The upstream Tech Radar loader response (quadrants/rings/entries with
 *    timelines; entry `moved` uses MovedState or its string forms)
 * 2. The Zalando-derived community format (entries keyed by timeline with
 *    `ringId`, string `moved`, `links` instead of `url`)
 * 3. The Spotify internal radar manifest (path-keyed entry map)
 *
 * All dialects are validated onto the upstream loader-response shape, so the
 * frontend consumes exactly one model regardless of where data came from.
 */
import { TechRadarLoaderResponse } from './model';

/** Identifying fields of the radar a document is parsed for. @public */
export type DefinitionLike = {
  id: string;
  title: string;
  description?: string;
};

/** Upstream (loader response) dialect: already the target shape. */
const upstreamShape = TechRadarLoaderResponseParser;

const communityTimelineSchema = z.object({
  moved: z
    .union([
      z.literal(-1),
      z.literal(0),
      z.literal(1),
      z.literal('up'),
      z.literal('down'),
      z.string(),
      z.number(),
      z.null(),
    ])
    .optional()
    .transform(value => {
      if (value === undefined || value === null) {
        return MovedState.NoChange;
      }
      if (typeof value === 'number') {
        return (Math.sign(value) as MovedState) || MovedState.NoChange;
      }
      const word = value.toLowerCase();
      if (word === 'up') {
        return MovedState.Up;
      }
      if (word === 'down') {
        return MovedState.Down;
      }
      const numeric = Number(value);
      if (Number.isNaN(numeric)) {
        return MovedState.NoChange;
      }
      return (Math.sign(numeric) as MovedState) || MovedState.NoChange;
    }),
  ringId: z.string(),
  date: z.string().refine(value => !Number.isNaN(Date.parse(value)), {
    message: 'Timeline dates must be parseable by Date.parse',
  }),
  description: z.string().optional(),
});

const communityEntrySchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().optional(),
  key: z.string().optional(),
  url: z.string().optional(),
  links: z
    .array(
      z.object({ url: z.string().optional(), title: z.string().optional() }),
    )
    .optional(),
  quadrant: z.string(),
  disciplines: z.array(z.string()).optional(),
  timeline: z.array(communityTimelineSchema).min(1),
});

const communityRadarSchema = z.object({
  title: z.string().optional(),
  description: z.string().optional(),
  quadrants: z
    .array(z.object({ id: z.string(), name: z.string() }))
    .length(4, 'A radar must have exactly four quadrants'),
  rings: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        color: z.string(),
        description: z.string().optional(),
      }),
    )
    .min(1),
  entries: z.array(communityEntrySchema),
});

const internalEntrySchema = z.object({
  id: z.string(),
  category: z.string(),
  lifecycle: z.string(),
  title: z.string(),
  vendor: z.string().optional(),
  url: z.string().optional(),
  goldenTech: z.boolean().optional(),
  ordinal: z.number().optional(),
  discipline: z.array(z.string()).optional(),
});

const internalManifestSchema = z.record(z.string(), internalEntrySchema);

const INTERNAL_QUADRANTS: { id: string; name: string }[] = [
  { id: 'languages', name: 'Languages' },
  { id: 'techniques', name: 'Techniques' },
  { id: 'frameworks', name: 'Frameworks' },
  { id: 'infrastructure', name: 'Infrastructure' },
];

const INTERNAL_RINGS: RadarRing[] = [
  { id: 'use', name: 'Use', color: '#1db954' },
  { id: 'trial', name: 'Trial', color: '#2e77d0' },
  { id: 'assess', name: 'Assess', color: '#ff6437' },
  { id: 'hold', name: 'Hold', color: '#cd1a2b' },
];

function entryLinks(
  url: string | undefined,
  links: { url?: string; title?: string }[] | undefined,
): RadarEntryLink[] | undefined {
  if (links?.length) {
    return links
      .filter((link): link is { url: string; title?: string } =>
        Boolean(link.url),
      )
      .map(link => ({ url: link.url, title: link.title ?? 'Learn more' }));
  }
  return url ? [{ url, title: 'Learn more' }] : undefined;
}

function fromCommunity(
  document: z.infer<typeof communityRadarSchema>,
): TechRadarLoaderResponse {
  const entries: RadarEntry[] = document.entries.map(entry => {
    const timeline = [...entry.timeline].sort(
      (a, b) => Date.parse(a.date) - Date.parse(b.date),
    );
    return {
      key: entry.key || entry.id,
      id: entry.id,
      title: entry.title,
      description: entry.description,
      quadrant: entry.quadrant,
      links: entryLinks(entry.url, entry.links),
      timeline: timeline.map(snapshot => ({
        date: new Date(snapshot.date),
        ringId: snapshot.ringId,
        description: snapshot.description,
        moved: snapshot.moved,
      })),
    };
  });

  return {
    quadrants: document.quadrants,
    rings: document.rings,
    entries,
  };
}

function fromInternalManifest(
  manifest: z.infer<typeof internalManifestSchema>,
): TechRadarLoaderResponse {
  const entries: RadarEntry[] = Object.entries(manifest).map(
    ([path, entry]) => {
      const links: RadarEntryLink[] | undefined = entry.url
        ? [{ url: entry.url, title: 'Learn more' }]
        : undefined;
      const snapshot: RadarEntrySnapshot = {
        date: new Date(),
        ringId: entry.lifecycle.toLowerCase(),
        moved: MovedState.NoChange,
      };
      return {
        key: path,
        id: entry.id,
        title: entry.title,
        quadrant: entry.category,
        timeline: [snapshot],
        url: entry.url,
        links,
      };
    },
  );

  return {
    quadrants: INTERNAL_QUADRANTS,
    rings: INTERNAL_RINGS,
    entries,
  };
}

/**
 * Parses a radar source document in any supported dialect onto the upstream
 * loader-response model. The definition supplies the display title when the
 * document does not carry one.
 *
 * @public
 */
export function parseRadarDocument(
  definition: DefinitionLike,
  json: unknown,
): TechRadarLoaderResponse {
  const upstream = upstreamShape.safeParse(json);
  if (upstream.success) {
    return upstream.data;
  }

  const community = communityRadarSchema.safeParse(json);
  if (community.success) {
    return fromCommunity(community.data);
  }

  const internal = internalManifestSchema.safeParse(json);
  if (internal.success) {
    return fromInternalManifest(internal.data);
  }

  // Surface the first failure of each dialect so operators can see why their
  // document was rejected without a round-trip per guess.
  const describe = (
    label: string,
    result:
      | { success: true }
      | { success: false; error: { issues: z.ZodIssue[] } },
  ) => {
    if (result.success) {
      return `${label}: matched`;
    }
    const issue = result.error.issues[0];
    return `${label}: ${issue.path.join('.') || '(root)'} ${issue.message}`;
  };
  throw new Error(
    `Radar "${
      definition.id
    }" data does not match any supported format (${describe(
      'upstream',
      upstream,
    )}; ${describe('community', community)}; ${describe(
      'internal manifest',
      internal,
    )})`,
  );
}
