// SPDX-License-Identifier: Apache-2.0
// `pnpm e2e -- --trace off` hands the "--" to the script: Playwright would read what follows it as
// test filters. Drop it, and run the suite with the trace off unless the caller says otherwise.
import { spawnSync } from 'node:child_process';

const args = process.argv.slice(2).filter((arg) => arg !== '--');
const flags = args.includes('--trace') ? [] : ['--trace', 'off'];
const result = spawnSync('pnpm', ['exec', 'playwright', 'test', ...flags, ...args], {
  stdio: 'inherit',
});
process.exit(result.status ?? 1);
