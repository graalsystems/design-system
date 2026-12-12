// SPDX-License-Identifier: Apache-2.0
// Zero visual drift: for every role that exists in the former console's tokens.css (kept as a
// fixture), the effective graal value is the same string as the effective console value, in both modes.
import { describe, expect, it } from 'vitest';
import { isInSrgbGamut, parseColor } from '../src/color/index.js';
import { evaluateMode, literalsFor } from '../src/generate.js';
import { formatOklch } from '../src/derive.js';
import { MODES } from '../src/modes.js';
import { ROLES } from '../src/roles-list.js';
import { effectiveColors, readFixture } from './helpers/lacydon.js';
import { readJson, roles, sources } from './helpers/model.js';

const fixture = readFixture();
const lacydonNames = readJson<string[]>('../fixtures/lacydon-color-names.json');
const graalByRole = (mode: 'dark' | 'light'): Map<string, string> =>
  new Map([...evaluateMode(sources, mode)].map(([name, color]) => [name, formatOklch(color)]));

describe.each(MODES)('parity with the former console tokens (%s)', (mode) => {
  const former = effectiveColors(fixture, mode);
  const graal = graalByRole(mode);

  it('the fixture declares exactly the 82 colour names of the contract', () => {
    expect([...former.keys()].sort()).toEqual([...lacydonNames].sort());
  });

  it('every former name resolves to the same string through its graal role', () => {
    const drift: string[] = [];
    for (const name of lacydonNames) {
      const role = roles.legacy.lacydon[name] as string;
      const before = former.get(name);
      const after = graal.get(role);
      if (before !== after) drift.push(`${name} -> ${role}: ${before} != ${after}`);
    }
    expect(drift).toEqual([]);
  });

  it('every graal role that has a former name is covered by the comparison', () => {
    const covered = new Set(lacydonNames.map((name) => roles.legacy.lacydon[name]));
    for (const role of roles.roles) {
      expect(covered.has(role.name), role.name).toBe(role.legacy.lacydon.length > 0);
    }
  });

  it('every colour is inside the sRGB gamut', () => {
    const outside = [...graal].filter(([, value]) => !isInSrgbGamut(parseColor(value))).map(([name]) => name);
    expect(outside).toEqual([]);
  });
});

describe('dark and light modes', () => {
  it('evaluate the same role set, which is the whole of roles.json', () => {
    const dark = [...evaluateMode(sources, 'dark').keys()];
    const light = [...evaluateMode(sources, 'light').keys()];
    expect(dark).toEqual(light);
    expect(dark).toEqual([...ROLES]);
    expect(dark).toHaveLength(106);
  });

  it('the token files hold exactly the roles that have no formula in their mode', () => {
    for (const mode of MODES) {
      const literals = Object.keys(literalsFor(roles, sources[mode], mode));
      const expected = roles.roles.filter((role) => !role.derivation?.[mode]).map((role) => role.name);
      expect(literals).toEqual(expected);
    }
  });

  it('only differ on purpose: every non-derived role has a value in both modes', () => {
    const dark = literalsFor(roles, sources.dark, 'dark');
    const light = literalsFor(roles, sources.light, 'light');
    const onlyDark = Object.keys(dark).filter((name) => !(name in light));
    const onlyLight = Object.keys(light).filter((name) => !(name in dark));
    // A role is a literal in one mode and a formula in the other only where roles.json says so.
    for (const name of [...onlyDark, ...onlyLight]) {
      const derivation = roles.roles.find((role) => role.name === name)?.derivation;
      expect(Object.keys(derivation ?? {}), name).toHaveLength(1);
    }
    expect([...onlyDark, ...onlyLight].sort()).toEqual(
      ['agent-foreground', 'danger-foreground', 'scheduled-text', 'success-text', 'warning-text'].sort(),
    );
  });
});
