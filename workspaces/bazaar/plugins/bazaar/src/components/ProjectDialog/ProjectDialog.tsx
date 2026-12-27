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

import { useEffect, useState, JSX } from 'react';
import {
  Button,
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
  Flex,
} from '@backstage/ui';
import { useForm, UseFormReset, UseFormGetValues } from 'react-hook-form';
import { InputField } from '../InputField/InputField';
import { InputSelector } from '../InputSelector/InputSelector';
import { FormValues } from '../../types';
import { DoubleDateSelector } from '../DoubleDateSelector/DoubleDateSelector';
import { fetchUsers } from '../../util/fetchMethods';
import { UserSelector } from '../UserSelector';
import { useApi } from '@backstage/core-plugin-api';
import { catalogApiRef } from '@backstage/plugin-catalog-react';
import { Entity } from '@backstage/catalog-model';

type Props = {
  handleSave: (
    getValues: UseFormGetValues<FormValues>,
    reset: UseFormReset<FormValues>,
  ) => Promise<void>;
  isAddForm: boolean;
  title: string;
  defaultValues: FormValues;
  open: boolean;
  projectSelector?: JSX.Element;
  deleteButton?: JSX.Element;
  handleClose: () => void;
};

export const ProjectDialog = ({
  handleSave,
  isAddForm,
  title,
  defaultValues,
  open,
  projectSelector,
  deleteButton,
  handleClose,
}: Props) => {
  const catalogApi = useApi(catalogApiRef);
  const [users, setUsers] = useState<Entity[]>([]);

  const {
    handleSubmit,
    reset,
    control,
    getValues,
    formState: { errors },
    setValue,
  } = useForm<FormValues>({
    mode: 'onChange',
    defaultValues,
  });

  const handleSaveForm = () => {
    handleSave(getValues, reset);
  };

  const handleCloseDialog = () => {
    handleClose();
    reset(defaultValues);
  };

  useEffect(() => {
    fetchUsers(catalogApi).then(setUsers);
  }, [catalogApi]);

  return (
    <Dialog
      width={540}
      isOpen={open}
      onOpenChange={isOpen => {
        if (!isOpen) handleCloseDialog();
      }}
    >
      <DialogHeader>{title}</DialogHeader>
      <DialogBody>
        <Flex direction="column" gap="4">
          <InputField
            error={errors.title}
            control={control}
            rules={{
              required: true,
            }}
            inputType="title"
            helperText="Please enter a title for your project"
          />
          <InputField
            error={errors.description}
            control={control}
            rules={{
              required: true,
            }}
            inputType="description"
            helperText="Please enter a description"
          />

          <InputSelector
            control={control}
            name="status"
            options={['proposed', 'ongoing', 'completed']}
          />

          <InputSelector
            control={control}
            name="size"
            options={['small', 'medium', 'large']}
          />

          <UserSelector
            users={users}
            defaultValue={defaultValues.responsible}
            label="Select or enter responsible user"
            name="responsible"
            control={control}
            rules={{ required: 'Please select or enter a responsible user' }}
          />

          {isAddForm && projectSelector}

          <InputField
            error={errors.community}
            control={control}
            rules={{
              required: false,
              pattern: RegExp('^(https?)://'),
            }}
            inputType="community"
            helperText="Please enter a link starting with http/https"
            placeholder="Community link to e.g. Teams or Discord"
          />

          <InputField
            error={errors.docs}
            control={control}
            rules={{
              required: false,
              pattern: RegExp('^(https?)://'),
            }}
            inputType="docs"
            helperText="Please enter a link starting with http/https"
            placeholder="Project docs link"
          />

          <DoubleDateSelector setValue={setValue} control={control} />
        </Flex>
      </DialogBody>

      <DialogFooter>
        {!isAddForm && deleteButton}
        <Button
          variant="primary"
          onPress={() => handleSubmit(handleSaveForm)()}
        >
          Submit
        </Button>
      </DialogFooter>
    </Dialog>
  );
};
