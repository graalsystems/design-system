#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Keeps the role enum of the two theme schemas in sync with packages/tokens/src/roles.json, so that
// the schemas cannot drift from the roles.
//
//   node scripts/gen-schema-roles.mjs           rewrite $defs.Role.enum in both schemas
//   node scripts/gen-schema-roles.mjs --check   exit 1 (and change nothing) when a schema is out of date
//
// The enum is the list of the roles of roles.json whose `overridable` flag is true, in file order.
// The schemas are written back as JSON.stringify(schema, null, 2) + "\n".
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const ROLES = join(root, 'packages/tokens/src/roles.json');
const SCHEMAS = ['theme.schema.json', 'theme.resolved.schema.json'].map((name) =>
  join(root, 'packages/theme/schema', name),
);

const check = process.argv.includes('--check');
const known = new Set(['--check']);
for (const arg of process.argv.slice(2)) {
  if (!known.has(arg)) {
    process.stderr.write(`gen-schema-roles: unknown option ${arg}\n`);
    process.exit(1);
  }
}

const roles = JSON.parse(readFileSync(ROLES, 'utf8')).roles.filter((role) => role.overridable);
const enumeration = roles.map((role) => role.name);
if (new Set(enumeration).size !== enumeration.length) {
  process.stderr.write('gen-schema-roles: duplicate role name in roles.json\n');
  process.exit(1);
}

let stale = 0;
for (const file of SCHEMAS) {
  const current = readFileSync(file, 'utf8');
  const schema = JSON.parse(current);
  schema.$defs.Role.enum = enumeration;
  const expected = `${JSON.stringify(schema, null, 2)}\n`;
  if (expected === current) continue;
  stale += 1;
  if (check)
    process.stderr.write(
      `gen-schema-roles: ${file} is out of date (run node scripts/gen-schema-roles.mjs)\n`,
    );
  else writeFileSync(file, expected);
}

if (check && stale > 0) process.exit(1);
process.stdout.write(
  check
    ? `gen-schema-roles: schemas up to date (${enumeration.length} roles)\n`
    : `gen-schema-roles: ${enumeration.length} roles written to ${SCHEMAS.length} schemas (${stale} changed)\n`,
);
