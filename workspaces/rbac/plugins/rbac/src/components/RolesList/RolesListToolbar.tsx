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
import { ButtonLink, Link } from '@backstage/ui';

import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Typography from '@mui/material/Typography';

import { useTranslation } from '../../hooks/useTranslation';
import { Trans } from '../Trans';

export const RolesListToolbar = ({
  createRoleAllowed,
  createRoleLoading,
}: {
  createRoleAllowed: boolean;
  createRoleLoading: boolean;
}) => {
  const { t } = useTranslation();

  return (
    <div>
      {!createRoleLoading && !createRoleAllowed && (
        <Alert
          severity="warning"
          data-testid="create-role-warning"
          // TODO: migrate marginBottom to Alert pb when migrating this to BUI
          style={{ marginBottom: 'var(--bui-space-4)' }}
        >
          <AlertTitle
            sx={{
              fontWeight: 'bold',
            }}
          >
            {t('toolbar.warning.title')}
          </AlertTitle>
          <Trans
            message="toolbar.warning.message"
            params={{
              link: (
                <Link
                  href="https://github.com/backstage/community-plugins/tree/main/workspaces/rbac/plugins/rbac#prerequisites"
                  target="_blank"
                >
                  {t('toolbar.warning.linkText')}
                </Link>
              ),
            }}
          />
          <Typography sx={{ mt: 1 }} fontSize="small">
            <Typography component="span" fontWeight="bold" fontSize="small">
              {t('toolbar.warning.note')}
            </Typography>
            : {t('toolbar.warning.noteText')}
          </Typography>
        </Alert>
      )}
      <Typography
        sx={{
          display: 'flex',
          justifyContent: 'end',
          marginBottom: 'var(--bui-space-4)',
        }}
      >
        <ButtonLink
          href="new"
          isDisabled={!createRoleAllowed}
          data-testid="create-role"
        >
          {t('toolbar.createButton')}
        </ButtonLink>
      </Typography>
    </div>
  );
};
