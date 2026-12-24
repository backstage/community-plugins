# Proxmox VE 9 demo instance

A **single-node Proxmox VE 9** instance in a container (Debian 13 with the
Proxmox packages, no ISO), to develop and test against the
[Proxmox VE](https://www.proxmox.com/en/proxmox-virtual-environment) REST API.
On first boot it seeds itself with users, groups, roles, ACLs, pools,
storages, VMs, containers and API tokens, and starts a small VM that serves
a web page. [`pve8`](../pve8) is the same for
Proxmox VE 8; both can run at the same time.

> ⚠️ **Demo only.** The container runs privileged and uses well-known
> passwords and API token secrets. The port is only published on localhost.

## Start

Needs Podman 4+ with `podman compose`, about 2 GB of disk for the image and
1 GB of RAM. Root is not needed; the running VM needs `/dev/kvm` on the host.

```bash
podman compose up -d --build
podman ps                                   # wait for "healthy"
```

The first build downloads the Proxmox VE packages, which takes a few minutes.
The container is healthy once the seeding has finished:

- **Web UI / API**: <https://localhost:8009> (self-signed certificate)
- **Login**: user name `root`, password `proxmox`, realm _Linux PAM standard
  authentication_
- **Web server of the VM `web-01`**: <http://localhost:8089>

```bash
podman compose down                         # stop, and forget all changes
podman compose build --pull --no-cache      # update to the latest Proxmox VE 9
```

Nothing is persisted: every `up` after a `down` starts with the seeded data
again.

## Seeded data

### Users and permissions

| User                | Password       | Group      | Permissions                                                                   |
| ------------------- | -------------- | ---------- | ----------------------------------------------------------------------------- |
| `root@pam`          | `proxmox`      | –          | Everything                                                                    |
| `alice@pve`         | `alice12345`   | `admins`   | `Administrator` on `/`                                                        |
| `bob@pve`           | `bob1234567`   | `devops`   | `PVEVMAdmin` + `VMOperator` on `/vms`, `PVEDatastoreUser` on `/storage/local` |
| `carol@pve`         | `carol12345`   | `readonly` | `PVEAuditor` on `/`                                                           |
| `svc-backstage@pve` | _(token only)_ | –          | `BackstageAuditor` on `/`                                                     |

In the login dialog of the web UI, enter the bare user name (`alice`) and
pick the realm in the dropdown: _Proxmox VE authentication server_ for the
`@pve` users. The full `alice@pve` form is only for the API.

Custom roles:

- **`BackstageAuditor`**: `VM.Audit, Sys.Audit, Datastore.Audit, Pool.Audit`,
  the read-only set a catalog integration needs
- **`VMOperator`**: `VM.Audit, VM.PowerMgmt, VM.Console`

### API tokens

| Token                        | Secret                                 | Access                              |
| ---------------------------- | -------------------------------------- | ----------------------------------- |
| `root@pam!full-access`       | `00000000-0000-4000-8000-000000000001` | full admin (inherits `root@pam`)    |
| `svc-backstage@pve!readonly` | `00000000-0000-4000-8000-000000000002` | `BackstageAuditor` on `/` (own ACL) |
| `bob@pve!vm-admin`           | `00000000-0000-4000-8000-000000000003` | `PVEVMAdmin` on `/vms` (own ACL)    |
| `carol@pve!auditor`          | `00000000-0000-4000-8000-000000000004` | read-only (inherits `carol@pve`)    |

### Guests, pools and storages

| Resource         | ID  | Details                                                    |
| ---------------- | --- | ---------------------------------------------------------- |
| VM `web-01`      | 101 | 2 cores / 128 MB, tags `web;dev`, pool `pool-dev`, running |
| VM `db-01`       | 102 | 4 cores / 4 GB, tags `db;prod`, pool `pool-prod`           |
| LXC `cache-01`   | 201 | 512 MB, tags `cache;dev`, pool `pool-dev`                  |
| LXC `proxy-01`   | 202 | 1 GB, tags `proxy;prod`, pool `pool-prod`                  |
| Storage `local`  | –   | dir storage, all content types                             |
| Storage `backup` | –   | dir storage for backups                                    |

`web-01` is running, and starts with the instance: a Debian kernel with a
busybox web server, whose port 80 is published at <http://localhost:8089>.
It can be stopped and started through the API. The other guests are
configuration only: every list, config and status call shows them as
`stopped`, and they cannot be started.

## Testing the API

The node is called `pve`. `-k` accepts the self-signed certificate; see the
[API viewer](https://pve.proxmox.com/pve-docs/api-viewer/) for all endpoints.

```bash
PVE_URL=https://localhost:8009/api2/json
FULL_ACCESS='Authorization: PVEAPIToken=root@pam!full-access=00000000-0000-4000-8000-000000000001'
READONLY='Authorization: PVEAPIToken=svc-backstage@pve!readonly=00000000-0000-4000-8000-000000000002'
VM_ADMIN='Authorization: PVEAPIToken=bob@pve!vm-admin=00000000-0000-4000-8000-000000000003'

curl -ks -H "$READONLY" "$PVE_URL/version" | jq
curl -ks -H "$READONLY" "$PVE_URL/cluster/resources" | jq
curl -ks -H "$READONLY" "$PVE_URL/nodes/pve/qemu/101/config" | jq
curl -ks -H "$FULL_ACCESS" "$PVE_URL/access/users" | jq

# The read-only token may not write: 403
curl -ks -H "$READONLY" -X POST "$PVE_URL/nodes/pve/qemu/101/status/start" \
  -o /dev/null -w '%{http_code}\n'

# Bob's token is scoped to /vms: it sees the VMs, but no other users
curl -ks -H "$VM_ADMIN" "$PVE_URL/nodes/pve/qemu" | jq
curl -ks -H "$VM_ADMIN" "$PVE_URL/access/users" | jq
```

With user name and password, a session gets a ticket cookie, and needs the
CSRF prevention token to write:

```bash
DATA=$(curl -ks -d username=alice@pve -d password=alice12345 "$PVE_URL/access/ticket")
TICKET=$(echo "$DATA" | jq -r .data.ticket)
CSRF=$(echo "$DATA" | jq -r .data.CSRFPreventionToken)

curl -ks -b "PVEAuthCookie=$TICKET" -H "CSRFPreventionToken: $CSRF" \
  -X PUT "$PVE_URL/pools/pool-dev" -d "comment=updated via API" | jq
```

The Proxmox CLIs are available inside the container:

```bash
podman exec pve9 pvesh get /cluster/resources
podman exec pve9 pveum user list
podman exec pve9 qm list
```

## Using it from Backstage

The workspace [`app-config.yaml`](../app-config.yaml) has this instance as
the connection "Local Proxmox VE 9", next to the one of [`pve8`](../pve8):
`yarn start` in the workspace root ingests both into the catalog with the
`readonly` token and runs the Proxmox actions with the `full-access` token.
Start both instances to try the dev app with two connections; one alone
works as well.

## How it works

- [`proxmox/Containerfile`](proxmox/Containerfile) installs `pve-manager`
  from the `pve-no-subscription` repository and masks the services that
  cannot work in a container.
- The first stage of the Containerfile builds the kernel and the initramfs
  that `web-01` boots, with [`proxmox/web-01-init`](proxmox/web-01-init) as
  its init process. QEMU forwards port 8080 of the container to it.
- [`proxmox/pve-seed.sh`](proxmox/pve-seed.sh) creates the test data on first
  boot, run by `pve-seed.service`. Change it to add your own data, then
  `podman compose down && podman compose up -d --build`. Its log:
  `podman exec pve9 journalctl -u pve-seed`.
- If port 8009 or 8089 is taken, change the mapping in
  [`compose.yaml`](compose.yaml).
