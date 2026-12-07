# Kubernetes actions for Backstage

This module provides [Backstage](https://backstage.io/) template [actions](https://backstage.io/docs/features/software-templates/builtin-actions) for [Kubernetes](https://kubernetes.io/docs/home/).

For contributor setup and local development, see [CONTRIBUTING.md](./CONTRIBUTING.md).

The following actions are currently supported in this module:

- Create a kubernetes namespace

## Installation

Run the following command to install the action package in your Backstage project

```bash
yarn workspace backend add @backstage-community/plugin-scaffolder-backend-module-kubernetes
```

### Installing the action on the backend

Add the following to your `packages/backend/src/index.ts` file:

```ts title="packages/backend/src/index.ts"
const backend = createBackend();

// Add the following line
backend.add(
  import('@backstage-community/plugin-scaffolder-backend-module-kubernetes'),
);

backend.start();
```

## Configuration

Add the Kubernetes actions to your templates, see the [example](./examples/templates/01-kubernetes-template.yaml) file in this repository for complete usage examples

```yaml
action: kubernetes:create-namespace
id: create-kubernetes-namespace
name: Create kubernetes namespace
input:
  namespace: foo
  url: https://api.example.com:6443
  token: ${{ secrets.token }}
  caData: ${{ secrets.caData }}
  labels: app.io/type=ns; app.io/managed-by=org;
```

## Usage

### Action: kubernetes:create-namespace

#### Input

| Parameter Name |  Type   | Required | Description                                                                                       | Example                                |
| -------------- | :-----: | :------: | ------------------------------------------------------------------------------------------------- | -------------------------------------- |
| namespace      | string  |   Yes    | Kubernetes namespace name                                                                         | foo                                    |
| clusterRef     | string  |    No    | Catalog Resource reference. The Resource must be a `kubernetes-cluster` and is read as the caller | resource:default/foo                   |
| url            | string  |    No    | https URL of the Kubernetes API. Plain http is rejected                                           | https://api.foo.redhat.com:6443        |
| token          | string  |  Yes\*   | Kubernetes API bearer token. Required unless `scaffolder.kubernetes.allowUserToken` is false      |                                        |
| skipTLSVerify  | boolean |    No    | If true, certificate verification is skipped and a warning is logged                              | false                                  |
| caData         | string  |    No    | Base64 encoded certificate data                                                                   |                                        |
| labels         | string  |    No    | Labels that will be applied to the namespace                                                      | app.io/type=ns; app.io/managed-by=org; |

\*Not required when the operator sets `scaffolder.kubernetes.allowUserToken: false`. In that mode the action uses the service-account token configured for the API host. A template `token`, `caData`, or `skipTLSVerify: true` is rejected.

Cluster references are resolved with the signed-in user's catalog credentials. The `kubernetes.io/api-server` annotation must be an `https` URL.

### Operator locks

All of these default to the historical behavior. They live under `scaffolder.kubernetes`:

| Key                  | Default | Effect                                                                                                                                  |
| -------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `allowUrl`           | `true`  | `false` rejects a template `url`. The step must use `clusterRef`.                                                                       |
| `allowSkipTlsVerify` | `true`  | `false` rejects template `skipTLSVerify: true`.                                                                                         |
| `allowedHosts`       | unset   | Resolved API host must be listed. The host includes a non-default port. An empty list is treated as unset.                              |
| `allowUserToken`     | `true`  | `false` rejects a template token and template TLS settings, and uses a service-account cluster from `kubernetes.clusterLocatorMethods`. |

Platform-token mode reads existing Kubernetes plugin config. Only `type: config` clusters with `authProvider: serviceAccount`, an `https` URL, and `serviceAccountToken` are used. A cluster reference only supplies the API URL from the catalog annotation. That host must match one of these clusters, which supplies the token, CA, and TLS settings. Anyone who can run the template acts as that service account, so the account should only be allowed to create namespaces. Service-account entries this action cannot use are reported once at startup.

```yaml
scaffolder:
  kubernetes:
    allowUserToken: false
    allowUrl: false
kubernetes:
  clusterLocatorMethods:
    - type: config
      clusters:
        - name: prod
          url: https://api.prod.example.com:6443
          authProvider: serviceAccount
          serviceAccountToken: ${K8S_PROD_TOKEN}
          caData: ${K8S_PROD_CA_DATA}
```

If `allowUserToken` is false and no usable service-account cluster is configured, Backstage still starts. This action logs the error and fails every run before it calls a cluster.

#### Output

This action doesn't have any outputs.
