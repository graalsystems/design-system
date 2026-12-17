#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Builds dist/ from themes/: the resolved JSON and CSS of the shipped themes, the direction, and the
// example theme (CSS, resolved JSON, assets and the deployment folder). Everything goes through the
// `graal-theme` CLI of @graalsystems/theme, so dist/ holds what a customer would get with the same commands.
//
// dist/graal-night/direction.css is themes/graal-night/direction.css followed by the surfaces of
// @graalsystems/tailwind (`surfaces.css`: aurora, grain, offset card), copied in rather than `@import`ed: a
// bare specifier imported from inside a package stylesheet is resolved from the consumer's own tree, where
// @graalsystems/tailwind may sit elsewhere or not at all. The products that import the direction keep
// those classes without a new import.
//
//   dist/graal.json  dist/graal-night.json  dist/graal-night.css  dist/graal-night/direction.css
//   dist/example.json  dist/example/{acme.css, acme.resolved.json, <assets>, folder/}
//
// The example names a font file (inter-display-600.woff2) that the repository does not ship: a customer
// drops its own next to theme.json. The build tolerates the absence: it stages the folder with an empty
// stand-in so the CLI accepts it, and removes the stand-in from the output, with a warning.
import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const packageRoot = fileURLToPath(new URL('..', import.meta.url));
const themesRoot = join(packageRoot, '..', '..', 'themes');
const dist = join(packageRoot, 'dist');
const require = createRequire(import.meta.url);
const cli = join(dirname(require.resolve('@graalsystems/theme/package.json')), 'dist', 'cli.js');

/** Between the direction and the surfaces in dist/graal-night/direction.css. */
const SURFACES_BANNER =
  '\n/* ---- Appended by the build of @graalsystems/themes: @graalsystems/tailwind/surfaces.css ---- */\n\n';

function graalTheme(...args) {
  const result = spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });
  if (result.status !== 0) {
    process.stderr.write(`graal-theme ${args.join(' ')} failed:\n${result.stderr}${result.stdout}`);
    process.exit(1);
  }
  if (result.stderr) process.stderr.write(result.stderr);
}

rmSync(dist, { recursive: true, force: true });
mkdirSync(join(dist, 'graal-night'), { recursive: true });
const scratch = mkdtempSync(join(tmpdir(), 'graal-themes-'));

try {
  // The shipped themes.
  for (const id of ['graal', 'graal-night']) {
    const out = join(scratch, id);
    graalTheme('build', join(themesRoot, id, 'theme.json'), '--out', out);
    copyFileSync(join(out, `${id}.resolved.json`), join(dist, `${id}.json`));
    if (id === 'graal-night') copyFileSync(join(out, `${id}.css`), join(dist, `${id}.css`));
  }
  const direction = readFileSync(join(themesRoot, 'graal-night', 'direction.css'), 'utf8');
  const surfaces = readFileSync(require.resolve('@graalsystems/tailwind/surfaces.css'), 'utf8');
  writeFileSync(join(dist, 'graal-night', 'direction.css'), `${direction}${SURFACES_BANNER}${surfaces}`);

  // The example: staged so that a missing font file does not stop the build.
  const exampleDir = join(themesRoot, '_example');
  const stage = join(scratch, 'example-src');
  mkdirSync(stage);
  for (const name of readdirSync(exampleDir)) {
    if (name !== 'README.md') copyFileSync(join(exampleDir, name), join(stage, name));
  }
  const example = JSON.parse(readFileSync(join(exampleDir, 'theme.json'), 'utf8'));
  const standIns = [];
  for (const font of Object.values(example.fonts ?? {})) {
    for (const face of font.faces ?? []) {
      if (!existsSync(join(stage, face.src))) {
        standIns.push(face.src);
        writeFileSync(join(stage, face.src), '');
        process.stderr.write(
          `build: themes/_example/${face.src} is not in the repository (a customer brings its own font): left out of dist/example\n`,
        );
      }
    }
  }
  const exampleOut = join(dist, 'example');
  graalTheme('build', join(stage, 'theme.json'), '--out', exampleOut);
  graalTheme('folder', join(stage, 'theme.json'), '--out', join(exampleOut, 'folder'));
  for (const name of standIns) {
    rmSync(join(exampleOut, name), { force: true });
    rmSync(join(exampleOut, 'folder', name), { force: true });
  }
  copyFileSync(join(exampleOut, `${example.id}.resolved.json`), join(dist, 'example.json'));
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
process.stdout.write('build: dist/ written\n');
