# Design

## Context

Actions are registered in `actions/` against one Proxmox connection, selected by `connection`, with the rights of that connection; none checks a Backstage permission. The HTTP API is different: `GET /inventory`, `/reports` and `/inventory/instances/:instance/health` ask the permission framework for `proxmox.inventory.read`, accept a conditional decision and cut the answer down with `filterInventory`. An action receives the credentials of its caller in its context. The services behind the endpoints (`ProxmoxInventoryService`, `ProxmoxReportService`, `ProxmoxHealthService`) take credentials and an optional filter.

## Goals / Non-Goals

**Goals:** let an agent, or a template, read what a person can see on the Proxmox page — and nothing more.

**Non-Goals:** permission checks on the existing actions (a change of behaviour that needs its own decision); actions for capacity and maintenance (same shape, can follow); pagination beyond a limit.

## Decisions

- **Through the services, with the caller's credentials.** These actions return the same data as the endpoints, so they are held to the same permission; otherwise MCP would be a way around a policy that hides a pool. The decision is made once per invocation by a helper that the router now shares.
- **Registered apart from the others** (`registerProxmoxInventoryActions`), because they need the services, which exist only after the connections were resolved.
- **`connection` is a filter here,** optional as everywhere: without it, all instances. `connectionTitle` in the output names the instances that were asked, comma separated, which keeps the convention that every action says where it acted.
- **`guestType`, not `type`:** the registry test reserves `type` and `kind` so that no action switches behaviour on them; this one filters.
- **Lean output.** Usage figures change by the second and bloat an agent's context; the list has identity, placement, size and status. `limit` caps the list and `total` says what was cut.
- **Health per instance, failures in place:** each instance has either its health or an `error`, so that one dead instance does not hide the others.
- **Under a conditional decision, health is given for the instances the decision covers** as instances — the same rule as the health endpoint.

## Risks / Trade-offs

- **Service credentials are allowed by default** by the permission framework, so a backend that invokes the actions on its own sees everything. That is the framework's rule for service-to-service calls, stated in the documentation.
- **Two families of actions with different rules** (connection rights against caller permission). Documented in one table.
