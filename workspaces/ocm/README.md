# OCM Plugin for Backstage

The Open Cluster Management (OCM) plugin integrates your [Backstage](https://backstage.io) instance with the `MultiClusterHub` and `MultiCluster` engines of OCM. It discovers managed clusters as catalog Resources and surfaces cluster status, node health, versions, and compute capacity on entity pages.

## Plugins

- [Frontend plugin (`@backstage-community/plugin-ocm`)](https://github.com/backstage/community-plugins/blob/main/workspaces/ocm/plugins/ocm/README.md)
- [Backend plugin (`@backstage-community/plugin-ocm-backend`)](https://github.com/backstage/community-plugins/blob/main/workspaces/ocm/plugins/ocm-backend/README.md)

## Development

Configure an Open Cluster Management cluster via envvars or create a `app-config.local.yaml`.

See `app-config.yaml` > `catalog.providers.ocm.env`.

To start the New Frontend System dev app, run:

```sh
yarn install
yarn start
```

To start the legacy frontend system dev app, run:

```sh
yarn install
yarn start:legacy
```
