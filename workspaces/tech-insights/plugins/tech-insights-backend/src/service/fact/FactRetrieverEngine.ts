/*
 * Copyright 2021 The Backstage Authors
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
  FactLifecycle,
  FactRetriever,
  FactRetrieverContext,
  FactRetrieverRegistration,
  FactRetrieverRegistry,
  TechInsightFact,
  TechInsightsStore,
} from '@backstage-community/plugin-tech-insights-node';
import { Duration } from 'luxon';
import { LoggerService, SchedulerService } from '@backstage/backend-plugin-api';
import { CompoundEntityRef } from '@backstage/catalog-model';
import { InputError, SerializedError, serializeError } from '@backstage/errors';
import { scopeEntityFilter } from './scopeEntityFilter';

function randomDailyCron() {
  const rand = (min: number, max: number) =>
    Math.floor(Math.random() * (max - min + 1) + min);
  return `${rand(0, 59)} ${rand(0, 23)} * * *`;
}

function duration(startTimestamp: [number, number]): string {
  const delta = process.hrtime(startTimestamp);
  const seconds = delta[0] + delta[1] / 1e9;
  return `${seconds.toFixed(1)}s`;
}

/**
 * @public
 *
 * Outcome of refreshing the facts of a list of entities.
 */
export type EntityFactsRefreshResult = {
  /** One entry per fact retriever that applies to at least one of the entities */
  results: {
    factRetrieverId: string;
    /** Number of entities the fact retriever stored facts for */
    facts: number;
    /** Set if retrieving or storing the facts failed, for all of the entities */
    error?: SerializedError;
  }[];
};

/**
 * @public
 *
 * FactRetrieverEngine responsible scheduling and running fact retrieval tasks.
 */
export abstract class FactRetrieverEngine {
  /**
   * Schedules fact retriever run cycles based on configuration provided in the registration.
   *
   * Default implementation uses SchedulerService to handle scheduling. This function can be called multiple
   * times, where initial calls schedule the tasks and subsequent invocations update the schedules.
   */
  abstract schedule(): Promise<void>;

  /**
   * Schedules single fact retriever run cycles based on configuration provided in the registration.
   *
   * Default implementation defers to scheduling all jobs
   */
  async scheduleJob(_: string): Promise<void> {
    return await this.schedule();
  }

  /**
   * Provides possibility to manually run a fact retriever job and construct fact data
   *
   * @param ref - Reference to the task name stored in the executor database. By convention this is the fact retriever id
   */
  abstract triggerJob(ref: string): Promise<void>;

  /**
   * Exposes fact retriever job configuration information about previous and next runs and schedule
   *
   * @param ref - Reference to the task name stored in the executor database. By convention this is the fact retriever id
   */
  abstract getJobRegistration(ref: string): Promise<FactRetrieverRegistration>;

  /**
   * Runs fact retrievers for the given entities right away, outside of their schedule.
   *
   * Each fact retriever runs once, with its entity filter narrowed to the given entities.
   * Fact retrievers whose entity filter cannot match any of the entities are skipped.
   *
   * @param options - The entities to refresh facts for, and optionally the IDs of the fact retrievers to run.
   * Runs all registered fact retrievers if no IDs are given.
   */
  refreshEntityFacts?(options: {
    entityRefs: CompoundEntityRef[];
    factRetrieverIds?: string[];
  }): Promise<EntityFactsRefreshResult>;
}

export class DefaultFactRetrieverEngine implements FactRetrieverEngine {
  private constructor(
    private readonly repository: TechInsightsStore,
    private readonly factRetrieverRegistry: FactRetrieverRegistry,
    private readonly factRetrieverContext: FactRetrieverContext,
    private readonly logger: LoggerService,
    private readonly scheduler: SchedulerService,
    private readonly defaultCadence?: string,
    private readonly defaultTimeout?: Duration,
    private readonly defaultInitialDelay?: Duration,
  ) {}

  static async create(options: {
    repository: TechInsightsStore;
    factRetrieverRegistry: FactRetrieverRegistry;
    factRetrieverContext: FactRetrieverContext;
    scheduler: SchedulerService;
    defaultCadence?: string;
    defaultTimeout?: Duration;
    defaultInitialDelay?: Duration;
  }) {
    const {
      repository,
      factRetrieverRegistry,
      factRetrieverContext,
      scheduler,
      defaultCadence,
      defaultTimeout,
      defaultInitialDelay,
    } = options;

    const retrievers = await factRetrieverRegistry.listRetrievers();
    await Promise.all(retrievers.map(it => repository.insertFactSchema(it)));

    return new DefaultFactRetrieverEngine(
      repository,
      factRetrieverRegistry,
      factRetrieverContext,
      factRetrieverContext.logger,
      scheduler,
      defaultCadence,
      defaultTimeout,
      defaultInitialDelay,
    );
  }

  private async scheduleRegistration(registration: FactRetrieverRegistration) {
    const { factRetriever, cadence, lifecycle, timeout, initialDelay } =
      registration;
    const cronExpression = cadence || this.defaultCadence || randomDailyCron();
    const timeLimit =
      timeout || this.defaultTimeout || Duration.fromObject({ minutes: 5 });
    const initialDelaySetting =
      initialDelay ||
      this.defaultInitialDelay ||
      Duration.fromObject({ seconds: 5 });

    await this.scheduler.scheduleTask({
      id: factRetriever.id,
      frequency: { cron: cronExpression },
      fn: this.createFactRetrieverHandler(factRetriever, lifecycle),
      timeout: timeLimit,
      // We add a delay in order to prevent errors due to the
      // fact that the backend is not yet online in a cold-start scenario
      initialDelay: initialDelaySetting,
    });
  }

  async scheduleJob(ref: string): Promise<void> {
    const registration = await this.factRetrieverRegistry.get(ref);
    return this.scheduleRegistration(registration);
  }

  async schedule() {
    const registrations = await this.factRetrieverRegistry.listRegistrations();
    const newRegs: string[] = [];

    await Promise.all(
      registrations.map(async registration => {
        try {
          await this.scheduleRegistration(registration);
          newRegs.push(registration.factRetriever.id);
        } catch (e) {
          this.logger.warn(
            `Failed to schedule fact retriever ${registration.factRetriever.id}, ${e}`,
          );
        }
      }),
    );

    this.logger.info(
      `Scheduled ${newRegs.length}/${registrations.length} fact retrievers into the tech-insights engine`,
    );
  }

  getJobRegistration(ref: string): Promise<FactRetrieverRegistration> {
    return this.factRetrieverRegistry.get(ref);
  }

  async triggerJob(ref: string): Promise<void> {
    await this.scheduler.triggerTask(ref);
  }

  async refreshEntityFacts(options: {
    entityRefs: CompoundEntityRef[];
    factRetrieverIds?: string[];
  }): Promise<EntityFactsRefreshResult> {
    const { entityRefs, factRetrieverIds } = options;
    const registrations = await this.factRetrieverRegistry.listRegistrations();

    const unknownIds = (factRetrieverIds ?? []).filter(
      id => !registrations.some(it => it.factRetriever.id === id),
    );
    if (unknownIds.length > 0) {
      throw new InputError(`Unknown fact retrievers: ${unknownIds.join(', ')}`);
    }

    const runs = registrations
      .filter(
        it =>
          !factRetrieverIds || factRetrieverIds.includes(it.factRetriever.id),
      )
      .flatMap(({ factRetriever, lifecycle }) => {
        const entityFilter = scopeEntityFilter(
          factRetriever.entityFilter,
          entityRefs,
        );
        return entityFilter
          ? [this.retrieveFacts(factRetriever, entityFilter, lifecycle)]
          : [];
      });

    const results = await Promise.all(runs);
    return {
      results: results.map(({ factRetrieverId, facts, error }) => ({
        factRetrieverId,
        facts,
        ...(error && { error: serializeError(error) }),
      })),
    };
  }

  private createFactRetrieverHandler(
    factRetriever: FactRetriever,
    lifecycle?: FactLifecycle,
  ) {
    return async (signal: AbortSignal) => {
      await this.retrieveFacts(
        factRetriever,
        factRetriever.entityFilter,
        lifecycle,
        signal,
      );
    };
  }

  /**
   * Runs a fact retriever and stores its facts. Never throws: failures are
   * logged and returned, so one failing retriever cannot stop the others.
   */
  private async retrieveFacts(
    factRetriever: FactRetriever,
    entityFilter: FactRetriever['entityFilter'],
    lifecycle?: FactLifecycle,
    signal?: AbortSignal,
  ): Promise<{ factRetrieverId: string; facts: number; error?: Error }> {
    const startTimestamp = process.hrtime();
    this.logger.info(`Retrieving facts for fact retriever ${factRetriever.id}`);

    let facts: TechInsightFact[] = [];
    let error: Error | undefined;
    try {
      facts = await factRetriever.handler({
        ...this.factRetrieverContext,
        logger: this.logger.child({ factRetrieverId: factRetriever.id }),
        entityFilter,
        signal,
      });
      this.logger.debug(
        `Retrieved ${facts.length} facts for fact retriever ${
          factRetriever.id
        } in ${duration(startTimestamp)}`,
      );
    } catch (e) {
      error = toError(e);
      this.logger.error(
        `Failed to retrieve facts for retriever ${factRetriever.id}`,
        error,
      );
    }

    try {
      await this.repository.insertFacts({
        id: factRetriever.id,
        facts,
        lifecycle,
      });
      this.logger.info(
        `Stored ${facts.length} facts for fact retriever ${
          factRetriever.id
        } in ${duration(startTimestamp)}`,
      );
    } catch (e) {
      error ??= toError(e);
      this.logger.warn(
        `Failed to insert facts for fact retriever ${factRetriever.id}`,
        toError(e),
      );
      return { factRetrieverId: factRetriever.id, facts: 0, error };
    }

    return { factRetrieverId: factRetriever.id, facts: facts.length, error };
  }
}

function toError(e: unknown): Error {
  return e instanceof Error ? e : new Error(String(e));
}
