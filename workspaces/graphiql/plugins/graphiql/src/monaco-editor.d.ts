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

// @graphiql/react re-exports these deep monaco-editor paths, which ship without
// type declarations. Map them to the public monaco-editor types.
declare module 'monaco-editor/esm/vs/editor/common/standalone/standaloneEnums.js' {
  export { KeyCode } from 'monaco-editor';
}
declare module 'monaco-editor/esm/vs/editor/common/services/editorBaseApi.js' {
  export { KeyMod } from 'monaco-editor';
}
declare module 'monaco-editor/esm/vs/base/common/uri.js' {
  export { Uri as URI } from 'monaco-editor';
}
declare module 'monaco-editor/esm/vs/editor/common/core/range.js' {
  export { Range } from 'monaco-editor';
}
