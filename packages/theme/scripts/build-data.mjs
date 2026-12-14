#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Build step run after tsc: writes dist/data/ (schemas, budget, tokens data, shipped themes and the
// conformance suite) from the compiled library, so that a Python implementation can be driven by it.
import { fileURLToPath } from 'node:url';
import { writeDataFiles } from '../dist/data-files.js';

const out = fileURLToPath(new URL('../dist/data', import.meta.url));
const written = writeDataFiles(out);
process.stdout.write(`build-data: ${written.length} files written to dist/data\n`);
