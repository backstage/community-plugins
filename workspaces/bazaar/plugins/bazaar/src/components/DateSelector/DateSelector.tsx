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

import { ButtonIcon, DatePicker, Flex } from '@backstage/ui';
import { CalendarDate, parseDate } from '@internationalized/date';
import { RiCloseLine } from '@remixicon/react';
import { Controller, Control, UseFormSetValue } from 'react-hook-form';
import { FormValues } from '../../types';

type Props = {
  name: 'startDate' | 'endDate';
  control: Control<FormValues, object>;
  setValue: UseFormSetValue<FormValues>;
};

// Dates are stored as ISO 8601 strings, only the date part is relevant
const toCalendarDate = (value?: string | null): CalendarDate | null => {
  if (!value) return null;
  try {
    return parseDate(value.substring(0, 10));
  } catch {
    return null;
  }
};

export const DateSelector = ({ name, control, setValue }: Props) => {
  const label = `${
    name.charAt(0).toLocaleUpperCase('en-US') + name.slice(1, name.indexOf('D'))
  } date`;

  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <Flex align="end" gap="1">
          <DatePicker
            label={label}
            value={toCalendarDate(field.value)}
            onChange={date =>
              setValue(
                name,
                date
                  ? `${date.toString().substring(0, 10)}T00:00:00.000Z`
                  : null,
              )
            }
          />
          <ButtonIcon
            aria-label={`Clear ${label.toLocaleLowerCase('en-US')}`}
            variant="tertiary"
            icon={<RiCloseLine />}
            onPress={() => setValue(name, null)}
          />
        </Flex>
      )}
    />
  );
};
