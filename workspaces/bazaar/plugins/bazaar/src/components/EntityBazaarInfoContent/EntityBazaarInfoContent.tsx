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
  CardBody,
  CardHeader,
  Flex,
  Separator,
  Text,
} from '@backstage/ui';
import {
  RiChat3Line,
  RiDashboardLine,
  RiEditLine,
  RiFileTextLine,
  RiLinkUnlink,
  RiLogoutBoxRLine,
  RiUserAddLine,
} from '@remixicon/react';
import { ProjectLink, ProjectLinks } from '../ProjectLinks';
import { EditProjectDialog } from '../EditProjectDialog';
import { useApi } from '@backstage/core-plugin-api';
import { coreApis } from '@backstage/frontend-plugin-api';
import { BazaarProject, Member } from '../../types';
import { bazaarApiRef } from '../../api';
import useAsyncFn from 'react-use/esm/useAsyncFn';
import { parseEntityRef } from '@backstage/catalog-model';
import { ConfirmationDialog } from '../ConfirmationDialog';
import { CardContentFields } from '../CardContentFields';
import { fetchProjectMembers } from '../../util/fetchMethods';
import styles from './EntityBazaarInfoContent.module.css';

type Props = {
  bazaarProject: BazaarProject | null | undefined;
  fetchBazaarProject: () => Promise<BazaarProject | null>;
};

export const EntityBazaarInfoContent = ({
  bazaarProject,
  fetchBazaarProject,
}: Props) => {
  const bazaarApi = useApi(bazaarApiRef);
  const identity = useApi(coreApis.identity);
  const [openEdit, setOpenEdit] = useState(false);
  const [isMember, setIsMember] = useState(false);
  const [openUnlink, setOpenUnlink] = useState(false);
  const [members, fetchMembers] = useAsyncFn(async () => {
    return bazaarProject
      ? await fetchProjectMembers(bazaarApi, bazaarProject)
      : [];
  });

  const [userId, fetchUserId] = useAsyncFn(async () => {
    return await (
      await identity.getProfileInfo()
    ).displayName;
  });

  useEffect(() => {
    fetchMembers();
    fetchUserId();
  }, [fetchMembers, fetchUserId]);

  useEffect(() => {
    if (members.value && userId.value) {
      setIsMember(
        members.value
          ?.map((member: Member) => member.userId)
          .indexOf(userId.value) >= 0,
      );
    }
  }, [bazaarProject, members, identity, userId.value]);

  const handleMembersClick = async () => {
    if (userId.value) {
      if (!isMember) {
        await bazaarApi.addMember(bazaarProject?.id!, userId.value);
      } else {
        await bazaarApi.deleteMember(bazaarProject!.id, userId.value);
      }
      setIsMember(!isMember);
      fetchMembers();
    }
  };

  const links: ProjectLink[] = [
    {
      label: 'Entity page',
      icon: <RiDashboardLine />,
      disabled: true,
    },
    {
      label: 'Unlink project',
      icon: <RiLinkUnlink />,
      disabled: false,
      onClick: () => {
        setOpenUnlink(true);
      },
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
      href: bazaarProject?.community,
      disabled: bazaarProject?.community === '' || !isMember,
    },
    {
      label: 'Docs',
      icon: <RiFileTextLine />,
      href: bazaarProject?.docs,
      disabled: bazaarProject?.docs === null || bazaarProject?.docs === '',
    },
  ];

  const handleEditClose = () => {
    setOpenEdit(false);
  };

  const handleUnlinkClose = () => {
    setOpenUnlink(false);
  };

  const handleUnlinkSubmit = async () => {
    const updateResponse = await bazaarApi.updateProject({
      ...bazaarProject,
      entityRef: null,
    });

    if (updateResponse.status === 'ok') {
      handleUnlinkClose();
      fetchBazaarProject();
    }
  };

  if (members.error) {
    return <Alert status="danger" icon title={members?.error?.message} />;
  }

  if (bazaarProject) {
    return (
      <>
        <EditProjectDialog
          bazaarProject={bazaarProject!}
          openEdit={openEdit}
          handleEditClose={handleEditClose}
          fetchBazaarProject={fetchBazaarProject}
        />

        {openUnlink && (
          <ConfirmationDialog
            open={openUnlink}
            handleClose={handleUnlinkClose}
            message={
              <>
                Are you sure you want to unlink{' '}
                <strong>{parseEntityRef(bazaarProject.entityRef!).name}</strong>{' '}
                from <strong>{bazaarProject.title}</strong>?
              </>
            }
            type="unlink"
            handleSubmit={handleUnlinkSubmit}
          />
        )}

        <CardHeader>
          <Flex direction="column" gap="2">
            <Flex justify="between" align="center">
              <Text as="h2" variant="title-small" className={styles.title}>
                {bazaarProject.title}
              </Text>
              <ButtonIcon
                aria-label="Edit project"
                variant="tertiary"
                icon={<RiEditLine />}
                onPress={() => setOpenEdit(true)}
              />
            </Flex>
            <ProjectLinks links={links} />
            <Separator />
          </Flex>
        </CardHeader>
        <CardBody>
          <CardContentFields
            bazaarProject={bazaarProject}
            members={members.value || []}
            descriptionSize="10"
            membersSize="2"
            isMember={isMember}
          />
        </CardBody>
      </>
    );
  }
  return null;
};
