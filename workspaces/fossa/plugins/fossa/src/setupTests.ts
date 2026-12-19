/*
 * Copyright 2020 The Backstage Authors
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

import '@testing-library/jest-dom';

// jsdom's CSS parser cannot parse the modern CSS (e.g. @layer, nesting) in the
// Backstage UI stylesheets injected at runtime, which floods the test output
// with "Could not parse CSS stylesheet" errors.
/* eslint-disable no-console */
const originalConsoleError = console.error;
console.error = (...args: Parameters<typeof console.error>) => {
  if (String(args[0]).includes('Could not parse CSS stylesheet')) {
    return;
  }
  originalConsoleError(...args);
};
/* eslint-enable no-console */
