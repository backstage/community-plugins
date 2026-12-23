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
  Card,
  CardBody,
  CardHeader,
  Flex,
  Grid,
  Link,
  Text,
} from '@backstage/ui';

export const About = () => {
  return (
    <Grid.Root columns="12">
      <Grid.Item colSpan="5">
        <Card>
          <CardHeader>
            <Text as="h2" variant="title-small" weight="bold">
              About Bazaar
            </Text>
          </CardHeader>
          <CardBody>
            <Flex direction="column" gap="4">
              <Flex direction="column" gap="1">
                <Text as="h3" variant="body-large" weight="bold">
                  What is the Bazaar?
                </Text>
                <Text as="p" variant="body-large">
                  The Bazaar is a place where teams can propose projects for
                  cross-functional team development. Essentially a marketplace
                  for internal projects suitable for{' '}
                  <Link
                    variant="body-large"
                    href="https://en.wikipedia.org/wiki/Inner_source"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Inner Sourcing
                  </Link>
                  . With "Inner Sourcing", we mean projects that are developed
                  internally within a company, but with Open Source best
                  practices.
                </Text>
              </Flex>
              <Flex direction="column" gap="1">
                <Text as="h3" variant="body-large" weight="bold">
                  Why?
                </Text>
                <Text as="p" variant="body-large">
                  Many companies today are of high need to increase the ease of
                  cross-team cooperation. In large organizations, engineers
                  often have limited ways of discovering or announcing the
                  projects which could benefit from a wider development effort
                  in terms of different expertise, experiences, and teams spread
                  across the organization. With no good way to find these
                  existing internal projects to join, the possibility of working
                  with Inner Sourcing practices suffers.
                </Text>
              </Flex>
              <Flex direction="column" gap="1">
                <Text as="h3" variant="body-large" weight="bold">
                  How?
                </Text>
                <Text as="p" variant="body-large">
                  The Bazaar allows engineers and teams to open up and announce
                  their new and exciting projects for transparent cooperation in
                  other parts of larger organizations. The Bazaar ensures that
                  new Inner Sourcing friendly projects gain visibility through
                  Backstage and a way for interested engineers to show their
                  interest and in the future contribute with their specific
                  skill set. The Bazaar also provides an easy way to manage,
                  catalog, and browse these Inner Sourcing friendly projects and
                  components.
                </Text>
              </Flex>
            </Flex>
          </CardBody>
        </Card>
      </Grid.Item>
    </Grid.Root>
  );
};
