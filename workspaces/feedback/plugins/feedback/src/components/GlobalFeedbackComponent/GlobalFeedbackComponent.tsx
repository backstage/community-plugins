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
import { useEffect, useState } from 'react';

import { coreApis, useAnalytics, useApi } from '@backstage/frontend-plugin-api';

import { Entity, parseEntityRef } from '@backstage/catalog-model';
import { catalogApiRef } from '@backstage/plugin-catalog-react';
import { Button } from '@backstage/ui';
import { RiFeedbackLine } from '@remixicon/react';
import { DateTime } from 'luxon';
import useLocalStorage from 'react-use/lib/useLocalStorage';
import { CreateFeedbackModal } from '../CreateFeedbackModal';
import styles from './GlobalFeedbackComponent.module.css';

const KEY = 'feedbackPlugin.globalComponent';

export const GlobalFeedbackComponent = () => {
  const appConfig = useApi(coreApis.config);

  const toastApi = useApi(coreApis.toast);
  const catalog = useApi(catalogApiRef);
  const analytics = useAnalytics();

  const projectId = appConfig.getString('feedback.baseEntityRef');

  const [localConfig, setLocalConfig] = useLocalStorage<{
    projectId?: string;
    entity?: Entity;
    ttl?: number;
  }>(KEY, { projectId: projectId });

  const [modalOpen, setModalOpen] = useState(false);
  const handleModalClose = (
    respObj?: { message?: string; error?: string } | false,
  ) => {
    setModalOpen(false);
    analytics.captureEvent('click', 'close - feedback modal');
    if (respObj) {
      if (respObj.error) {
        toastApi.post({
          title: 'An error occurred',
          description: respObj.error,
          status: 'danger',
          timeout: 5000,
        });
      } else if (respObj.message) {
        toastApi.post({
          title: respObj.message,
          status: 'success',
          timeout: 5000,
        });
      }
    }
  };

  useEffect(() => {
    if (localConfig)
      if (
        DateTime.fromMillis(localConfig.ttl ?? 0)
          .diffNow()
          .toMillis() < -300000
      ) {
        catalog
          .getEntityByRef(projectId)
          .then(resp => {
            setLocalConfig({
              entity: resp,
              projectId: projectId,
              ttl: DateTime.now().toMillis(),
            });
            if (!resp) {
              toastApi.post({
                title: `Entity ${parseEntityRef(projectId).name} not found`,
                status: 'danger',
                timeout: 5000,
              });
            }
          })
          .catch(err =>
            toastApi.post({
              title: 'An error occurred',
              description: err.message,
              status: 'danger',
              timeout: 5000,
            }),
          );
      }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toastApi, catalog, projectId]);

  return (
    <>
      {localConfig?.entity && (
        <CreateFeedbackModal
          open={modalOpen}
          handleModalCloseFn={handleModalClose}
          projectEntity={projectId}
          configType={
            localConfig.entity.metadata.annotations?.['feedback/type']
          }
        />
      )}
      <Button
        className={styles.feedback}
        variant="primary"
        size="medium"
        iconStart={<RiFeedbackLine />}
        isDisabled={!localConfig?.entity}
        onPress={() => setModalOpen(true)}
      >
        Feedback
      </Button>
    </>
  );
};
