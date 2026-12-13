// SPDX-License-Identifier: Apache-2.0
// Public entry of @graalsystems/outputs: the generators behind the `graal-outputs` command.
export { buildEmailTheme, buildMjHead, compileMjml, EMAIL_COLOURS, MJ_HEAD_PLACEHOLDER } from './email.js';
export type { Compiled, EmailTheme } from './email.js';
export { diffFileMap, writeFileMap } from './files.js';
export type { FileMap } from './files.js';
export { buildKeycloak, graphiteLogo, injectColours, KEYCLOAK_MAPPING, keycloakColours } from './keycloak.js';
export type { KeycloakOptions } from './keycloak.js';
export { standaloneCss, standaloneWithTheme } from './standalone.js';
export { loadTheme, OutputsError } from './theme-load.js';
export type { LoadedTheme } from './theme-load.js';
