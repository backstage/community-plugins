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

import { CodeSnippet } from '@backstage/core-components';
import {
  Accordion,
  AccordionGroup,
  AccordionPanel,
  AccordionTrigger,
  Card,
  CardBody,
  CardHeader,
  Flex,
  Text,
} from '@backstage/ui';
import styles from './CustomEmptyState.module.css';

const EMAIL_YAML = `metadata:
  annotations:    
    # Set to MAIL, if you want to recevie mail
    # on every feedback.
    feedback/type: 'MAIL'

    # Type in your mail here, it will be kept in cc,
    # while sending mail on feedback generation.
    feedback/email-to: 'example@example.com'`;
const JIRA_YAML = `metadata:
  annotations:    
    # Set to JIRA to create ticket on
    # creating feedbacks.
    feedback/type: 'JIRA'

    # Enter your jira project key,
    jira/project-key: '<your-jira-project-key>'

    # Enter the url of you jira server.
    feedback/host: '<your-jira-host-url>'
    
    # (optional) Type in your mail here, 
    # it will be kept in cc,
    # while sending mail on feedback generation.  
    feedback/email-to: 'example@example.com';`;

export const CustomEmptyState = (props: {
  [key: string]: string | undefined;
}) => (
  <Card>
    <CardHeader>
      <Text as="h2" variant="title-small">
        Missing Annotation
      </Text>
    </CardHeader>
    <CardBody>
      <Flex direction="column" gap="4">
        <Text as="p">
          Some annotations out of <code>{Object.keys(props).join(', ')}</code>{' '}
          are missing. Add the annotations to your component YAML to enable
          feedback.
        </Text>
        <AccordionGroup defaultExpandedKeys={['jira']}>
          <Accordion id="jira">
            <AccordionTrigger
              title="For JIRA"
              subtitle="An email is sent if feedback/email-to is set"
            />
            <AccordionPanel>
              <CodeSnippet showLineNumbers language="yaml" text={JIRA_YAML} />
            </AccordionPanel>
          </Accordion>
          <Accordion id="email">
            <AccordionTrigger title="For E-Mail" />
            <AccordionPanel>
              <CodeSnippet showLineNumbers language="yaml" text={EMAIL_YAML} />
            </AccordionPanel>
          </Accordion>
        </AccordionGroup>
        <iframe
          className={styles.video}
          src="https://www.youtube.com/embed/irtitc4dy2g?si=IfOiu2ae0stL70V-"
          title="YouTube video player"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </Flex>
    </CardBody>
  </Card>
);
