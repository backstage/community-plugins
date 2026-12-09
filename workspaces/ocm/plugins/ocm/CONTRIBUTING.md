# Setting up the development environment for OCM plugin

Run `yarn start` from the workspace root for the New Frontend System, or `yarn start:legacy` for the old frontend system, then navigate to `http://localhost:3000/ocm`.

To start a development setup in isolation with a faster setup and hot reloads, complete the following steps:

1. Run the `ocm-backend` plugin in the `plugins/ocm-backend` directory by executing the following command:

   ```console
   yarn start
   ```

2. Run the `ocm` frontend plugin in the `plugins/ocm` directory using the following command:

   ```console
   yarn start
   ```

   For the legacy frontend system:

   ```console
   yarn start:legacy
   ```

The previous steps are meant for local development and you can find the setup inside the `./dev` directories of the individual plugins.
