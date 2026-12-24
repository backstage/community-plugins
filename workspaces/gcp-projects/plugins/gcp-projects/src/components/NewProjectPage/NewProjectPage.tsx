/*
 * Copyright 2020 The Backstage Authors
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

import Button from '@material-ui/core/Button';
import Grid from '@material-ui/core/Grid';
import Step from '@material-ui/core/Step';
import StepContent from '@material-ui/core/StepContent';
import StepLabel from '@material-ui/core/StepLabel';
import Stepper from '@material-ui/core/Stepper';
import TextField from '@material-ui/core/TextField';
import { ReactNode, useState } from 'react';
import {
  InfoCard,
  StructuredMetadataTable,
  SupportButton,
} from '@backstage/core-components';
import { Box, Container, Header } from '@backstage/ui';
import { Link as RouterLink } from 'react-router-dom';

import { useRouteRef } from '@backstage/core-plugin-api';
import { rootRouteRef } from '../../routes';

export const Project = () => {
  const [projectName, setProjectName] = useState('');
  const [projectId, setProjectId] = useState('');
  const [disabled, setDisabled] = useState(true);
  const [activeStep, setActiveStep] = useState(0);

  const metadata = {
    ProjectName: projectName,
    ProjectId: projectId,
  };

  const steps: { title: string; content: ReactNode }[] = [
    {
      title: 'Project Name',
      content: (
        <TextField
          variant="outlined"
          name="projectName"
          label="Project Name"
          helperText="The name of the new project."
          inputProps={{ 'aria-label': 'Project Name' }}
          onChange={e => setProjectName(e.target.value)}
          value={projectName}
          fullWidth
        />
      ),
    },
    {
      title: 'Project ID',
      content: (
        <TextField
          variant="outlined"
          name="projectId"
          label="projectId"
          onChange={e => setProjectId(e.target.value)}
          value={projectId}
          fullWidth
        />
      ),
    },
    {
      title: 'Review',
      content: <StructuredMetadataTable metadata={metadata} />,
    },
  ];

  return (
    <Box>
      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <InfoCard title="Create new GCP Project">
            <Stepper activeStep={activeStep} orientation="vertical">
              {steps.map(({ title, content }, index) => {
                const isLast = index === steps.length - 1;
                return (
                  <Step key={title}>
                    <StepLabel>{title}</StepLabel>
                    <StepContent>
                      {content}
                      <Box mt="2">
                        <Button
                          disabled={index === 0}
                          onClick={() => setActiveStep(index - 1)}
                        >
                          Back
                        </Button>
                        <Button
                          variant="contained"
                          color="primary"
                          onClick={() => {
                            if (isLast) setDisabled(false);
                            setActiveStep(index + 1);
                          }}
                        >
                          {isLast ? 'Confirm' : 'Next'}
                        </Button>
                      </Box>
                    </StepContent>
                  </Step>
                );
              })}
            </Stepper>
            <Button
              component={RouterLink}
              variant="text"
              data-testid="cancel-button"
              color="primary"
              to="/gcp-projects"
            >
              Cancel
            </Button>
            <Button
              component={RouterLink}
              variant="contained"
              color="primary"
              disabled={disabled}
              to={`newProject?projectName=${encodeURIComponent(
                projectName,
              )},projectId=${encodeURIComponent(projectId)}`}
            >
              Create
            </Button>
          </InfoCard>
        </Grid>
      </Grid>
    </Box>
  );
};

const metadata = [
  { label: 'Owner', value: 'Spotify' },
  { label: 'Lifecycle', value: 'Production' },
];

export const NewProjectPage = () => {
  const docsRootLink = useRouteRef(rootRouteRef)();
  return (
    <>
      <Header
        title="New GCP Project"
        tags={[{ label: 'GCP', href: docsRootLink }]}
        metadata={metadata}
        customActions={
          <SupportButton>
            This plugin allows you to view and interact with your gcp projects.
          </SupportButton>
        }
      />
      <Container>
        <Project />
      </Container>
    </>
  );
};
