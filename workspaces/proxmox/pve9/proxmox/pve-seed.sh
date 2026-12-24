# Seeds the Proxmox VE demo instance with test data on first boot, run by
# pve-seed.service: storages, roles, groups, users, ACLs, pools, guests and
# API tokens with well-known secrets.

until pvesh get /version >/dev/null 2>&1; do sleep 2; done

# Storages
mkdir -p /srv/pve-backup
pvesm set local --content iso,vztmpl,snippets,backup,images,rootdir
pvesm add dir backup --path /srv/pve-backup --content backup --prune-backups keep-last=3

# Roles, groups, users
pveum role add BackstageAuditor --privs VM.Audit,Sys.Audit,Datastore.Audit,Pool.Audit
pveum role add VMOperator --privs VM.Audit,VM.PowerMgmt,VM.Console

pveum group add admins --comment "Full administrators"
pveum group add devops --comment "VM administrators (scoped to /vms)"
pveum group add readonly --comment "Read-only auditors"

pveum user add alice@pve --password alice12345 --groups admins \
  --firstname Alice --lastname Admin --email alice@example.com
pveum user add bob@pve --password bob1234567 --groups devops \
  --firstname Bob --lastname Builder --email bob@example.com
pveum user add carol@pve --password carol12345 --groups readonly \
  --firstname Carol --lastname Reader --email carol@example.com
pveum user add svc-backstage@pve --comment "Service account for Backstage (token only)"

# API tokens. privsep 0: the token inherits the permissions of its user;
# privsep 1: it only has the permissions granted to the token itself.
pveum user token add root@pam full-access --privsep 0
pveum user token add svc-backstage@pve readonly --privsep 1
pveum user token add bob@pve vm-admin --privsep 1
pveum user token add carol@pve auditor --privsep 0

# Replace the generated token secrets with well-known ones, so that the
# examples in the README can be copied. Never do this on a real host.
cat > /etc/pve/priv/token.cfg <<TOKENS
root@pam!full-access 00000000-0000-4000-8000-000000000001
svc-backstage@pve!readonly 00000000-0000-4000-8000-000000000002
bob@pve!vm-admin 00000000-0000-4000-8000-000000000003
carol@pve!auditor 00000000-0000-4000-8000-000000000004
TOKENS

# Permissions
pveum acl modify / --groups admins --roles Administrator
pveum acl modify / --groups readonly --roles PVEAuditor
pveum acl modify /vms --groups devops --roles PVEVMAdmin,VMOperator
pveum acl modify /storage/local --groups devops --roles PVEDatastoreUser
pveum acl modify / --users svc-backstage@pve --roles BackstageAuditor
pveum acl modify / --tokens 'svc-backstage@pve!readonly' --roles BackstageAuditor
pveum acl modify /vms --tokens 'bob@pve!vm-admin' --roles PVEVMAdmin

# Pools
pveum pool add pool-dev --comment "Development workloads"
pveum pool add pool-prod --comment "Production-ish workloads"

# Virtual machines. web-01 runs: it boots the kernel and the initramfs that
# the Containerfile builds, and QEMU forwards port 8080 of this container to
# its port 80.
qm create 101 --name web-01 --memory 128 --cores 2 --ostype l26 --onboot 1 \
  --tags "web;dev" --pool pool-dev \
  --description "Seeded test VM (dev web server)" \
  --args "-kernel /usr/share/web-01/vmlinuz -initrd /usr/share/web-01/initrd.gz -netdev user,id=web,hostfwd=tcp::8080-:80 -device virtio-net-pci,netdev=web"
qm start 101
qm create 102 --name db-01 --memory 4096 --cores 4 --ostype l26 \
  --net0 virtio,bridge=vmbr0 --tags "db;prod" --pool pool-prod \
  --description "Seeded test VM (prod database)"

# Containers: written as config files, as "pct create" needs an OS template.
make_ct() {
  cat > "/etc/pve/lxc/$1.conf" <<CONFIG
arch: amd64
cores: 1
hostname: $2
memory: $3
net0: name=eth0,bridge=vmbr0,ip=dhcp,hwaddr=BC:24:11:00:02:${1:1},type=veth
ostype: debian
rootfs: local:$1/vm-$1-disk-0.raw,size=4G
swap: 256
tags: $4
unprivileged: 1
CONFIG
  pvesh set "/pools/$5" --vms "$1"
}
make_ct 201 cache-01 512 "cache;dev" pool-dev
make_ct 202 proxy-01 1024 "proxy;prod" pool-prod

touch /var/lib/pve-seed-done
