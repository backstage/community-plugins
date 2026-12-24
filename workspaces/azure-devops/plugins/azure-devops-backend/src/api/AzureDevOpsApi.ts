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
  Build,
  BuildDefinitionReference,
  BuildLog,
} from 'azure-devops-node-api/interfaces/BuildInterfaces';
import {
  BuildRun,
  DashboardPullRequest,
  GitTag,
  Policy,
  Project,
  PullRequest,
  PullRequestOptions,
  Team,
  TeamMember,
} from '@backstage-community/plugin-azure-devops-common';
import {
  GitPullRequest,
  GitPullRequestSearchCriteria,
  GitRef,
  GitRepository,
} from 'azure-devops-node-api/interfaces/GitInterfaces';
import {
  buildEncodedUrl,
  convertDashboardPullRequest,
  convertPolicy,
  getArtifactId,
  replaceReadme,
} from '../utils';

import { TeamMember as AdoTeamMember } from 'azure-devops-node-api/interfaces/common/VSSInterfaces';
import { PolicyEvaluationRecord } from 'azure-devops-node-api/interfaces/PolicyInterfaces';
import { getHandlerFromToken, WebApi } from 'azure-devops-node-api';
import {
  TeamProjectReference,
  WebApiTeam,
} from 'azure-devops-node-api/interfaces/CoreInterfaces';
import { UrlReaderService } from '@backstage/backend-plugin-api';
import { Config } from '@backstage/config';
import { isError, NotFoundError } from '@backstage/errors';
import {
  AzureDevOpsCredentialsProvider,
  DefaultAzureDevOpsCredentialsProvider,
  ScmIntegrations,
} from '@backstage/integration';
import { mappedBuildRun, mappedGitTag, mappedPullRequest } from './mappers';
import { LoggerService } from '@backstage/backend-plugin-api';

/** @internal */
export class AzureDevOpsApi {
  private readonly logger: LoggerService;
  private readonly urlReader: UrlReaderService;
  private readonly config: Config;
  private readonly credentialsProvider: AzureDevOpsCredentialsProvider;

  private constructor(
    logger: LoggerService,
    urlReader: UrlReaderService,
    config: Config,
    credentialsProvider: AzureDevOpsCredentialsProvider,
  ) {
    this.logger = logger;
    this.urlReader = urlReader;
    this.config = config;
    this.credentialsProvider = credentialsProvider;
  }

  static fromConfig(
    config: Config,
    options: { logger: LoggerService; urlReader: UrlReaderService },
  ) {
    const scmIntegrations = ScmIntegrations.fromConfig(config);
    const credentialsProvider =
      DefaultAzureDevOpsCredentialsProvider.fromIntegrations(scmIntegrations);
    return new AzureDevOpsApi(
      options.logger,
      options.urlReader,
      config,
      credentialsProvider,
    );
  }

  private async getWebApi(host?: string, org?: string): Promise<WebApi> {
    // If no host or org is provided we fall back to the values from the `azureDevOps` config section
    // these may have been setup in the `integrations.azure` config section
    // which is why use them here and not just falling back on them entirely
    const validHost = host ?? this.config.getOptionalString('azureDevOps.host');
    const validOrg =
      org ?? this.config.getOptionalString('azureDevOps.organization');

    if (!validHost || !validOrg) {
      throw new Error(
        "No 'host' or 'org' provided in annotations or configuration, unable to retrieve needed credentials",
      );
    }

    const url = `https://${validHost}/${encodeURIComponent(validOrg)}`;
    const credentials = await this.credentialsProvider.getCredentials({
      url,
    });

    if (!credentials) {
      throw new Error(
        `No credentials found in 'integrations.azure' for host '${validHost}', unable to proceed`,
      );
    }

    const authHandler = getHandlerFromToken(credentials.token);
    const webApi = new WebApi(url, authHandler);
    return webApi;
  }

  public async getProjects(host?: string, org?: string): Promise<Project[]> {
    const webApi = await this.getWebApi(host, org);
    const client = await webApi.getCoreApi();
    const projectList: TeamProjectReference[] = await client.getProjects();

    const projects: Project[] = projectList.map(project => ({
      id: project.id,
      name: project.name,
      description: project.description,
    }));

    return projects.sort((a, b) =>
      a.name && b.name ? a.name.localeCompare(b.name) : 0,
    );
  }

  public async getGitRepository(
    projectName: string,
    repoName: string,
    host?: string,
    org?: string,
  ): Promise<GitRepository> {
    this.logger?.debug(
      `Calling Azure DevOps REST API, getting Repository ${repoName} for Project ${projectName}`,
    );

    const webApi = await this.getWebApi(host, org);
    const client = await webApi.getGitApi();
    return client.getRepository(repoName, projectName);
  }

  /**
   * Resolves build definition names, which Azure DevOps treats as patterns
   * (e.g. `service-*`), to the IDs of the matching definitions.
   */
  public async getBuildDefinitionIds(
    projectName: string,
    definitionNames: string[],
    host?: string,
    org?: string,
  ): Promise<number[]> {
    const buildDefinitions = (
      await Promise.all(
        definitionNames.map(name =>
          this.getBuildDefinitions(projectName, name, host, org),
        ),
      )
    ).flat();
    return buildDefinitions
      .map(bd => bd.id)
      .filter((id): id is number => Boolean(id));
  }

  public async getBuildList(
    projectName: string,
    repoId: string,
    top: number,
    host?: string,
    org?: string,
    definitionNames?: string[],
  ): Promise<Build[]> {
    this.logger?.debug(
      `Calling Azure DevOps REST API, getting up to ${top} Builds for Repository Id ${repoId} for Project ${projectName}`,
    );

    let definitions: number[] | undefined;
    if (definitionNames && definitionNames.length > 0) {
      definitions = await this.getBuildDefinitionIds(
        projectName,
        definitionNames,
        host,
        org,
      );
      if (definitions.length === 0) {
        return [];
      }
    }

    const webApi = await this.getWebApi(host, org);
    const client = await webApi.getBuildApi();
    return client.getBuilds(
      projectName,
      definitions,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      top,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      repoId,
      'TfsGit',
    );
  }

  public async getGitTags(
    projectName: string,
    repoName: string,
    host?: string,
    org?: string,
  ): Promise<GitTag[]> {
    this.logger?.debug(
      `Calling Azure DevOps REST API, getting Git Tags for Repository ${repoName} for Project ${projectName}`,
    );

    const gitRepository = await this.getGitRepository(
      projectName,
      repoName,
      host,
      org,
    );
    if (!gitRepository) {
      throw new Error(
        `No repository found for Project "${projectName}" with Repository "${repoName}" on host "${host}" under organization "${org}".`,
      );
    }
    const webApi = await this.getWebApi(host, org);
    const client = await webApi.getGitApi();
    const tagRefs: GitRef[] = await client.getRefs(
      gitRepository.id as string,
      projectName,
      'tags',
      false,
      false,
      false,
      false,
      true,
    );
    const linkBaseUrl = `${webApi.serverUrl}/${encodeURIComponent(
      projectName,
    )}/_git/${encodeURIComponent(repoName)}?version=GT`;
    const commitBaseUrl = `${webApi.serverUrl}/${encodeURIComponent(
      projectName,
    )}/_git/${encodeURIComponent(repoName)}/commit`;
    const gitTags: GitTag[] = tagRefs.map(tagRef => {
      return mappedGitTag(tagRef, linkBaseUrl, commitBaseUrl);
    });

    return gitTags;
  }

  public async getPullRequests(
    projectName: string,
    repoName: string,
    options: PullRequestOptions,
    host?: string,
    org?: string,
  ): Promise<PullRequest[]> {
    this.logger?.debug(
      `Calling Azure DevOps REST API, getting up to ${options.top} Pull Requests for Repository ${repoName} for Project ${projectName}`,
    );

    const gitRepository = await this.getGitRepository(
      projectName,
      repoName,
      host,
      org,
    );
    if (!gitRepository) {
      throw new Error(
        `No repository found for Project "${projectName}" with Repository "${repoName}" on host "${host}" under organization "${org}".`,
      );
    }
    const webApi = await this.getWebApi(host, org);
    const client = await webApi.getGitApi();
    const searchCriteria: GitPullRequestSearchCriteria = {
      status: options.status,
    };
    const gitPullRequests = await client.getPullRequests(
      gitRepository.id as string,
      searchCriteria,
      projectName,
      undefined,
      undefined,
      options.top,
    );
    const linkBaseUrl = `${webApi.serverUrl}/${encodeURIComponent(
      projectName,
    )}/_git/${encodeURIComponent(repoName)}/pullrequest`;
    const pullRequests: PullRequest[] = gitPullRequests.map(gitPullRequest => {
      return mappedPullRequest(gitPullRequest, linkBaseUrl);
    });

    return pullRequests;
  }

  public async getDashboardPullRequests(
    projectName: string,
    options: PullRequestOptions,
    host?: string,
    org?: string,
  ): Promise<DashboardPullRequest[]> {
    this.logger?.debug(
      `Getting dashboard pull requests for project '${projectName}'.`,
    );

    const webApi = await this.getWebApi(host, org);
    const client = await webApi.getGitApi();

    const searchCriteria: GitPullRequestSearchCriteria = {
      status: options.status,
    };

    const gitPullRequests: GitPullRequest[] | null =
      await client.getPullRequestsByProject(
        projectName,
        searchCriteria,
        undefined,
        undefined,
        options.top,
      );

    // Handle null response from Azure DevOps API (occurs when no PRs exist)
    const pullRequests = gitPullRequests ?? [];

    return Promise.all(
      pullRequests.map(async gitPullRequest => {
        const projectId = gitPullRequest.repository?.project?.id;
        const prId = gitPullRequest.pullRequestId;

        let policies: Policy[] | undefined;

        if (projectId && prId) {
          policies = await this.getPullRequestPolicies(
            projectName,
            projectId,
            prId,
            host,
            org,
          );
        }

        return convertDashboardPullRequest(
          gitPullRequest,
          webApi.serverUrl,
          policies,
        );
      }),
    );
  }

  private async getPullRequestPolicies(
    projectName: string,
    projectId: string,
    pullRequestId: number,
    host?: string,
    org?: string,
  ): Promise<Policy[]> {
    this.logger?.debug(
      `Getting pull request policies for pull request id '${pullRequestId}'.`,
    );

    const webApi = await this.getWebApi(host, org);
    const client = await webApi.getPolicyApi();

    const artifactId = getArtifactId(projectId, pullRequestId);

    const policyEvaluationRecords: PolicyEvaluationRecord[] =
      await client.getPolicyEvaluations(projectName, artifactId);

    if (!policyEvaluationRecords) {
      return [];
    }

    return policyEvaluationRecords
      .map(convertPolicy)
      .filter((policy): policy is Policy => Boolean(policy));
  }

  public async getAllTeams(options?: {
    limit?: number;
    host?: string;
    org?: string;
  }): Promise<Team[]> {
    this.logger?.debug('Getting all teams.');

    const webApi = await this.getWebApi(options?.host, options?.org);
    const client = await webApi.getCoreApi();

    const webApiTeams: WebApiTeam[] = await client.getAllTeams(
      undefined,
      options?.limit,
      undefined,
      undefined,
    );

    const teams: Team[] = webApiTeams.map(team => ({
      id: team.id,
      name: team.name,
      projectId: team.projectId,
      projectName: team.projectName,
    }));

    return teams.sort((a, b) =>
      a.name && b.name ? a.name.localeCompare(b.name) : 0,
    );
  }

  public async getTeamMembers(options: {
    projectId: string;
    teamId: string;
    host?: string;
    org?: string;
  }): Promise<TeamMember[] | undefined> {
    const { projectId, teamId, host, org } = options;
    this.logger?.debug(`Getting team member ids for team '${teamId}'.`);

    const webApi = await this.getWebApi(host, org);
    const client = await webApi.getCoreApi();

    const teamMembers: AdoTeamMember[] =
      await client.getTeamMembersWithExtendedProperties(projectId, teamId);

    return teamMembers.map(teamMember => ({
      id: teamMember.identity?.id,
      displayName: teamMember.identity?.displayName,
      uniqueName: teamMember.identity?.uniqueName,
    }));
  }

  private async getBuildDefinitions(
    projectName: string,
    definitionName: string,
    host?: string,
    org?: string,
  ): Promise<BuildDefinitionReference[]> {
    this.logger?.debug(
      `Calling Azure DevOps REST API, getting Build Definitions for ${definitionName} in Project ${projectName}`,
    );

    const webApi = await this.getWebApi(host, org);
    const client = await webApi.getBuildApi();
    return client.getDefinitions(projectName, definitionName);
  }

  public async getBuilds(
    projectName: string,
    top: number,
    repoId?: string,
    definitions?: number[],
    host?: string,
    org?: string,
  ): Promise<Build[]> {
    this.logger?.debug(
      `Calling Azure DevOps REST API, getting up to ${top} Builds for Repository Id ${repoId} for Project ${projectName}`,
    );

    const webApi = await this.getWebApi(host, org);
    const client = await webApi.getBuildApi();
    return client.getBuilds(
      projectName,
      definitions,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      top,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      repoId,
      repoId ? 'TfsGit' : undefined,
    );
  }

  public async getBuildRuns(
    projectName: string,
    top: number,
    repoName?: string,
    definitionName?: string,
    host?: string,
    org?: string,
  ) {
    let repoId: string | undefined;
    let definitions: number[] | undefined;

    if (repoName) {
      const gitRepository = await this.getGitRepository(
        projectName,
        repoName,
        host,
        org,
      );
      if (!gitRepository) {
        throw new Error(
          `No repository found for Project "${projectName}" with Repository "${repoName}" on host "${host}" under organization "${org}".`,
        );
      }
      repoId = gitRepository.id;
    }

    if (definitionName) {
      const buildDefinitions = await this.getBuildDefinitions(
        projectName,
        definitionName,
        host,
        org,
      );

      if (buildDefinitions.length === 0) {
        return [];
      }

      definitions = buildDefinitions
        .map(bd => bd.id)
        .filter((bd): bd is number => Boolean(bd));
    }

    const builds = await this.getBuilds(
      projectName,
      top,
      repoId,
      definitions,
      host,
      org,
    );

    const buildRuns: BuildRun[] = builds.map(mappedBuildRun);

    return buildRuns;
  }

  public async getReadme(
    host: string,
    org: string,
    project: string,
    repo: string,
    path: string,
    version?: string,
  ): Promise<{
    url: string;
    content: string;
  }> {
    const url = buildEncodedUrl(host, org, project, repo, path, version);
    const response = await this.urlReader.readUrl(url);
    const buffer = await response.buffer();
    const content = buffer.toString();

    if (!isFolderListing(content)) {
      return {
        url,
        content: await replaceReadme(
          this.urlReader,
          host,
          org,
          project,
          repo,
          content,
        ),
      };
    }

    // The path points at a folder, so fall back to the README.md it contains.
    const readmePath = `${path.replace(/\/+$/, '')}/README.md`;
    const readmeUrl = buildEncodedUrl(
      host,
      org,
      project,
      repo,
      readmePath,
      version,
    );
    const readmeContent = await this.readFileContent(readmeUrl);

    if (readmeContent === undefined || isFolderListing(readmeContent)) {
      throw new NotFoundError(
        `README path '${path}' is a folder; point 'dev.azure.com/readme-path' at a markdown file.`,
      );
    }

    return {
      url: readmeUrl,
      content: await replaceReadme(
        this.urlReader,
        host,
        org,
        project,
        repo,
        readmeContent,
      ),
    };
  }

  private async readFileContent(url: string): Promise<string | undefined> {
    try {
      const response = await this.urlReader.readUrl(url);
      return (await response.buffer()).toString();
    } catch (error) {
      if (isError(error) && error.name === 'NotFoundError') {
        return undefined;
      }
      throw error;
    }
  }

  public async getBuild(
    projectName: string,
    buildId: number,
    host?: string,
    org?: string,
  ): Promise<Build | undefined> {
    const webApi = await this.getWebApi(host, org);
    const client = await webApi.getBuildApi();
    return (await client.getBuild(projectName, buildId)) ?? undefined;
  }

  public async getBuildRunLog(
    project: string,
    buildId: number,
    host?: string,
    org?: string,
  ): Promise<string[]> {
    const webApi = await this.getWebApi(host, org);
    const client = await webApi.getBuildApi();

    // Get and sort logs by ID, ascending
    const logs: BuildLog[] =
      (await client.getBuildLogs(project, buildId)) ?? [];
    const sortedLogs: BuildLog[] = logs
      .filter(log => log.id !== undefined)
      .sort((a: BuildLog, b: BuildLog) => {
        return a.id! - b.id!;
      });

    // Fetch all log lines in parallel
    const logLines: Promise<string[]>[] = sortedLogs
      .filter(
        (log: BuildLog) => log.id !== undefined && log.lineCount !== undefined,
      )
      .map((log: BuildLog) =>
        client.getBuildLogLines(project, buildId, log.id!, 0, log.lineCount!),
      );

    // Wait for all requests to complete
    const results = await Promise.all(logLines);

    return results.flat();
  }
}

/**
 * Azure DevOps answers a request for a folder with a JSON listing of the folder
 * contents instead of failing, which would otherwise end up being rendered as if
 * it were the markdown of the README.
 */
function isFolderListing(content: string): boolean {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    return false;
  }

  if (typeof parsed !== 'object' || parsed === null) {
    return false;
  }

  const { count, value } = parsed as { count?: unknown; value?: unknown };

  if (typeof count !== 'number' || !Array.isArray(value)) {
    return false;
  }

  return value.every(entry => {
    if (typeof entry !== 'object' || entry === null) {
      return false;
    }
    const item = entry as Record<string, unknown>;
    return 'isFolder' in item || typeof item.path === 'string';
  });
}
