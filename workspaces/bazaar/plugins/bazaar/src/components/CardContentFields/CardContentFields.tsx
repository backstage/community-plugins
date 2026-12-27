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

import { parseEntityRef } from '@backstage/catalog-model';
import { Avatar, Flex, Grid, Link, Text } from '@backstage/ui';
import { useRouteRef } from '@backstage/core-plugin-api';
import { entityRouteRef, EntityRefLink } from '@backstage/plugin-catalog-react';
import { AboutField } from './AboutField';
import { StatusTag } from '../StatusTag';
import { Member, BazaarProject } from '../../types';

type Props = {
  bazaarProject: BazaarProject;
  members: Member[];
  descriptionSize: '9' | '10';
  membersSize: '2' | '3';
  isMember: boolean;
};

const Responsible = ({ responsible }: { responsible: string }) => {
  try {
    parseEntityRef(responsible);
  } catch {
    return <Text>{responsible || ''}</Text>;
  }
  return (
    <Text>
      <EntityRefLink entityRef={responsible} />
    </Text>
  );
};

export const CardContentFields = ({
  bazaarProject,
  members,
  descriptionSize,
  membersSize,
  isMember,
}: Props) => {
  const catalogEntityRoute = useRouteRef(entityRouteRef);
  const currentPage = window.location.pathname;
  const isEntityPage = currentPage.includes('/catalog/');

  return (
    <Grid.Root columns="12" gap="4">
      <Grid.Item colSpan={descriptionSize}>
        <AboutField label="Description">
          {bazaarProject.description
            .split('\n')
            .map((str: string, i: number) => (
              <Text as="p" key={i}>
                {str}
              </Text>
            ))}
        </AboutField>
      </Grid.Item>

      <Grid.Item colSpan={membersSize}>
        <Flex justify="end">
          <AboutField label="Latest members">
            {members.length ? (
              members.slice(0, 7).map((member: Member) => (
                <Flex key={member.userId} align="center" gap="1">
                  <Avatar
                    name={member.userId}
                    src={member.picture ?? ''}
                    size="x-small"
                    purpose="decoration"
                  />
                  <Link
                    target="_blank"
                    rel="noopener noreferrer"
                    href={
                      member.userRef
                        ? catalogEntityRoute(parseEntityRef(member.userRef))
                        : `http://github.com/${member.userId}`
                    }
                  >
                    {member.userId}
                  </Link>
                </Flex>
              ))
            ) : (
              <Text> </Text>
            )}
          </AboutField>
        </Flex>
      </Grid.Item>

      {!isEntityPage && isMember && (
        <Grid.Item colSpan="12">
          <AboutField label="I've joined the project, what's next?">
            <Text as="p">
              To learn more about this project, click the "Entity Page" link,
              where you can view more information about the effort and navigate
              to the source code itself to begin collaborating.
            </Text>
          </AboutField>
        </Grid.Item>
      )}

      <Grid.Item colSpan="3">
        <AboutField label="Status">
          <StatusTag status={bazaarProject.status} />
        </AboutField>
      </Grid.Item>

      <Grid.Item colSpan="2">
        <AboutField label="Size">
          <Text>{bazaarProject.size}</Text>
        </AboutField>
      </Grid.Item>

      <Grid.Item colSpan="2">
        <AboutField label="Start date">
          <Text>{bazaarProject.startDate?.substring(0, 10) || ''}</Text>
        </AboutField>
      </Grid.Item>

      <Grid.Item colSpan="2">
        <AboutField label="End date">
          <Text>{bazaarProject.endDate?.substring(0, 10) || ''}</Text>
        </AboutField>
      </Grid.Item>

      <Grid.Item colSpan="3">
        <AboutField label="Responsible">
          <Responsible responsible={bazaarProject.responsible} />
        </AboutField>
      </Grid.Item>
    </Grid.Root>
  );
};
