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

import { createPermission } from '@backstage/plugin-permission-common';

/**
 * Allows reading gateways, backends (MCP servers, agents, LLM providers) and routes.
 *
 * @public
 */
export const agentgatewayReadPermission = createPermission({
  name: 'agentgateway.read',
  attributes: { action: 'read' },
});

/**
 * Allows reading policy details, including authorization rule expressions.
 * Kept separate because CEL rules can reveal identity claims and internal structure.
 *
 * @public
 */
export const agentgatewayPolicyReadPermission = createPermission({
  name: 'agentgateway.policy.read',
  attributes: { action: 'read' },
});

/**
 * All permissions defined by the agentgateway plugin.
 *
 * @public
 */
export const agentgatewayPermissions = [
  agentgatewayReadPermission,
  agentgatewayPolicyReadPermission,
];
