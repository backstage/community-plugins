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
import { ProjectCard } from '../ProjectCard/ProjectCard';
import { Flex, Grid, TablePagination, Text } from '@backstage/ui';
import { BazaarProject } from '../../types';
import { Entity } from '@backstage/catalog-model';
import styles from './ProjectPreview.module.css';

type Props = {
  bazaarProjects: BazaarProject[];
  fetchBazaarProjects: () => Promise<BazaarProject[]>;
  catalogEntities: Entity[];
  useTablePagination?: boolean;
  gridSize?: '2' | '4';
  height: 'large' | 'small';
};

export const ProjectPreview = ({
  bazaarProjects,
  fetchBazaarProjects,
  catalogEntities,
  useTablePagination = true,
  gridSize = '2',
  height = 'large',
}: Props) => {
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState(12);

  const offset = (page - 1) * rows;

  if (!bazaarProjects.length) {
    return (
      <Flex align="center" justify="center" className={styles.empty}>
        <Text>Please add projects to the Bazaar.</Text>
      </Flex>
    );
  }

  return (
    <Flex direction="column" gap="4">
      <Grid.Root columns="12" gap="6">
        {bazaarProjects
          .slice(offset, offset + rows)
          .map((bazaarProject: BazaarProject) => (
            <Grid.Item key={bazaarProject.id} colSpan={gridSize}>
              <ProjectCard
                project={bazaarProject}
                fetchBazaarProjects={fetchBazaarProjects}
                catalogEntities={catalogEntities}
                height={height}
              />
            </Grid.Item>
          ))}
      </Grid.Root>

      {useTablePagination && (
        <TablePagination
          pageSize={rows}
          pageSizeOptions={[12, 24, 48, 96]}
          offset={offset}
          totalCount={bazaarProjects.length}
          hasNextPage={offset + rows < bazaarProjects.length}
          hasPreviousPage={page > 1}
          onNextPage={() => setPage(page + 1)}
          onPreviousPage={() => setPage(page - 1)}
          onPageSizeChange={size => {
            setRows(size);
            setPage(1);
          }}
        />
      )}
    </Flex>
  );
};
