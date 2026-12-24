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

import { useState, useEffect } from 'react';
import {
  Alert,
  ButtonIcon,
  DialogBody,
  DialogHeader,
  Flex,
  Separator,
} from '@backstage/ui';
import {
  RiChat3Line,
  RiDashboardLine,
  RiEditLine,
  RiFileTextLine,
  RiLink,
  RiLinkUnlink,
  RiLogoutBoxRLine,
  RiUserAddLine,
} from '@remixicon/react';
import { ProjectLink, ProjectLinks } from '../ProjectLinks';
import { EditProjectDialog } from '../EditProjectDialog';
import { useApi, useRouteRef } from '@backstage/core-plugin-api';
import { coreApis } from '@backstage/frontend-plugin-api';
import { Member, BazaarProject } from '../../types';
import { bazaarApiRef } from '../../api';
import useAsyncFn from 'react-use/esm/useAsyncFn';
import { catalogApiRef, entityRouteRef } from '@backstage/plugin-catalog-react';

import {
  stringifyEntityRef,
  Entity,
  parseEntityRef,
} from '@backstage/catalog-model';

import { ConfirmationDialog } from '../ConfirmationDialog/ConfirmationDialog';
import { CardContentFields } from '../CardContentFields/CardContentFields';
import { LinkProjectDialog } from '../LinkProjectDialog';
import {
  fetchCatalogItems,
  fetchProjectMembers,
} from '../../util/fetchMethods';
import { parseBazaarResponse } from '../../util/parseMethods';

type Props = {
  initProject: BazaarProject;
  handleClose: () => void;
  initEntity: Entity;
};

export const HomePageBazaarInfoCard = ({
  initProject,
  handleClose,
  initEntity,
}: Props) => {
  const entityLink = useRouteRef(entityRouteRef);
  const bazaarApi = useApi(bazaarApiRef);
  const identity = useApi(coreApis.identity);
  const alertApi = useApi(coreApis.toast);
  const catalogApi = useApi(catalogApiRef);
  const [openEdit, setOpenEdit] = useState(false);
  const [openProjectSelector, setOpenProjectSelector] = useState(false);
  const [openUnlink, setOpenUnlink] = useState(false);
  const [isMember, setIsMember] = useState(false);

  const [catalogEntities, fetchCatalogEntities] = useAsyncFn(async () => {
    const entities = await fetchCatalogItems(catalogApi);
    const bazaarProjects = await bazaarApi.getProjects();
    const bazaarLinkedRefs: string[] = bazaarProjects.data
      .filter((entity: any) => entity.entity_ref !== null)
      .map((entity: any) => entity.entity_ref);

    return entities.filter(
      (entity: Entity) =>
        !bazaarLinkedRefs.includes(stringifyEntityRef(entity)),
    );
  });

  const [bazaarProject, fetchBazaarProject] = useAsyncFn(async () => {
    const response = await bazaarApi.getProjectById(initProject.id);
    return await parseBazaarResponse(response);
  });

  const [members, fetchMembers] = useAsyncFn(async () => {
    return fetchProjectMembers(bazaarApi, bazaarProject.value ?? initProject);
  });

  const [userId, fetchUserId] = useAsyncFn(async () => {
    return await (
      await identity.getProfileInfo()
    ).displayName;
  });

  useEffect(() => {
    fetchMembers();
    fetchBazaarProject();
    fetchCatalogEntities();
    fetchUserId();
  }, [fetchMembers, fetchBazaarProject, fetchCatalogEntities, fetchUserId]);

  useEffect(() => {
    if (members.value && userId.value) {
      setIsMember(
        members.value
          ?.map((member: Member) => member.userId)
          .indexOf(userId.value) >= 0,
      );
    }
  }, [bazaarProject.value, members, identity, userId.value]);

  const handleMembersClick = async () => {
    if (userId.value) {
      if (!isMember) {
        await bazaarApi.addMember(bazaarProject.value!.id, userId.value);
      } else {
        await bazaarApi.deleteMember(bazaarProject.value!.id, userId.value);
      }
      setIsMember(!isMember);
      fetchMembers();
    }
  };

  const getEntityPageLink = () => {
    if (bazaarProject?.value?.entityRef) {
      const { name, kind, namespace } = parseEntityRef(
        bazaarProject.value.entityRef,
      );
      return entityLink({ kind, namespace, name });
    }
    return '';
  };

  const handleLink = () => {
    if (bazaarProject.value?.entityRef) {
      setOpenUnlink(true);
    } else {
      fetchCatalogEntities();
      setOpenProjectSelector(true);
    }
  };

  const links: ProjectLink[] = [
    {
      label: 'Entity page',
      icon: <RiDashboardLine />,
      href: bazaarProject.value?.entityRef ? getEntityPageLink() : '',
      disabled: bazaarProject.value?.entityRef === null,
    },
    {
      label: bazaarProject.value?.entityRef ? 'Unlink project' : 'Link project',
      icon: bazaarProject.value?.entityRef ? <RiLinkUnlink /> : <RiLink />,
      onClick: handleLink,
    },
    {
      label: isMember ? 'Leave' : 'Join',
      icon: isMember ? <RiLogoutBoxRLine /> : <RiUserAddLine />,
      href: '',
      onClick: async () => {
        handleMembersClick();
      },
    },
    {
      label: 'Community',
      icon: <RiChat3Line />,
      href: bazaarProject.value?.community,
      disabled: !bazaarProject.value?.community || !isMember,
    },
    {
      label: 'Docs',
      icon: <RiFileTextLine />,
      href: bazaarProject.value?.docs,
      disabled:
        bazaarProject.value?.docs === null || bazaarProject.value?.docs === '',
    },
  ];

  const handleUnlinkSubmit = async () => {
    const updateResponse = await bazaarApi.updateProject({
      ...bazaarProject.value,
      entityRef: null,
    });

    if (updateResponse.status === 'ok') {
      setOpenUnlink(false);
      fetchBazaarProject();
      alertApi.post({
        title: `Unlinked entity '${
          parseEntityRef(bazaarProject.value?.entityRef!).name
        }' from the project ${bazaarProject.value?.title}`,
        status: 'success',
      });
    }
  };

  if (bazaarProject.error) {
    return <Alert status="danger" icon title={bazaarProject?.error?.message} />;
  } else if (members.error) {
    return <Alert status="danger" icon title={members?.error?.message} />;
  }

  return (
    <>
      <LinkProjectDialog
        openProjectSelector={openProjectSelector}
        handleProjectSelectorClose={() => setOpenProjectSelector(false)}
        catalogEntities={catalogEntities.value || []}
        bazaarProject={bazaarProject.value || initProject}
        fetchBazaarProject={fetchBazaarProject}
        initEntity={initEntity}
      />

      {openUnlink && (
        <ConfirmationDialog
          open={openUnlink}
          handleClose={() => setOpenUnlink(false)}
          message={
            <>
              Are you sure you want to unlink{' '}
              <strong>
                {parseEntityRef(bazaarProject.value?.entityRef!).name}
              </strong>{' '}
              from <strong>{bazaarProject.value?.title}</strong>?
            </>
          }
          type="unlink"
          handleSubmit={handleUnlinkSubmit}
        />
      )}

      <EditProjectDialog
        bazaarProject={bazaarProject.value || initProject}
        openEdit={openEdit}
        handleEditClose={() => setOpenEdit(false)}
        handleCardClose={handleClose}
        fetchBazaarProject={fetchBazaarProject}
      />

      <DialogHeader>
        {bazaarProject.value?.title || initProject.title}
      </DialogHeader>
      <DialogBody>
        <Flex direction="column" gap="4">
          <Flex justify="between" align="center">
            <ProjectLinks links={links} />
            <ButtonIcon
              aria-label="Edit project"
              variant="tertiary"
              icon={<RiEditLine />}
              onPress={() => setOpenEdit(true)}
            />
          </Flex>
          <Separator />
          <CardContentFields
            bazaarProject={bazaarProject.value || initProject}
            members={members.value || []}
            descriptionSize="9"
            membersSize="3"
            isMember={isMember}
          />
        </Flex>
      </DialogBody>
    </>
  );
};
