# @backstage-community/plugin-techdocs-editor-common

[![npm](https://img.shields.io/npm/v/%40backstage-community%2Fplugin-techdocs-editor-common)](https://www.npmjs.com/package/@backstage-community/plugin-techdocs-editor-common)
[![CI](https://github.com/backstage/community-plugins/tree/main/workspaces/techdocs-editor/actions/workflows/ci.yaml/badge.svg)](https://github.com/backstage/community-plugins/tree/main/workspaces/techdocs-editor/actions/workflows/ci.yaml)

Shared types, data contracts, and Backstage permission definitions for the TechDocs editor plugin suite. This package is a dependency of both the frontend and backend packages.

> **When to install this directly**: Install this package only if you are building an extension of the TechDocs editor (e.g. a custom policy handler or a backend module) and need access to the shared types or permission constants. Standard Backstage installations should install `@backstage-community/plugin-techdocs-editor` and `@backstage-community/plugin-techdocs-editor-backend` instead.

## Installation

```bash
# For backend packages
yarn --cwd packages/backend add @backstage-community/plugin-techdocs-editor-common

# For frontend packages
yarn --cwd packages/app add @backstage-community/plugin-techdocs-editor-common
```

## Exported Permissions

Use these constants in a custom Backstage [permission policy](https://backstage.io/docs/permissions/writing-a-policy) to control who can read and write TechDocs through the editor.

| Constant                        | Permission name         | Action  | Description                                            |
| ------------------------------- | ----------------------- | ------- | ------------------------------------------------------ |
| `techdocsEditorReadPermission`  | `techdocs.editor.read`  | `read`  | Required to load the file tree and read file content   |
| `techdocsEditorWritePermission` | `techdocs.editor.write` | `write` | Required to submit edits and open a pull/merge request |

Example policy usage:

```ts
import {
  techdocsEditorReadPermission,
  techdocsEditorWritePermission,
} from '@backstage-community/plugin-techdocs-editor-common';

// In your permission policy:
if (isPermission(request.permission, techdocsEditorWritePermission)) {
  // Allow only members of the 'docs-editors' group to submit edits
  if (await isGroupMember(user, 'docs-editors')) {
    return { result: AuthorizeResult.ALLOW };
  }
  return { result: AuthorizeResult.DENY };
}
```

## Exported Types

### File and tree types

| Type           | Description                                                                                                                                              |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DocFile`      | A single documentation file — `{ path: string; content: string; encoding?: 'utf8' \| 'base64'; mimeType?: string; etag: string }`                        |
| `DocTreeNode`  | A node in the docs file tree — `{ title: string; path?: string; children?: DocTreeNode[] }` (`path` is undefined for section nodes)                      |
| `DocTree`      | The file tree response — `{ nodes: DocTreeNode[]; sourceEtag: string }`                                                                                  |
| `EditedFile`   | A file with pending edits — `{ path: string; content: string \| null; encoding?: 'utf8' \| 'base64'; mimeType?: string; etag: string }` (`null` deletes) |
| `FileConflict` | Conflict reported by the backend — `{ path: string; userEtag: string; currentEtag: string }`                                                             |

### MkDocs types

| Type             | Description                                                                                                                      |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `MkDocsConfig`   | Parsed `mkdocs.yml` structure — `site_name`, `docs_dir`, `repo_url`, `edit_uri`, `nav`, `canSaveLocally`, `canCreatePullRequest` |
| `MkDocsNavEntry` | A navigation entry in `mkdocs.yml` — a string path or a `Record<string, string \| MkDocsNavEntry[]>`                             |

### API request / response types

| Type                  | Description                                                                                                                                                                                        |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SubmitEditsRequest`  | Body of `POST /api/techdocs-editor/submissions/:namespace/:kind/:name`                                                                                                                             |
| `SubmitEditsResponse` | Response from the submission endpoint — PR fields for VCS submissions, `savedLocally` fields for local saves                                                                                       |
| `ResolvedSource`      | Additive source object — `{ local?: { basePath: string; docsDir: string }; vcs?: { repoUrl: string; docsDir?: string; defaultBranch?: string } }` (both `local` and `vcs` may be present together) |

#### `SubmitEditsRequest` shape

```ts
type SubmitEditsRequest = {
  files: EditedFile[]; // Files to commit — each has path, content (or null to delete), and etag
  commitMessage: string; // Commit message
  action: 'save-locally' | 'create-pull-request'; // Required submission action
  prTitle?: string; // Pull/merge request title — required for create-pull-request, ignored for save-locally
  prDescription?: string; // Optional PR/MR description (create-pull-request only)
  draft?: boolean; // Open as draft PR (create-pull-request only)
  baseBranch?: string; // Override base branch (create-pull-request only)
};
```

#### `SubmitEditsResponse` shape

```ts
type SubmitEditsResponse = {
  // VCS (url:) fields — present when a PR was opened
  pullRequestUrl?: string;
  pullRequestNumber?: number;
  headBranch?: string;

  // Local (dir:) fields — present when files were saved to disk
  savedLocally?: boolean;
  savedCount?: number;
  savedPath?: string;
};
```

## Related packages

| Package                                                                                                                                    | Description                                   |
| ------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------- |
| [`@backstage-community/plugin-techdocs-editor`](https://www.npmjs.com/package/@backstage-community/plugin-techdocs-editor)                 | Frontend plugin (NFS & classic)               |
| [`@backstage-community/plugin-techdocs-editor-backend`](https://www.npmjs.com/package/@backstage-community/plugin-techdocs-editor-backend) | Backend REST API + VCS providers              |
| [`@backstage-community/plugin-techdocs-editor-react`](https://www.npmjs.com/package/@backstage-community/plugin-techdocs-editor-react)     | Shared React components and API client        |
| [`@backstage-community/plugin-techdocs-editor-node`](https://www.npmjs.com/package/@backstage-community/plugin-techdocs-editor-node)       | Node extension point for custom VCS providers |

## License

Apache-2.0
