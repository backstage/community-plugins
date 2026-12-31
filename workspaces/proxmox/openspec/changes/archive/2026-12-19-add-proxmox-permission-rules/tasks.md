# Tasks

## 1. Common and node library

- [x] 1.1 Common: resource type name, the two permissions as resource permissions, functions that build and parse resource references, with tests
- [x] 1.2 Node library: resource type and reference, the four rules, conditions and `createProxmoxConditionalDecision`, exported; dependencies; tests

## 2. Backend

- [x] 2.1 Resource lookup for single instances, nodes and guests and for resource references, with tests
- [x] 2.2 Register the resource type with rules and `getResources`; router decides conditionally: filtered inventory, guarded single-resource routes, guarded power requests
- [x] 2.3 Router tests for allow, deny and conditional decisions, and for the permission framework's endpoints

## 3. Frontend

- [x] 3.1 Power menu asks for the permission per guest
- [x] 3.2 Proxmox page shows "not allowed" from the backend's answer instead of asking first; tests

## 4. Verification

- [x] 4.1 READMEs (permissions, rules, a conditional policy example, costs), changesets, API and knip reports
- [x] 4.2 Type check, lint, all tests; check in the dev app with a conditional policy
