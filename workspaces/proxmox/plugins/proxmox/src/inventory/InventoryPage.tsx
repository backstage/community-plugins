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

import { usePermission } from '@backstage/plugin-permission-react';
import { Alert, Container, Link } from '@backstage/ui';
import { proxmoxInventoryReadPermission } from '@backstage-community/plugin-proxmox-common';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { DetailsSkeleton } from '../components/common';
import { INVENTORY_VIEWS } from '../routes';
import { InventoryDetails } from './InventoryDetails';
import { InventoryLists } from './InventoryLists';
import { useInventoryPaths } from './useInventoryPaths';

function NotFound() {
  const paths = useInventoryPaths();
  return (
    <Container>
      <Alert
        status="info"
        icon
        title="There is no such Proxmox page"
        description={
          <Link href={paths.view('guests')}>Go to the Proxmox inventory</Link>
        }
      />
    </Container>
  );
}

function InventoryRoutes() {
  const { search } = useLocation();
  return (
    <Routes>
      <Route
        path="/"
        element={<Navigate to={{ pathname: 'guests', search }} replace />}
      />
      {INVENTORY_VIEWS.map(view => (
        <Route
          key={view}
          path={`/${view}`}
          element={<InventoryLists view={view} />}
        />
      ))}
      <Route
        path="/instances/:instance"
        element={<InventoryDetails kind="instance" />}
      />
      <Route
        path="/instances/:instance/nodes/:node"
        element={<InventoryDetails kind="node" />}
      />
      <Route
        path="/instances/:instance/guests/:vmid"
        element={<InventoryDetails kind="guest" />}
      />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

/**
 * The Proxmox page: everything in all configured Proxmox instances. Nothing
 * is requested from the backend unless the user may see it.
 */
export function InventoryPage() {
  const { loading, allowed } = usePermission({
    permission: proxmoxInventoryReadPermission,
  });

  let content = <InventoryRoutes />;
  if (loading) {
    content = (
      <Container>
        <DetailsSkeleton rows={8} />
      </Container>
    );
  } else if (!allowed) {
    content = (
      <Container>
        <Alert
          status="warning"
          icon
          title="You are not allowed to view the Proxmox inventory"
          description={`It shows everything in the connected Proxmox instances and requires the "${proxmoxInventoryReadPermission.name}" permission. Ask an administrator of this portal for access.`}
        />
      </Container>
    );
  }

  return content;
}
