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
import { LoggerService } from '@backstage/backend-plugin-api';

import axios from 'axios';

/**
 * @param host
 * @param authToken
 * @param logger
 * @param hostType
 */
export class JiraApiService {
  constructor(
    private host: string,
    private authToken: string,
    private logger: LoggerService,
    private hostType: string = 'SERVER',
  ) {}

  createJiraTicket = async (options: {
    projectKey: string;
    summary: string;
    description: string;
    tag: string;
    feedbackType: string;
    reporter?: string;
    jiraComponent?: string;
  }): Promise<any> => {
    const {
      projectKey,
      summary,
      description,
      tag,
      feedbackType,
      reporter,
      jiraComponent,
    } = options;
    const requestBody = {
      fields: {
        ...(reporter && {
          reporter:
            this.hostType === 'SERVER' ? { name: reporter } : { id: reporter },
        }),
        project: {
          key: projectKey,
        },
        summary: summary,
        description: description,
        labels: [
          'reported-by-backstage',
          tag.toLowerCase().split(' ').join('-'),
        ],
        issuetype: {
          name: feedbackType === 'BUG' ? 'Bug' : 'Task',
        },
        ...(jiraComponent && {
          components: [
            {
              name: jiraComponent,
            },
          ],
        }),
      },
    };
    try {
      const resp = await axios.post(
        `${this.host}/rest/api/latest/issue`,
        requestBody,
        {
          headers: {
            Authorization: this.authToken,
            'Content-Type': 'application/json',
          },
        },
      );
      return resp.data;
    } catch (err: any) {
      if (axios.isAxiosError(err)) {
        this.logger.error(
          `Status: ${err.response?.status}, Response: ${JSON.stringify(
            err.response?.data,
            null,
            2,
          )}`,
        );
      } else {
        this.logger.error(String(err));
      }

      return {};
    }
  };

  getJiraUsernameByEmail = async (
    reporterEmail: string,
  ): Promise<string | undefined> => {
    const resp = await axios.get(
      `${this.host}/rest/api/latest/user/search?${
        this.hostType === 'SERVER' ? 'username' : 'query'
      }=${reporterEmail}`,
      {
        headers: {
          Authorization: this.authToken,
          'Content-Type': 'application/json',
        },
      },
    );
    const data = resp.data;
    if (data.length === 0) return undefined;
    return this.hostType === 'SERVER' ? data[0].name : data[0].accountId;
  };

  getTicketDetails = async (
    ticketId: string,
  ): Promise<{
    status: string;
    assignee: string | null;
    avatarUrl: string | null;
  }> => {
    const resp = await axios.get(
      `${this.host}/rest/api/latest/issue/${encodeURIComponent(ticketId)}`,
      {
        headers: {
          Authorization: this.authToken,
        },
        params: { fields: 'status,assignee' },
      },
    );
    return {
      status: resp.data.fields.status.name,
      assignee: resp.data.fields.assignee?.displayName ?? null,
      avatarUrl: resp.data.fields.assignee?.avatarUrls?.['48x48'] ?? null,
    };
  };
}
