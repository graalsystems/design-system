// SPDX-License-Identifier: Apache-2.0
import { mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildCases, buildConformance, canonicalJson, runCase, themeHash } from '../src/conformance.js';
import { writeDataFiles } from '../src/data-files.js';
import { bundledBudget } from '../src/validate.js';

const read = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8')) as T;

describe('the conformance suite', () => {
  const suite = buildConformance();

  it('has at least 30 cases with unique names, a description and a verdict each', () => {
    expect(suite.cases.length).toBeGreaterThanOrEqual(30);
    expect(new Set(suite.cases.map((item) => item.name)).size).toBe(suite.cases.length);
    for (const item of suite.cases) {
      expect(item.description.length).toBeGreaterThan(5);
      expect(suite.verdicts[item.name]).toBeDefined();
      expect(Object.hasOwn(suite.hashes, item.name)).toBe(true);
    }
  });

  it('is deterministic: two builds are byte-identical', () => {
    expect(JSON.stringify(buildConformance())).toBe(JSON.stringify(suite));
    expect(JSON.stringify(buildCases())).toBe(JSON.stringify(buildCases()));
  });

  it('verdicts are sorted, de-duplicated violation ids', () => {
    for (const ids of Object.values(suite.verdicts)) {
      expect(ids).toEqual([...new Set(ids)].sort());
    }
  });

  it('a case does not change when it is run again (the runner copies its input)', () => {
    const before = JSON.stringify(suite.cases);
    for (const item of suite.cases) runCase(item);
    expect(JSON.stringify(suite.cases)).toBe(before);
  });

  // The behaviours the brief names, each by case name and expected ids.
  it.each([
    ['valid-acme-example', []],
    ['legacy-tranibor-names', ['legacy.renamed']],
    ['legacy-lacydon-names', ['legacy.renamed']],
    ['legacy-tranibor-conflict', ['legacy.conflict', 'legacy.renamed']],
    ['legacy-graal-names-without-schema-version', []],
    ['legacy-mixed-with-colliding-names', ['legacy.renamed']],
    ['legacy-graal-name-beats-its-alias', ['legacy.conflict', 'legacy.renamed']],
    ['legacy-second-pass-is-a-no-op', []],
    ['extends-graal-night', []],
    ['extends-chain-at-the-limit', []],
    ['extends-chain-too-deep', ['extends.depth']],
    ['extends-cycle', ['extends.cycle']],
    ['unknown-role', ['schema.propertyNames']],
    ['bad-hex', ['schema.pattern']],
    ['budget-gamut-srgb', ['budget.gamut.srgb']],
    ['font-family-injection', ['schema.pattern']],
    ['asset-traversal', ['schema.not', 'schema.pattern']],
    ['layer-disabled', []],
    ['partial-light-only', []],
  ])('%s', (name, ids) => {
    expect(suite.verdicts[name]).toEqual(ids);
  });

  it('a document of graal names without schema_version is not renamed, a mixed one is', () => {
    const themes = suite.themes as Record<string, { tokens: { dark: Record<string, string> } }>;
    expect(themes['legacy-graal-names-without-schema-version']?.tokens.dark).toEqual({
      danger: '#ff6363',
      info: '#60a5fa',
    });
    expect(themes['legacy-mixed-with-colliding-names']?.tokens.dark).toEqual({
      'danger-text': '#ff6363',
      'success-text': '#35d399',
    });
    expect(themes['legacy-graal-name-beats-its-alias']?.tokens.dark).toEqual({ primary: '#222222' });
  });

  it('normalising twice never moves a colour, on every normalise case', () => {
    for (const item of suite.cases) {
      if (item.op !== 'normalise') continue;
      const first = runCase(item);
      const second = runCase({ ...item, theme: first.theme as typeof item.theme });
      expect(second.theme, item.name).toEqual(first.theme);
    }
  });

  it('every budget rule has a case that fails it', () => {
    const failed = new Set(Object.values(suite.verdicts).flat());
    for (const rule of bundledBudget.rules) expect(failed, rule.id).toContain(`budget.${rule.id}`);
  });

  it('a disabled layer gives the same theme as no layer', () => {
    expect(suite.hashes['layer-disabled']).toBe(suite.hashes['valid-acme-example']);
  });

  it('a validate-only case has no theme hash, the others have a sha-256', () => {
    expect(suite.hashes['not-an-object']).toBeNull();
    expect(suite.hashes['valid-acme-example']).toMatch(/^[0-9a-f]{64}$/);
  });

  it('the hash is that of the canonical JSON (sorted keys, no whitespace)', () => {
    expect(canonicalJson({ b: [2, { d: 1, c: 'é' }], a: 1 })).toBe('{"a":1,"b":[2,{"c":"é","d":1}]}');
    expect(themeHash({ a: 1 })).toBe('015abd7f5cc57a2dd94b7590f04ad8084273905ee33ec5cebeae62276a97f862');
    expect(themeHash({ b: 1, a: 2 })).toBe(themeHash({ a: 2, b: 1 }));
    expect(themeHash({ a: 1 })).not.toBe(themeHash({ a: 2 }));
  });

  it('writes the data files for the Python side, byte-identically on two runs', () => {
    const first = mkdtempSync(join(tmpdir(), 'graal-data-'));
    const second = mkdtempSync(join(tmpdir(), 'graal-data-'));
    const written = writeDataFiles(first);
    expect(writeDataFiles(second)).toEqual(written);
    for (const file of written)
      expect(readFileSync(join(first, file))).toEqual(readFileSync(join(second, file)));
    for (const needed of [
      'theme.schema.json',
      'theme.resolved.schema.json',
      'budget.json',
      'roles.json',
      'defaults.json',
      'derivations.json',
      'shipped-themes.json',
      'conformance/verdicts.json',
    ]) {
      expect(written).toContain(needed);
    }
    expect(readdirSync(join(first, 'conformance', 'cases')).length).toBe(suite.cases.length);
    expect(read<Record<string, string[]>>(join(first, 'conformance', 'verdicts.json'))).toEqual(
      suite.verdicts,
    );
    expect(Object.keys(read(join(first, 'shipped-themes.json')))).toEqual(['graal', 'graal-night']);
  });
});
