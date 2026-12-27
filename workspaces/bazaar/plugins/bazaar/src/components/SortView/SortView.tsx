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

import { useEffect, useState } from 'react';
import { SupportButton } from '@backstage/core-components';
import { Alert, Box, Button, Flex, SearchField } from '@backstage/ui';
import { AddProjectDialog } from '../AddProjectDialog';
import { ProjectPreview } from '../ProjectPreview/ProjectPreview';
import useAsyncFn from 'react-use/esm/useAsyncFn';
import { Entity, stringifyEntityRef } from '@backstage/catalog-model';
import { useApi } from '@backstage/core-plugin-api';
import { catalogApiRef } from '@backstage/plugin-catalog-react';
import { BazaarProject } from '../../types';
import { bazaarApiRef } from '../../api';
import {
  sortByDate,
  sortByMembers,
  sortByTitle,
  sortByTitleDescending,
} from '../../util/sortMethods';
import { SortMethodSelector } from '../SortMethodSelector';
import { fetchCatalogItems } from '../../util/fetchMethods';
import { parseBazaarProject } from '../../util/parseMethods';
import styles from './SortView.module.css';

const getUnlinkedCatalogEntities = (
  bazaarProjects: BazaarProject[],
  catalogEntities: Entity[],
) => {
  const bazaarProjectRefs = bazaarProjects.map(
    (project: BazaarProject) => project.entityRef,
  );

  return catalogEntities.filter((entity: Entity) => {
    return !bazaarProjectRefs?.includes(stringifyEntityRef(entity));
  });
};

/** @public */
export type SortViewProps = {
  fullWidth?: boolean;
  fullHeight?: boolean;
};

/** @public */
export const SortView = (props: SortViewProps) => {
  const { fullWidth = true, fullHeight = true } = props;
  const bazaarApi = useApi(bazaarApiRef);
  const catalogApi = useApi(catalogApiRef);
  const sortMethods = [
    sortByDate,
    sortByTitle,
    sortByTitleDescending,
    sortByMembers,
  ];
  const [sortMethodNbr, setSortMethodNbr] = useState(0);
  const [openAdd, setOpenAdd] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const [unlinkedCatalogEntities, setUnlinkedCatalogEntities] =
    useState<Entity[]>();

  const [catalogEntities, fetchCatalogEntities] = useAsyncFn(async () => {
    return await fetchCatalogItems(catalogApi);
  });

  const [bazaarProjects, fetchBazaarProjects] = useAsyncFn(async () => {
    const response = await bazaarApi.getProjects();
    const dbProjects: BazaarProject[] = [];

    response.data.forEach((project: any) => {
      dbProjects.push(parseBazaarProject(project));
    });

    return dbProjects;
  });

  const catalogEntityRefs = catalogEntities.value?.map((project: Entity) =>
    stringifyEntityRef(project),
  );

  const getSearchResults = () => {
    return bazaarProjects.value
      ?.filter(project =>
        project.title.toLowerCase().includes(searchValue.toLowerCase()),
      )
      .sort(sortMethods[sortMethodNbr]);
  };

  useEffect(() => {
    const filterBrokenLinks = () => {
      if (catalogEntityRefs) {
        bazaarProjects.value?.forEach(async (project: BazaarProject) => {
          if (project.entityRef) {
            if (!catalogEntityRefs?.includes(project.entityRef)) {
              await bazaarApi.updateProject({
                ...project,
                entityRef: null,
              });
            }
          }
        });
      }
    };
    filterBrokenLinks();
  }, [
    bazaarApi,
    bazaarProjects.value,
    catalogEntityRefs,
    catalogEntities.value,
  ]);

  useEffect(() => {
    fetchCatalogEntities();
    fetchBazaarProjects();
  }, [fetchBazaarProjects, fetchCatalogEntities]);

  useEffect(() => {
    const unlinkedCEntities = getUnlinkedCatalogEntities(
      bazaarProjects.value || [],
      catalogEntities.value || [],
    );

    if (unlinkedCEntities) {
      setUnlinkedCatalogEntities(unlinkedCEntities);
    }
  }, [bazaarProjects, catalogEntities]);

  if (catalogEntities.error)
    return <Alert status="danger" icon title={catalogEntities.error.message} />;

  if (bazaarProjects.error)
    return <Alert status="danger" icon title={bazaarProjects.error.message} />;

  return (
    <Box pb="8">
      <Flex align="center" gap="4" mb="4">
        <SortMethodSelector
          sortMethodNbr={sortMethodNbr}
          handleSortMethodChange={setSortMethodNbr}
        />
        <Box className={styles.search}>
          <SearchField
            aria-label="Search projects"
            placeholder="Search"
            size="medium"
            value={searchValue}
            onChange={setSearchValue}
          />
        </Box>
        <Button
          variant="primary"
          size="medium"
          onPress={() => setOpenAdd(true)}
        >
          Add project
        </Button>
        <AddProjectDialog
          catalogEntities={unlinkedCatalogEntities || []}
          handleClose={() => {
            setOpenAdd(false);
          }}
          open={openAdd}
          fetchBazaarProjects={fetchBazaarProjects}
          fetchCatalogEntities={fetchCatalogEntities}
        />
        <SupportButton />
      </Flex>
      <ProjectPreview
        bazaarProjects={getSearchResults() || []}
        fetchBazaarProjects={fetchBazaarProjects}
        catalogEntities={unlinkedCatalogEntities || []}
        gridSize={fullWidth ? '2' : '4'}
        height={fullHeight ? 'large' : 'small'}
      />
    </Box>
  );
};
