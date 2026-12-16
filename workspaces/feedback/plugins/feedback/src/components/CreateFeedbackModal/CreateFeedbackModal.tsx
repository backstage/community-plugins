/*
 * Copyright 2024 The Backstage Authors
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
import { coreApis, useAnalytics, useApi } from '@backstage/frontend-plugin-api';
import {
  Alert,
  Button,
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
  Flex,
  Radio,
  RadioGroup,
  Tag,
  TagGroup,
  Text,
  TextAreaField,
  TextField,
} from '@backstage/ui';

import { feedbackApiRef } from '../../api';
import { FeedbackCategory } from '../../models/feedback.model';

export const CreateFeedbackModal = (props: {
  projectEntity: string;
  configType?: string;
  open: boolean;
  handleModalCloseFn: (
    response?: { message?: string; error?: string } | false,
  ) => void;
}) => {
  const feedbackApi = useApi(feedbackApiRef);
  const analytics = useAnalytics();
  const app = useApi(coreApis.config);
  const issueTags = feedbackApi.getErrorList();
  const feedbackTags = feedbackApi.getExperienceList();
  const defaultType = issueTags.length
    ? FeedbackCategory.BUG
    : FeedbackCategory.FEEDBACK;
  const [feedbackType, setFeedbackType] = useState(defaultType);
  const tags = feedbackType === FeedbackCategory.BUG ? issueTags : feedbackTags;
  const [selectedTag, setSelectedTag] = useState(tags[0]);
  const [submitting, setSubmitting] = useState(false);
  const [summary, setSummary] = useState('');
  const [summaryTouched, setSummaryTouched] = useState(false);
  const [description, setDescription] = useState('');
  const summaryLimit = app.getOptionalNumber('feedback.summaryLimit') ?? 240;
  let summaryError;
  if (summary.length > summaryLimit) {
    summaryError = `Summary should be less than ${summaryLimit} characters.`;
  } else if (!summary.trim() && summaryTouched) {
    summaryError = 'Provide summary';
  }
  const configType = (props.configType ?? 'MAIL').toLocaleLowerCase('en-US');
  const isBug = feedbackType === FeedbackCategory.BUG;

  function handleCategoryChange(value: string) {
    const category =
      value === FeedbackCategory.BUG
        ? FeedbackCategory.BUG
        : FeedbackCategory.FEEDBACK;
    setFeedbackType(category);
    setSelectedTag(
      category === FeedbackCategory.BUG ? issueTags[0] : feedbackTags[0],
    );
  }

  async function handleSubmit() {
    setSubmitting(true);
    try {
      const response = await feedbackApi.createFeedback({
        summary: summary.trim(),
        description: description.trim(),
        projectId: props.projectEntity,
        url: window.location.href,
        userAgent: window.navigator.userAgent,
        feedbackType,
        tag: selectedTag,
      });
      props.handleModalCloseFn(response);
      analytics.captureEvent('click', `submit - ${summary.trim()}`);
      setSummary('');
      setSummaryTouched(false);
      setDescription('');
      handleCategoryChange(defaultType);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      width={720}
      isOpen={props.open}
      onOpenChange={open => {
        if (!open) props.handleModalCloseFn(false);
      }}
    >
      <DialogHeader>
        Feedback for {props.projectEntity.split('/').pop()}
      </DialogHeader>
      <DialogBody>
        <Flex direction="column" gap="4">
          {configType !== 'mail' &&
            selectedTag &&
            !/(Excellent|Good)/.test(selectedTag) && (
              <Alert
                status="warning"
                icon
                description={`Submitting this ${
                  isBug ? 'bug' : 'feedback'
                } will create an issue in ${configType}.`}
              />
            )}
          {issueTags.length > 0 && feedbackTags.length > 0 && (
            <RadioGroup
              label="Select type"
              orientation="horizontal"
              value={feedbackType}
              onChange={handleCategoryChange}
            >
              <Radio value={FeedbackCategory.BUG}>Bug</Radio>
              <Radio value={FeedbackCategory.FEEDBACK}>Feedback</Radio>
            </RadioGroup>
          )}
          <Flex direction="column" gap="2">
            <Text>{isBug ? 'Select Bug' : 'Select Feedback'}</Text>
            <TagGroup
              aria-label={isBug ? 'Select Bug' : 'Select Feedback'}
              selectionMode="single"
              disallowEmptySelection
              selectedKeys={selectedTag ? [selectedTag] : []}
              onSelectionChange={keys => {
                if (keys !== 'all') {
                  const [tag] = keys;
                  if (typeof tag === 'string') setSelectedTag(tag);
                }
              }}
            >
              {tags.map(tag => (
                <Tag size="medium" id={tag} key={tag}>
                  {tag}
                </Tag>
              ))}
            </TagGroup>
          </Flex>
          <TextField
            autoComplete="off"
            label="Summary"
            value={summary}
            placeholder="Enter Summary"
            onChange={setSummary}
            onBlur={() => {
              setSummaryTouched(true);
              setSummary(summary.trim());
            }}
            isInvalid={Boolean(summaryError)}
            description={summaryError ?? `${summary.length}/${summaryLimit}`}
            isRequired
          />
          <TextAreaField
            autoComplete="off"
            label="Description"
            value={description}
            placeholder="Enter description"
            rows={6}
            onChange={setDescription}
          />
        </Flex>
      </DialogBody>
      <DialogFooter>
        <Button variant="secondary" slot="close">
          Cancel
        </Button>
        <Button
          variant="primary"
          isDisabled={Boolean(summaryError) || !summary.trim() || !selectedTag}
          isPending={submitting}
          onPress={handleSubmit}
        >
          {isBug ? 'Report Bug' : 'Send Feedback'}
        </Button>
      </DialogFooter>
    </Dialog>
  );
};
