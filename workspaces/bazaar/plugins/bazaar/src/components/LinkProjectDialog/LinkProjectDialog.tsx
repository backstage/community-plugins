/*
 * Copyright 2021 The Backstage Authors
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
import {
  Button,
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
} from '@backstage/ui';
import { ProjectSelector } from '../ProjectSelector';
import { Entity, stringifyEntityRef } from '@backstage/catalog-model';

import { bazaarApiRef } from '../../api';
import { useApi } from '@backstage/core-plugin-api';
import { coreApis } from '@backstage/frontend-plugin-api';

import { BazaarProject } from '../../types';

type Props = {
  openProjectSelector: boolean;
  handleProjectSelectorClose: () => void;
  catalogEntities: Entity[];
  bazaarProject: BazaarProject;
  fetchBazaarProject: () => Promise<BazaarProject | null>;
  initEntity: Entity;
};

export const LinkProjectDialog = ({
  openProjectSelector,
  handleProjectSelectorClose,
  catalogEntities,
  bazaarProject,
  fetchBazaarProject,
  initEntity,
}: Props) => {
  const bazaarApi = useApi(bazaarApiRef);
  const alertApi = useApi(coreApis.toast);
  const [selectedEntity, setSelectedEntity] = useState(initEntity);
  const [selectedEntityName, setSelectedEntityName] = useState('');
  const handleEntityClick = (entity: Entity | null) => {
    if (!entity) return;
    setSelectedEntity(entity);
    setSelectedEntityName(entity.metadata.name);
  };

  const handleSubmit = async () => {
    handleProjectSelectorClose();

    const updateResponse = await bazaarApi.updateProject({
      ...bazaarProject,
      entityRef: stringifyEntityRef(selectedEntity!),
    });
    if (updateResponse.status === 'ok') {
      fetchBazaarProject();
      alertApi.post({
        title: `linked entity '${selectedEntityName}' to the project ${bazaarProject.title}`,
        status: 'success',
      });
    }
  };

  return (
    <Dialog
      isOpen={openProjectSelector}
      onOpenChange={isOpen => {
        if (!isOpen) handleProjectSelectorClose();
      }}
    >
      <DialogHeader>Select entity</DialogHeader>
      <DialogBody>
        <ProjectSelector
          aria-label="Select entity"
          onChange={handleEntityClick}
          catalogEntities={catalogEntities || []}
          disableClearable
          defaultValue={catalogEntities[0] || null}
        />
      </DialogBody>
      <DialogFooter>
        <Button variant="primary" onPress={handleSubmit}>
          OK
        </Button>
      </DialogFooter>
    </Dialog>
  );
};
