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
import { useNavigate } from 'react-router-dom';
import {
  useApi,
  useRouteRef,
  useRouteRefParams,
} from '@backstage/frontend-plugin-api';
import {
  Alert,
  Button,
  ButtonIcon,
  Container,
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
  Flex,
  HeaderPage,
  Menu,
  MenuItem,
  MenuTrigger,
  Text,
} from '@backstage/ui';
import { RiMoreLine } from '@remixicon/react';
import { usePermission } from '@backstage/plugin-permission-react';
import {
  techRadarManagePermission,
  type RadarWriteInput,
} from '@backstage-community/plugin-tech-radar-common';
import useSWR from 'swr';
import { techRadarManagementApiRef } from '../managementApiRef';
import { techRadarDetailRouteRef, techRadarIndexRouteRef } from '../plugin';
import { TechRadarPageContent } from './TechRadarPage';
import { RadarFormDialog } from './RadarFormDialog/RadarFormDialog';

/**
 * Detail page for one radar: renders the upstream radar visualization with
 * the radar's own title, plus edit and delete for UI-managed radars.
 *
 * @public
 */
export const TechRadarRadarPage = () => {
  const { radarId } = useRouteRefParams(techRadarDetailRouteRef);
  const client = useApi(techRadarManagementApiRef);
  const navigate = useNavigate();
  const buildRadarRoute = useRouteRef(techRadarDetailRouteRef);
  const buildIndexRoute = useRouteRef(techRadarIndexRouteRef);

  const {
    data: radar,
    error,
    isLoading,
    mutate,
  } = useSWR(`radar:${radarId}`, () => client.getRadar(radarId));

  const {
    allowed,
    loading,
    error: permError,
  } = usePermission({
    permission: techRadarManagePermission,
  });
  const canManage =
    allowed && !loading && !permError && radar?.managedBy === 'database';

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editing, setEditing] = useState<RadarWriteInput | undefined>();
  const [pageError, setPageError] = useState<string>();

  const openEdit = async () => {
    setPageError(undefined);
    try {
      setEditing(await client.getRadarDefinition(radarId));
    } catch (definitionError) {
      setPageError(
        definitionError instanceof Error
          ? definitionError.message
          : 'Loading the radar definition failed',
      );
    }
  };

  const handleDelete = async () => {
    setPageError(undefined);
    try {
      await client.deleteRadar(radarId);
    } catch (deleteError) {
      setPageError(
        deleteError instanceof Error
          ? deleteError.message
          : 'Deleting the radar failed',
      );
      setDeleteOpen(false);
      return;
    }
    setDeleteOpen(false);
    navigate(buildIndexRoute?.() ?? '#');
  };

  const handleEditSubmit = async (input: RadarWriteInput) => {
    const renamed = input.id !== radarId;
    await client.updateRadar(radarId, input);
    if (renamed) {
      navigate(buildRadarRoute?.({ radarId: input.id }) ?? '#');
    } else {
      await mutate();
    }
  };

  return (
    <>
      <Container mt="6">
        {isLoading && (
          <Text variant="body-medium" color="secondary">
            Loading radar…
          </Text>
        )}
        {error && (
          <Alert
            status="danger"
            title={`Failed to load radar "${radarId}"`}
            description={error.message}
          />
        )}
        {pageError && <Alert status="danger" title={pageError} />}
        {radar && (
          <Flex direction="column" gap="4">
            <HeaderPage
              title={radar.title}
              description={radar.description}
              breadcrumbs={[
                {
                  label: 'Tech Radar',
                  href: buildIndexRoute?.() ?? '#',
                },
              ]}
              customActions={
                canManage ? (
                  <MenuTrigger>
                    <ButtonIcon
                      icon={<RiMoreLine />}
                      variant="secondary"
                      size="small"
                      aria-label="Radar actions"
                    />
                    <Menu aria-label="Radar actions" placement="bottom end">
                      <MenuItem onPress={() => void openEdit()}>
                        Edit radar
                      </MenuItem>
                      <MenuItem onPress={() => setDeleteOpen(true)}>
                        Delete radar
                      </MenuItem>
                    </Menu>
                  </MenuTrigger>
                ) : undefined
              }
            />
            <TechRadarPageContent id={radarId} pageTitle={radar.title} />
            <Text variant="body-small" color="secondary">
              Powered by the Tech Radar plugin.
            </Text>
          </Flex>
        )}
      </Container>

      {canManage && deleteOpen && (
        <Dialog
          isOpen
          onOpenChange={open => {
            if (!open) {
              setDeleteOpen(false);
            }
          }}
          width={480}
        >
          <DialogHeader>Delete radar</DialogHeader>
          <DialogBody>
            <Text variant="body-medium">
              Delete &quot;{radar?.title}&quot; and its radar data? This cannot
              be undone.
            </Text>
          </DialogBody>
          <DialogFooter>
            <Button variant="tertiary" onPress={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="secondary"
              destructive
              onPress={() => void handleDelete()}
            >
              Delete
            </Button>
          </DialogFooter>
        </Dialog>
      )}

      {canManage && editing && (
        <RadarFormDialog
          open
          onOpenChange={open => {
            if (!open) {
              setEditing(undefined);
            }
          }}
          initial={editing}
          onSubmit={handleEditSubmit}
        />
      )}
    </>
  );
};
