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
import { WarningPanel } from '@backstage/core-components';
import Typography from '@material-ui/core/Typography';
import { makeStyles } from '@material-ui/core/styles';
import { ErrorType, JenkinsApiError } from './jenkinsApiError';

const useStyles = makeStyles({
  // Jenkins errors embed long request URLs that would otherwise overflow, and
  // the backend separates the errors of several instances with newlines.
  message: {
    overflowWrap: 'anywhere',
    whiteSpace: 'pre-line',
  },
});

export const JenkinsApiErrorPanel = ({
  message,
  errorType,
}: JenkinsApiError) => {
  const classes = useStyles();
  const title =
    errorType === ErrorType.NOT_FOUND
      ? "Can't find Jenkins project"
      : "Can't connect to Jenkins";

  return (
    <WarningPanel severity="error" title={title}>
      <Typography variant="body1" className={classes.message}>
        {message}
      </Typography>
    </WarningPanel>
  );
};
