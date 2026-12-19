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

import { Alert, Container, Link } from '@backstage/ui';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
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
          <Link href={paths.view('overview')}>Go to the Proxmox inventory</Link>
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
        element={<Navigate to={{ pathname: 'overview', search }} replace />}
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
 * The Proxmox page: what the user may see of all configured Proxmox
 * instances. The backend decides that, per resource; the lists and pages say
 * so when it refuses.
 */
export function InventoryPage() {
  return <InventoryRoutes />;
}
