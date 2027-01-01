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
import { ResponseError } from '@backstage/errors';

export enum ErrorType {
  CONNECTION_ERROR,
  NOT_FOUND,
}

export interface JenkinsApiError {
  message: string;
  errorType: ErrorType;
}

/** Describes an error thrown by the JenkinsApi in a way that can be shown. */
export function toJenkinsApiError(e: any): JenkinsApiError {
  const isResponseError = e instanceof ResponseError;
  // Custom JenkinsApi implementations report a missing project with `notFound`.
  const isNotFound =
    e.notFound || (isResponseError && e.response.status === 404);

  return {
    // A ResponseError's own message is only the status line; the reason given
    // by the backend is in its cause.
    message: isResponseError ? e.cause.message : e.message,
    errorType: isNotFound ? ErrorType.NOT_FOUND : ErrorType.CONNECTION_ERROR,
  };
}
