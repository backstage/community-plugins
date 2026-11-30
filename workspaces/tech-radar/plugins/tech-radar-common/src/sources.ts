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

/**
 * Where a radar gets its data from.
 *
 * @public
 */
export type RadarSource =
  | {
      type: 'url';
      /**
       * URL of a radar JSON document, read through the backend UrlReader so
       * the usual `backend.reading.allow` restrictions apply.
       */
      url: string;
    }
  | {
      type: 'inline';
      /**
       * Radar data defined directly in configuration.
       */
      radar: Record<string, unknown>;
    }
  | {
      type: 'techdocs';
      /**
       * Reference of the TechDocs-enabled entity, e.g. "component:default/tech-radar".
       */
      entityRef: string;
      /**
       * Path of the JSON document relative to the entity's docs root.
       */
      path: string;
    }
  | {
      type: 'catalog';
      /**
       * Reference of an entity that carries its radar location in the
       * "backstage.io/tech-radar" annotation.
       */
      entityRef: string;
    };

/** Supported source shapes for a radar definition. @public */
export const radarSourceSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('url'), url: z.string().min(1) }),
  z.object({
    type: z.literal('inline'),
    radar: z.record(z.string(), z.unknown()),
  }),
  z.object({
    type: z.literal('techdocs'),
    entityRef: z.string().min(1),
    path: z.string().min(1),
  }),
  z.object({ type: z.literal('catalog'), entityRef: z.string().min(1) }),
]);

/** Parser for {@link RadarDefinition}. @public */
export const radarDefinitionSchema = z.object({
  id: z
    .string()
    .min(1)
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      'Radar ids must be lowercase, digits and dashes',
    ),
  title: z.string().min(1),
  description: z.string().optional(),
  source: radarSourceSchema,
});

/** Parser for `techRadar.radars` configuration. @public */
export const techRadarConfigSchema = z.object({
  radars: z.array(radarDefinitionSchema),
});

/** A radar defined in app-config. @public */
export type RadarDefinition = z.infer<typeof radarDefinitionSchema>;
/** The parsed `techRadar` configuration. @public */
export type TechRadarConfig = z.infer<typeof techRadarConfigSchema>;

/** Annotation that points an entity at its radar data location. */
/** Annotation that points an entity at its radar data location. @public */
export const TECH_RADAR_ANNOTATION = 'backstage.io/tech-radar';
