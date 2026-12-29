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

import { useState } from 'react';
import { Button } from '@backstage/ui';
import { coreApis, useApi } from '@backstage/frontend-plugin-api';
import { usePermission } from '@backstage/plugin-permission-react';
import { linguistEntityRefreshPermission } from '@backstage-community/plugin-linguist-common';
import { linguistApiRef } from '../../api';

export const RefreshButton = ({
  entityRef,
  onRefreshed,
}: {
  entityRef: string;
  onRefreshed: () => void;
}) => {
  const api = useApi(linguistApiRef);
  const toastApi = useApi(coreApis.toast);
  const { allowed, loading } = usePermission({
    permission: linguistEntityRefreshPermission,
    resourceRef: entityRef,
  });
  const [busy, setBusy] = useState(false);

  const onPress = async () => {
    setBusy(true);
    try {
      await api.refreshEntity(entityRef);
      toastApi.post({
        title: 'Refresh queued',
        description: `${entityRef} will be reprocessed on the next run`,
        status: 'success',
        timeout: 5000,
      });
      onRefreshed();
    } catch (e) {
      toastApi.post({
        title: `Could not refresh ${entityRef}`,
        description: (e as Error).message,
        status: 'danger',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button
      size="small"
      variant="secondary"
      aria-label={`Refresh ${entityRef}`}
      isDisabled={loading || !allowed || busy}
      onPress={onPress}
    >
      Refresh
    </Button>
  );
};
