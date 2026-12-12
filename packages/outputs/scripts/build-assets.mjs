// SPDX-License-Identifier: Apache-2.0
// After tsc: the generated stylesheets and the package files the CLI reads at run time go into dist/.
import { chmodSync, cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');

cpSync(join(root, 'keycloak/template'), join(dist, 'keycloak/template'), { recursive: true });
mkdirSync(join(dist, 'standalone'), { recursive: true });
cpSync(join(root, 'standalone/classes.css'), join(dist, 'standalone/classes.css'));

const { standaloneCss } = await import('../dist/standalone.js');
writeFileSync(join(dist, 'standalone.css'), standaloneCss());
writeFileSync(join(dist, 'standalone-auto.css'), standaloneCss({ auto: true }));
chmodSync(join(dist, 'cli.js'), 0o755);
