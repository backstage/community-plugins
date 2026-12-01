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
import {
  Alert,
  Button,
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
  Flex,
  Select,
  TextAreaField,
  TextField,
} from '@backstage/ui';
import type { RadarWriteInput } from '@backstage-community/plugin-tech-radar-common';
import styles from './RadarFormDialog.module.css';

const URL_SOURCE = 'url';
const INLINE_SOURCE = 'inline';

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

interface RadarFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /**
   * Existing definition when editing; undefined when creating.
   */
  initial?: RadarWriteInput;
  /**
   * Performs the create/update call. The dialog stays open with an error
   * alert when the call rejects.
   */
  onSubmit: (input: RadarWriteInput) => Promise<void>;
}

/**
 * Create/edit form for database-managed radars: metadata plus a source,
 * either a radar JSON URL or an inline JSON document.
 */
export function RadarFormDialog({
  open,
  onOpenChange,
  initial,
  onSubmit,
}: RadarFormDialogProps) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [id, setId] = useState(initial?.id ?? '');
  const [idEdited, setIdEdited] = useState(Boolean(initial));
  const [description, setDescription] = useState(initial?.description ?? '');
  const [sourceType, setSourceType] = useState<string>(
    initial?.source.type ?? INLINE_SOURCE,
  );
  const [sourceUrl, setSourceUrl] = useState(
    initial?.source.type === 'url' ? initial.source.url : '',
  );
  const [document, setDocument] = useState(
    initial?.source.type === 'inline'
      ? JSON.stringify(initial.source.document, null, 2)
      : '',
  );
  const [error, setError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);

  const resetAndClose = () => {
    setError(undefined);
    onOpenChange(false);
  };

  const handleSubmit = async () => {
    const trimmedTitle = title.trim();
    const trimmedId = slugify(id);
    if (!trimmedTitle || !trimmedId) {
      setError('Title and id are required.');
      return;
    }

    let source: RadarWriteInput['source'];
    if (sourceType === URL_SOURCE) {
      const trimmedUrl = sourceUrl.trim();
      if (!trimmedUrl || !/^https?:\/\//.test(trimmedUrl)) {
        setError('A radar URL is required (http or https).');
        return;
      }
      source = { type: 'url', url: trimmedUrl };
    } else {
      let parsed: any;
      try {
        parsed = JSON.parse(document);
      } catch {
        setError('The radar document is not valid JSON.');
        return;
      }
      source = { type: 'inline', document: parsed };
    }

    setSubmitting(true);
    setError(undefined);
    try {
      await onSubmit({
        id: trimmedId,
        title: trimmedTitle,
        description: description.trim() || undefined,
        source,
      });
      resetAndClose();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'Saving the radar failed',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog isOpen={open} onOpenChange={onOpenChange} width={560}>
      <DialogHeader>{initial ? 'Edit radar' : 'New radar'}</DialogHeader>
      <DialogBody>
        <Flex direction="column" gap="3">
          {error && <Alert status="danger" title={error} />}
          <TextField
            label="Title"
            value={title}
            onChange={value => {
              setTitle(value);
              if (!idEdited) {
                setId(slugify(value));
              }
            }}
            placeholder="e.g. Backend Radar"
          />
          <TextField
            label="Id"
            value={id}
            onChange={value => {
              setId(value);
              setIdEdited(true);
            }}
            description="Used in the radar URL. Lowercase letters, digits and dashes."
            placeholder="backend-radar"
          />
          <TextField
            label="Description"
            value={description}
            onChange={setDescription}
            placeholder="Optional description shown on the overview"
          />
          <Select
            key={`${sourceType}-${initial ? 'edit' : 'new'}`}
            label="Source"
            options={[
              { value: INLINE_SOURCE, label: 'Inline JSON document' },
              { value: URL_SOURCE, label: 'Radar JSON URL' },
            ]}
            selectedKey={sourceType}
            onChange={next => setSourceType(String(next ?? INLINE_SOURCE))}
          />
          {sourceType === URL_SOURCE ? (
            <TextField
              label="Radar URL"
              value={sourceUrl}
              onChange={setSourceUrl}
              description="Read through the backend UrlReader allowlist."
              placeholder="https://example.com/radar.json"
            />
          ) : (
            <div className={styles.documentField}>
              <TextAreaField
                label="Radar document (JSON)"
                value={document}
                onChange={setDocument}
                placeholder={`{
  "quadrants": [{ "id": "languages", "name": "Languages" }, ...],
  "rings": [{ "id": "use", "name": "Use", "color": "#1db954" }, ...],
  "entries": [{ "id": "typescript", "title": "TypeScript", "quadrant": "languages", "ring": "use" }]
}`}
              />
            </div>
          )}
        </Flex>
      </DialogBody>
      <DialogFooter>
        <Button variant="tertiary" onPress={resetAndClose}>
          Cancel
        </Button>
        <Button
          variant="primary"
          onPress={handleSubmit}
          isDisabled={submitting}
        >
          {initial ? 'Save changes' : 'Create radar'}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
