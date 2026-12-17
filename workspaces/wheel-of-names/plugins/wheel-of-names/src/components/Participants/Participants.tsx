/*
 * Copyright 2025 The Backstage Authors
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
import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Entity } from '@backstage/catalog-model';
import { useApi, configApiRef } from '@backstage/core-plugin-api';
import { catalogApiRef } from '@backstage/plugin-catalog-react';
import {
  Alert,
  ButtonIcon,
  Card,
  CardBody,
  CardHeader,
  SearchField,
  Text,
} from '@backstage/ui';
import { RiAddLine } from '@remixicon/react';
import { EntityIcon } from '../EntityIcon';
import { Spinner } from '../Spinner';
import styles from './Participants.module.css';
import { ParticipantsList } from './List';
import { EntityService } from './Service';

export interface Participant {
  id: string;
  name: string;
  displayName?: string;
  fromGroup?: string;
}

interface EntitySpec {
  profile?: {
    displayName?: string;
  };
  [key: string]: any;
}

export interface ParticipantsProps {
  onParticipantsChange: (participants: Participant[]) => void;
  initialParticipants?: Participant[];
}

export const Participants = ({
  onParticipantsChange,
  initialParticipants = [],
}: ParticipantsProps) => {
  const catalogApi = useApi(catalogApiRef);
  const configApi = useApi(configApiRef);
  const searchLimit =
    configApi.getOptionalNumber('wheelOfNames.searchLimit') || 10;
  const [entities, setEntities] = useState<Entity[]>([]);
  const [excludedUsers, setExcludedUsers] = useState<Set<string>>(new Set());
  const [resolvedParticipants, setResolvedParticipants] = useState<
    Array<{
      id: string;
      name: string;
      displayName?: string;
      fromGroup?: string;
    }>
  >(initialParticipants);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [processingGroups, setProcessingGroups] = useState(false);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [inputValue, setInputValue] = useState<string>('');
  const [searchTimeout, setSearchTimeout] = useState<NodeJS.Timeout | null>(
    null,
  );

  // New state variables for pagination
  const [page, setPage] = useState<number>(0);
  const [hasMore, setHasMore] = useState<boolean>(true);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadingRef = useRef<HTMLLIElement | null>(null);
  const totalEntitiesRef = useRef<number>(0);
  const [totalItems, setTotalItems] = useState<number>(0);

  // Create service instance
  const entityService = useMemo(
    () => new EntityService(catalogApi),
    [catalogApi],
  );

  // Handle intersection observer for infinite scrolling
  const lastElementRef = useCallback(
    (node: HTMLLIElement | null) => {
      if (loading) return;
      if (observerRef.current) observerRef.current.disconnect();

      observerRef.current = new IntersectionObserver(entries => {
        if (entries[0].isIntersecting && hasMore && searchTerm) {
          setPage(prevPage => prevPage + 1);
        }
      });

      if (node) observerRef.current.observe(node);
    },
    [loading, hasMore, searchTerm],
  );

  // Effect to fetch entities based on search term
  useEffect(() => {
    if (!searchTerm) {
      setEntities([]);
      setHasMore(true);
      setPage(0);
      totalEntitiesRef.current = 0;
      return;
    }

    // Reset when search term changes
    if (page === 0) {
      setEntities([]);
      totalEntitiesRef.current = 0;
    }

    const loadEntities = async () => {
      setLoading(true);
      try {
        const offset = page * searchLimit;
        const fetchedEntities = await entityService.fetchEntities(
          searchTerm,
          searchLimit,
          offset,
        );

        // If fewer entries are returned than requested, we've reached the end
        if (fetchedEntities.items.length < searchLimit) {
          setHasMore(false);
        } else {
          setHasMore(true);
        }

        // Update total items count
        setTotalItems(fetchedEntities.totalItems);

        // Append entries instead of replacing them
        setEntities(prevEntities =>
          page === 0
            ? fetchedEntities.items
            : [...prevEntities, ...fetchedEntities.items],
        );

        totalEntitiesRef.current += fetchedEntities.items.length;
      } catch (err) {
        setError(
          err instanceof Error ? err : new Error('Failed to load entities'),
        );
        setHasMore(false);
      } finally {
        setLoading(false);
      }
    };

    loadEntities();
  }, [entityService, searchTerm, searchLimit, page]);

  // Handle search input with debounce
  const handleSearchChange = (value: string) => {
    setInputValue(value); // Update input value immediately for responsiveness

    // Clear any existing timeout
    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }

    // Set a new timeout to update search term after user stops typing
    const timeout = setTimeout(() => {
      // Reset when search term changes
      setPage(0);
      setEntities([]);
      setHasMore(true);
      totalEntitiesRef.current = 0;
      setSearchTerm(value);
    }, 300); // 300ms debounce

    setSearchTimeout(timeout);
  };

  // Add entity to participants (either a user directly or members of a group)
  const handleAddEntity = async (entity: Entity) => {
    if (!entity.metadata.uid) return;

    setProcessingGroups(true);

    try {
      if (entity.kind === 'Group') {
        // If it's a group, fetch its members
        const groupMembers = await entityService.fetchGroupMembers(
          entity.metadata.name,
        );

        // Process all members of the group that aren't already excluded
        const newParticipants = [];

        for (const member of groupMembers) {
          if (!member.metadata.uid || excludedUsers.has(member.metadata.uid))
            continue;

          // Skip if already in participants
          if (resolvedParticipants.some(p => p.id === member.metadata.uid))
            continue;

          newParticipants.push({
            id: member.metadata.uid,
            name: member.metadata.name,
            displayName:
              // Type assertion to handle potential undefined values
              (member.spec as EntitySpec)?.profile?.displayName ||
              member.metadata.title ||
              member.metadata.name,
            fromGroup: entity.metadata.name,
          });
        }

        // Add new participants to existing ones
        const updatedParticipants = [
          ...resolvedParticipants,
          ...newParticipants,
        ];
        setResolvedParticipants(updatedParticipants);
        onParticipantsChange(updatedParticipants);
      } else {
        // Skip if already in participants
        if (resolvedParticipants.some(p => p.id === entity.metadata.uid))
          return;

        const newParticipant: Participant = {
          id: entity.metadata.uid,
          name: entity.metadata.name,
          displayName:
            // Type assertion to handle potential undefined values
            (entity.spec as EntitySpec)?.profile?.displayName ||
            entity.metadata.title ||
            entity.metadata.name,
        };

        const updatedParticipants = [...resolvedParticipants, newParticipant];
        setResolvedParticipants(updatedParticipants);
        onParticipantsChange(updatedParticipants);
      }
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to add entity'));
    } finally {
      setProcessingGroups(false);
    }
  };

  // Handle removal of a participant
  const handleRemoveParticipant = (participantId: string) => {
    // Find the participant to determine if it was from a group
    const participant = resolvedParticipants.find(p => p.id === participantId);

    if (participant && participant.fromGroup) {
      // If from a group, add to excluded users to prevent re-adding when group is selected again
      setExcludedUsers(prev => new Set([...prev, participantId]));
    }

    // Remove from participants list
    const updatedParticipants = resolvedParticipants.filter(
      p => p.id !== participantId,
    );

    setResolvedParticipants(updatedParticipants);
    onParticipantsChange(updatedParticipants);
  };

  // Clear all participants
  const handleClearSelection = () => {
    setResolvedParticipants([]);
    setExcludedUsers(new Set());
    onParticipantsChange([]);
  };

  // Add this function inside your component
  const handleClearSearch = () => {
    setSearchTerm('');
    setInputValue(''); // Clear both states
    setEntities([]);
    setPage(0);
    setHasMore(true);
    totalEntitiesRef.current = 0;
  };

  return (
    <Card>
      <CardHeader>
        <Text as="h2" variant="title-small">
          Participants
        </Text>
      </CardHeader>
      <CardBody>
        {error && (
          <Alert
            status="danger"
            icon
            description={error.message}
            className={styles.alert}
          />
        )}

        {/* Search field */}
        <div className={styles.searchRow}>
          <SearchField
            label="Search users and groups"
            value={inputValue}
            onChange={handleSearchChange}
            onClear={handleClearSearch}
            className={styles.searchField}
          />
          {loading && (
            <div className={styles.searchSpinner}>
              <Spinner label="Searching" />
            </div>
          )}
        </div>

        {/* Search Results */}
        {searchTerm && entities.length > 0 && (
          <div className={styles.searchResults}>
            <div className={styles.searchResultsHeader}>
              <Text as="p" variant="body-small" weight="bold">
                {totalItems} results
              </Text>
            </div>
            <ul
              className={`${styles.list} ${styles.searchResultsList}`}
              aria-label="Search results"
            >
              {entities.map((entity, index) => {
                // Skip if already selected
                const isUserAlreadySelected = resolvedParticipants.some(
                  p => p.id === entity.metadata.uid,
                );

                const isGroupMemberAlreadyExcluded =
                  entity.kind === 'User' &&
                  entity.metadata.uid &&
                  excludedUsers.has(entity.metadata.uid);

                if (isUserAlreadySelected || isGroupMemberAlreadyExcluded) {
                  return null;
                }

                const displayName =
                  // Type assertion to handle potential undefined values
                  (entity.spec as EntitySpec)?.profile?.displayName ||
                  entity.metadata.title ||
                  entity.metadata.name;

                return (
                  <li
                    key={entity.metadata.uid}
                    className={styles.item}
                    // Apply ref to last element for infinite scrolling
                    ref={
                      index === entities.length - 1 ? lastElementRef : undefined
                    }
                  >
                    <EntityIcon kind={entity.kind} />
                    <div className={styles.itemText}>
                      <Text as="span" variant="body-medium">
                        {displayName}
                      </Text>
                      <Text as="span" variant="body-small" color="secondary">
                        {entity.kind}
                      </Text>
                    </div>
                    <ButtonIcon
                      aria-label={`Add ${displayName}`}
                      icon={<RiAddLine size={20} />}
                      variant="tertiary"
                      onPress={() => handleAddEntity(entity)}
                      isDisabled={processingGroups}
                    />
                  </li>
                );
              })}
              {/* Loading indicator for infinite scrolling */}
              {loading && (
                <li ref={loadingRef} className={styles.loadingItem}>
                  <Spinner label="Loading more results" />
                </li>
              )}
            </ul>
          </div>
        )}

        {searchTerm && !loading && entities.length === 0 && (
          <Text
            as="p"
            variant="body-medium"
            color="secondary"
            className={styles.noResults}
          >
            No users or groups found. Try a different search term.
          </Text>
        )}

        {processingGroups && (
          <div className={styles.processing}>
            <Spinner label="Processing group members" size={24} />
            <Text as="span" variant="body-medium">
              Processing group members...
            </Text>
          </div>
        )}

        {/* Current participants list */}
        <div className={styles.participantsContainer}>
          <ParticipantsList
            participants={resolvedParticipants}
            onRemoveParticipant={handleRemoveParticipant}
            onClearAll={handleClearSelection}
            isProcessing={processingGroups}
          />
        </div>
      </CardBody>
    </Card>
  );
};
