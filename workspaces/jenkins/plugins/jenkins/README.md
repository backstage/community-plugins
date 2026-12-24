# Jenkins Plugin (Alpha)

Website: [https://jenkins.io/](https://jenkins.io/)

<img src="./src/assets/last-master-build.png"  alt="Last master build"/>
<img src="./src/assets/folder-results.png"  alt="Folder results"/>
<img src="./src/assets/build-details.png"  alt="Build details"/>
<img src="./src/assets/jobrun-table.png"  alt="Job builds records"/>
<img src="./src/assets/dynamic-columns.png"  alt="Modify Table Columns"/>

## Setup

1. If you have a standalone app (you didn't clone this repo), then do

```bash
# From your Backstage root directory
yarn --cwd packages/app add @backstage-community/plugin-jenkins
```

2. Add and configure the [jenkins-backend](../jenkins-backend) plugin according to it's instructions

3. Add the `EntityJenkinsContent` extension to the `CI/CD` page and `EntityLatestJenkinsRunCard` to the `overview` page in the app (or wherever you'd prefer):

Note that if you configured a custom JenkinsInfoProvider in step 2, you may need a custom isJenkinsAvailable. Also if you're transitioning to a new default branch name, you can pass multiple branch names as a comma-separated list and it will check for each branch name.

```tsx
// In packages/app/src/components/catalog/EntityPage.tsx
import {
  EntityJenkinsContent,
  EntityLatestJenkinsRunCard,
  isJenkinsAvailable,
} from '@backstage-community/plugin-jenkins';

// You can add the tab to any number of pages, the service page is shown as an
// example here
const serviceEntityPage = (
  <EntityLayout>
    <EntityLayout.Route path="/" title="Overview">
      {/* ... */}
      <EntitySwitch>
        <EntitySwitch.Case if={isJenkinsAvailable}>
          <Grid item sm={6}>
            <EntityLatestJenkinsRunCard
              branch="main,master"
              variant="gridItem"
            />
          </Grid>
        </EntitySwitch.Case>
        {/* ... */}
      </EntitySwitch>
    </EntityLayout.Route>
    {/* other tabs... */}
    <EntityLayout.Route path="/ci-cd" title="CI/CD">
      <EntitySwitch>
        <EntitySwitch.Case if={isJenkinsAvailable}>
          <EntityJenkinsContent />
        </EntitySwitch.Case>
        {/* ... */}
      </EntitySwitch>
    </EntityLayout.Route>
    {/* ... */}
  </EntityLayout>
);
```

If you are using Backstage's [new frontend system](https://backstage.io/docs/frontend-system/), simply import `jenkinsPlugin` in your `App.tsx` and add it to your app's `features` array:

```typescript
import jenkinsPlugin from '@backstage-community/plugin-jenkins/alpha';

// ...

export const app = createApp({
  features: [
    // ...
    jenkinsPlugin,
    // ...
  ],
});
```

4. Run app with `yarn start`
5. Add the Jenkins folder annotation to your `catalog-info.yaml`.

Currently, this plugin only supports folders and Git SCM.
Note that if you configured a custom JenkinsInfoProvider in step 2, you may need to use a different annotation scheme here

```yaml
apiVersion: backstage.io/v1alpha1
kind: Component
metadata:
  name: 'your-component'
  description: 'a description'
  annotations:
    # Unprefixed jobs use the default instance; prefixed jobs use that named instance.
    jenkins.io/job-full-name: 'folder-name/project-name,production:folder-name/project-name'

spec:
  type: service
  lifecycle: experimental
  owner: your-name
```

The deprecated `jenkins.io/github-folder` annotation takes precedence over `jenkins.io/job-full-name`, so remove it from entities that use the new annotation.

7. Register your component

8. Click the component in the catalog. You should now see Jenkins builds, and a
   last build result for your master build.

## Features

- View all runs inside a folder
- Last build status for specified branch
- View summary of a build
- View and operate jobs from multiple Jenkins instances on the same entity

When the jobs of an entity come from more than one Jenkins instance, the projects table adds an Instance column. The same job full name can appear on multiple instances; build details, run history, console logs, and retries are resolved using both the instance name and job full name. If you pass your own `columns`, add one with `field: 'instanceName'` to show the instance.

Links to a build or to its history carry the instance in the `instanceName` query parameter. Older links without it keep working for entities that use a single instance. Once an entity uses several, they resolve to the `default` instance, even if the job is on another one, and fail if the entity has no job on `default`.

If some instances cannot be reached, the table still shows the jobs of the others, with a warning that names each failing instance and its error. If none can be reached, the table shows the error instead of an empty list.

## Limitations

- Only works with organization folder projects backed by GitHub
- No pagination support currently

## EntityJobRunsTable

- View all builds of a particular job
- shows average build time for successful builds

## Modify Columns of EntityJenkinsContent

- now you can pass down column props to show the columns/metadata as per your use case.

```tsx
export const generatedColumns: TableColumn[] = [
  {
    title: 'Timestamp',
    field: 'lastBuild.timestamp',
    render: (row: Partial<Project>) => (
      <>
        <Typography paragraph>
          {`
            ${new Date(row.lastBuild?.timestamp).toLocaleDateString()}
            ${new Date(row.lastBuild?.timestamp).toLocaleTimeString()}
            `}
        </Typography>
      </>
    ),
  },
]

// ...
<EntityJenkinsContent columns={generatedColumns}/>
// ...
```

## Modify the title

To change the default title text, simply use the `title` property:

```tsx
<EntityJenkinsContent title="Jenkins build history" />

<EntityLatestJenkinsRunCard
  branch="main"
  variant="gridItem"
  title="Latest production build"
/>

// Here it is possible to use a function to concatenate the branch name
<EntityLatestJenkinsRunCard
  branch="main"
  variant="gridItem"
  title={(branch: string) => `Latest ${branch} build`}
/>
```
