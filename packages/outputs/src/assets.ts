// SPDX-License-Identifier: Apache-2.0
/** Where the package's own files (the Keycloak template, the standalone classes) live, from source or from dist. */
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);

/** The directory that holds this package's package.json. */
function findPackageRoot(): string {
  let dir = dirname(fileURLToPath(import.meta.url));
  for (;;) {
    if (existsSync(join(dir, 'package.json'))) return dir;
    const parent = dirname(dir);
    if (parent === dir) throw new Error('@graalsystems/outputs: package.json not found');
    dir = parent;
  }
}

const root = findPackageRoot();

/** The absolute path of a package file: next to package.json in the repository, under dist/ once published. */
export function assetPath(relative: string): string {
  for (const base of [root, join(root, 'dist')]) {
    const candidate = join(base, relative);
    if (existsSync(candidate)) return candidate;
  }
  throw new Error(`@graalsystems/outputs: missing package file ${relative} (run the build first)`);
}

/** Resolves a file of a dependency through its exports map, e.g. `@graalsystems/fonts/files/x.woff2`. */
export const dependencyPath = (specifier: string): string => require.resolve(specifier);

export const readDependency = (specifier: string): Buffer => readFileSync(dependencyPath(specifier));
export const packageRoot = (): string => root;
