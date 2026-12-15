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

import '@testing-library/jest-dom';

// jsdom's CSS parser (css-tree) cannot parse the modern CSS (e.g. @layer,
// nesting) that the test app's theme injects at runtime, which floods the
// output with "Could not parse CSS stylesheet" errors. The stylesheets are
// injected as <style> tags, so no jest-level CSS mock can prevent this.
/* eslint-disable no-console */
const originalConsoleError = console.error;
console.error = (...args: Parameters<typeof console.error>) => {
  if (String(args[0]).includes('Could not parse CSS stylesheet')) {
    return;
  }
  originalConsoleError(...args);
};
/* eslint-enable no-console */

// React Router v6 has a warnings about migration to v7 that is not relevant
// to our tests (and requires an update to Backstage itself to fix), so we ignore it here.
/* eslint-disable no-console */
const originalConsoleWarn = console.warn;
console.warn = (...args: Parameters<typeof console.warn>) => {
  if (
    String(args[0]).includes('https://reactrouter.com/v6/upgrading/future#v7_')
  ) {
    return;
  }
  originalConsoleWarn(...args);
};
/* eslint-enable no-console */

// directly return the translation key for easier unit tests
jest.mock('./hooks/useTranslation', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));
