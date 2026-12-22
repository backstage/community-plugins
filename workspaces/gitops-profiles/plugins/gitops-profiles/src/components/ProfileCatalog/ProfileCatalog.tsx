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

import { useEffect, useState, JSX } from 'react';
import TextField from '@material-ui/core/TextField';
import List from '@material-ui/core/List';
import ListItem from '@material-ui/core/ListItem';
import Button from '@material-ui/core/Button';
import Step from '@material-ui/core/Step';
import StepContent from '@material-ui/core/StepContent';
import StepLabel from '@material-ui/core/StepLabel';
import Stepper from '@material-ui/core/Stepper';

import ClusterTemplateCardList from '../ClusterTemplateCardList';
import ProfileCardList from '../ProfileCardList';
import useLocalStorage from 'react-use/esm/useLocalStorage';
import { gitOpsApiRef, Status } from '../../api';

import {
  SupportButton,
  InfoCard,
  Progress,
  Table,
  StatusWarning,
  StatusOK,
  StatusRunning,
  StatusError,
  StatusPending,
  StatusAborted,
} from '@backstage/core-components';
import { Container, Flex, Header, Link, Text } from '@backstage/ui';

import { useApi, githubAuthApiRef } from '@backstage/core-plugin-api';

// OK = (completed, success)
// Error = (?,failure)
// Aborted = (?,cancelled)
// Error = (?,timed_out)
// Warning = (?, skipped)
// Running = (queued, ?)
// Running = (in_progress,?)
export const transformStatus = (value: Status): JSX.Element => {
  let status: JSX.Element = <StatusRunning>Unknown</StatusRunning>;
  if (value.status === 'completed' && value.conclusion === 'success') {
    status = <StatusOK>Success</StatusOK>;
  } else if (value.conclusion === 'failure') {
    status = <StatusError>Failure</StatusError>;
  } else if (value.conclusion === 'cancelled') {
    status = <StatusAborted>Cancelled</StatusAborted>;
  } else if (value.conclusion === 'timed_out') {
    status = <StatusError>Timed out</StatusError>;
  } else if (value.conclusion === 'skipped') {
    status = <StatusWarning>Skipped</StatusWarning>;
  } else if (value.status === 'queued') {
    status = <StatusPending>Queued</StatusPending>;
  } else if (value.status === 'in_progress') {
    status = <StatusRunning>In Progress</StatusRunning>;
  }
  return status;
};

export const transformRunStatus = (x: Status[]) => {
  return x.map(value => {
    return {
      status: transformStatus(value),
      message: value.message,
    };
  });
};

const ProfileCatalog = () => {
  // TODO: get data from REST API
  const [clusterTemplates] = useState([
    {
      platformName: '15m',
      title: 'EKS 2 workers',
      repository: 'chanwit/eks-cluster-template',
      description: 'EKS with Kubernetes 1.16 / 2 nodes of m5.xlarge (15 mins)',
    },
    {
      platformName: '15m',
      title: 'EKS 1 worker',
      repository: 'chanwit/template-2',
      description: 'EKS with Kubernetes 1.16 / 1 node of m5.xlarge (15 mins)',
    },
  ]);

  const [profileTemplates] = useState([
    {
      shortName: 'ml',
      title: 'MLOps',
      repository: 'https://github.com/weaveworks/mlops-profile',
      description: 'Kubeflow-based Machine Learning pipeline',
    },
    {
      shortName: 'ai',
      title: 'COVID ML',
      repository: 'https://github.com/weaveworks/covid-ml-profile',
      description: 'Fk-covid Application profile',
    },
  ]);

  const [templateRepo] = useLocalStorage<string>('gitops-template-repo');
  const [gitopsProfiles] = useLocalStorage<string[]>('gitops-profiles');

  const [showProgress, setShowProgress] = useState(false);
  const [pollingLog, setPollingLog] = useState(false);
  const [gitHubOrg, setGitHubOrg] = useState(String);
  const [gitHubRepo, setGitHubRepo] = useState('new-cluster');
  const [awsAccessKeyId, setAwsAccessKeyId] = useState(String);
  const [awsSecretAccessKey, setAwsSecretAccessKey] = useState(String);
  const [runStatus, setRunStatus] = useState<Status[]>([]);
  const [runLink, setRunLink] = useState<string>('');

  const api = useApi(gitOpsApiRef);
  const githubAuth = useApi(githubAuthApiRef);
  const [githubAccessToken, setGithubAccessToken] = useState(String);
  const [githubUsername, setGithubUsername] = useState(String);

  useEffect(() => {
    const fetchGithubUserInfo = async () => {
      const accessToken = await githubAuth.getAccessToken(['repo', 'user']);
      const userInfo = await api.fetchUserInfo({ accessToken });
      setGithubAccessToken(accessToken);
      setGithubUsername(userInfo.login);
      setGitHubOrg(userInfo.login);
    };

    if (!githubAccessToken || !githubUsername) {
      fetchGithubUserInfo();
    } else {
      if (pollingLog) {
        const interval = setInterval(async () => {
          const resp = await api.fetchLog({
            gitHubToken: githubAccessToken,
            gitHubUser: githubUsername,
            targetOrg: gitHubOrg,
            targetRepo: gitHubRepo,
          });

          setRunStatus(resp.result);
          setRunLink(resp.link);
          if (resp.status === 'completed') {
            setPollingLog(false);
            setShowProgress(false);
          }
        }, 10000);
        return () => clearInterval(interval);
      }
    }

    return () => {};
  }, [
    pollingLog,
    api,
    gitHubOrg,
    gitHubRepo,
    githubAuth,
    githubAccessToken,
    githubUsername,
  ]);

  const showFailureMessage = (msg: string) => {
    setRunStatus(
      runStatus.concat([
        {
          status: 'completed',
          message: msg,
          conclusion: 'failure',
        },
      ]),
    );
  };

  const showSuccessMessage = (msg: string) => {
    setRunStatus(
      runStatus.concat([
        {
          status: 'completed',
          message: msg,
          conclusion: 'success',
        },
      ]),
    );
  };

  const doCreateCluster = async () => {
    setShowProgress(true);
    setRunStatus([]);

    const cloneResponse = await api.cloneClusterFromTemplate({
      templateRepository: templateRepo!,
      gitHubToken: githubAccessToken,
      gitHubUser: githubUsername,
      targetOrg: gitHubOrg,
      targetRepo: gitHubRepo,
      secrets: {
        awsAccessKeyId: awsAccessKeyId,
        awsSecretAccessKey: awsSecretAccessKey,
      },
    });

    if (cloneResponse.error === undefined) {
      showSuccessMessage('Forked new cluster repo');
    } else {
      setShowProgress(false);
      showFailureMessage(cloneResponse.error);
    }

    const applyProfileResp = await api.applyProfiles({
      gitHubToken: githubAccessToken,
      gitHubUser: githubUsername,
      targetOrg: gitHubOrg,
      targetRepo: gitHubRepo,
      profiles: gitopsProfiles!,
    });

    if (applyProfileResp.error === undefined) {
      showSuccessMessage('Applied profiles to the repo');
    } else {
      setShowProgress(false);
      showFailureMessage(applyProfileResp.error);
    }

    const clusterStateResp = await api.changeClusterState({
      gitHubToken: githubAccessToken,
      gitHubUser: githubUsername,
      targetOrg: gitHubOrg,
      targetRepo: gitHubRepo,
      clusterState: 'present',
    });

    if (clusterStateResp.error === undefined) {
      // cluster creation start, so start pulling log
      setPollingLog(true);
      showSuccessMessage('Changed desired cluster state to present');
    } else {
      setPollingLog(false);
      setShowProgress(false);
      showFailureMessage(clusterStateResp.error);
    }
  };

  const columns = [
    { field: 'status', title: 'Status' },
    { field: 'message', title: 'Message' },
  ];

  const [activeStep, setActiveStep] = useState(0);
  const stepActions = (
    index: number,
    nextText = 'Next',
    onNext?: () => void,
  ) => (
    <Flex mt="2">
      <Button disabled={index === 0} onClick={() => setActiveStep(index - 1)}>
        Back
      </Button>
      <Button
        variant="contained"
        color="primary"
        onClick={() => {
          onNext?.();
          setActiveStep(index + 1);
        }}
      >
        {nextText}
      </Button>
    </Flex>
  );

  return (
    <>
      <Header
        title="Create GitOps-managed Cluster"
        description="Kubernetes cluster with ready-to-use profiles"
        metadata={[{ label: 'Welcome', value: githubUsername }]}
      />
      <Container>
        <Flex justify="between" align="center" mb="4">
          <Text as="h2" variant="title-medium">
            Create Cluster
          </Text>
          <SupportButton>A description of your plugin goes here.</SupportButton>
        </Flex>
        <Stepper activeStep={activeStep} orientation="vertical">
          <Step>
            <StepLabel>Choose Cluster Template</StepLabel>
            <StepContent>
              <ClusterTemplateCardList template={clusterTemplates} />
              {stepActions(0)}
            </StepContent>
          </Step>
          <Step>
            <StepLabel>Select GitOps Profile</StepLabel>
            <StepContent>
              <ProfileCardList profileTemplates={profileTemplates} />
              {stepActions(1)}
            </StepContent>
          </Step>
          <Step>
            <StepLabel>Create Cluster</StepLabel>
            <StepContent>
              <InfoCard>
                <List>
                  <ListItem>
                    <TextField
                      name="github-org-tf"
                      label="GitHub Organization"
                      defaultValue={gitHubOrg}
                      required
                      onChange={e => {
                        setGitHubOrg(e.target.value);
                      }}
                    />
                  </ListItem>
                  <ListItem>
                    <TextField
                      name="github-repo-tf"
                      label="New Repository"
                      defaultValue={gitHubRepo}
                      required
                      onChange={e => {
                        setGitHubRepo(e.target.value);
                      }}
                    />
                  </ListItem>
                  <ListItem>
                    <TextField
                      name="aws-access-key-id-tf"
                      label="Access Key ID"
                      required
                      type="password"
                      onChange={e => {
                        setAwsAccessKeyId(e.target.value);
                      }}
                    />
                  </ListItem>
                  <ListItem>
                    <TextField
                      name="aws-secret-access-key-tf"
                      label="Secret Access Key"
                      required
                      type="password"
                      onChange={e => {
                        setAwsSecretAccessKey(e.target.value);
                      }}
                    />
                  </ListItem>
                </List>
              </InfoCard>
              {stepActions(2, 'Create', () => doCreateCluster())}
            </StepContent>
          </Step>
        </Stepper>
        <div>
          <Progress hidden={!showProgress} />
          <Table
            options={{ search: false, paging: false, toolbar: false }}
            data={transformRunStatus(runStatus)}
            columns={columns}
          />
          {runLink !== '' && (
            <Link
              href={`${runLink}?check_suite_focus=true`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Details
            </Link>
          )}
        </div>
      </Container>
    </>
  );
};

export default ProfileCatalog;
