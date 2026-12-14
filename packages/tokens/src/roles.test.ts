// SPDX-License-Identifier: Apache-2.0
// Contract test (frozen): roles.json is complete, consistent and covers every legacy name.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

interface Formula {
  ref?: string;
  mix?: [string, string];
  p?: number;
}
interface Role {
  name: string;
  family: string;
  overridable: boolean;
  derived: boolean;
  alpha?: boolean;
  derivation?: { dark?: Formula; light?: Formula };
  legacy: { lacydon: string[]; tranibor: string[] };
}
interface RolesFile {
  schema_version: number;
  families: { id: string }[];
  roles: Role[];
  scales: { name: string; css: string }[];
  legacy: { lacydon: Record<string, string>; tranibor: Record<string, string> };
}

const read = (rel: string): unknown => JSON.parse(readFileSync(new URL(rel, import.meta.url), 'utf8'));
const file = read('./roles.json') as RolesFile;
const tranibor = read('../test/fixtures/tranibor-roles.json') as string[];
const lacydon = read('../test/fixtures/lacydon-color-names.json') as string[];
const byName = new Map(file.roles.map((role) => [role.name, role]));

describe('roles.json', () => {
  it('has exactly 101 overridable colour roles and 5 fixed ones', () => {
    expect(file.roles.filter((r) => r.overridable)).toHaveLength(101);
    expect(file.roles.filter((r) => !r.overridable).map((r) => r.name)).toEqual([
      'overlay',
      'highlight',
      'shadow',
      'shadow-soft',
      'scroll-hint',
    ]);
  });

  it('breaks down by family as the plan says', () => {
    const count: Record<string, number> = {};
    for (const role of file.roles) count[role.family] = (count[role.family] ?? 0) + 1;
    expect(count).toEqual({
      surface: 6,
      line: 3,
      text: 3,
      accent: 6,
      agent: 5,
      status: 25,
      identity: 32,
      series: 5,
      ansi: 16,
      elevation: 5,
    });
  });

  it('has unique names and known families', () => {
    expect(byName.size).toBe(file.roles.length);
    const families = new Set(file.families.map((f) => f.id));
    for (const role of file.roles) expect(families.has(role.family)).toBe(true);
  });

  it('maps every one of the 87 tranibor roles to a graal role', () => {
    expect(tranibor).toHaveLength(87);
    for (const name of tranibor) {
      const target = file.legacy.tranibor[name];
      expect(target, `tranibor role ${name}`).toBeDefined();
      expect(byName.has(target as string), `${name} -> ${target}`).toBe(true);
      expect(byName.get(target as string)?.legacy.tranibor).toContain(name);
    }
  });

  it('maps every lacydon --color-* name to a graal role', () => {
    expect(lacydon).toHaveLength(82);
    for (const name of lacydon) {
      const target = file.legacy.lacydon[name];
      expect(target, `lacydon colour ${name}`).toBeDefined();
      expect(byName.has(target as string), `${name} -> ${target}`).toBe(true);
      expect(byName.get(target as string)?.legacy.lacydon).toContain(name);
    }
  });

  it('keeps the per-role legacy lists and the top-level maps consistent', () => {
    for (const source of ['lacydon', 'tranibor'] as const) {
      const fromRoles: Record<string, string> = {};
      for (const role of file.roles) for (const name of role.legacy[source]) fromRoles[name] = role.name;
      expect(fromRoles).toEqual(file.legacy[source]);
    }
  });

  it('has an acyclic derivation graph over existing roles', () => {
    for (const mode of ['dark', 'light'] as const) {
      const deps = (role: Role): string[] => {
        const f = role.derivation?.[mode];
        if (!f) return [];
        return f.ref ? [f.ref] : (f.mix ?? []).filter((x) => byName.has(x));
      };
      const state = new Map<string, 1 | 2>();
      const visit = (name: string, trail: string[]): void => {
        if (state.get(name) === 2) return;
        expect(state.get(name), `cycle ${[...trail, name].join(' > ')}`).toBeUndefined();
        state.set(name, 1);
        for (const dep of deps(byName.get(name) as Role)) visit(dep, [...trail, name]);
        state.set(name, 2);
      };
      for (const role of file.roles) visit(role.name, []);
    }
  });

  it('flags as derived exactly the roles that have a derivation', () => {
    for (const role of file.roles) {
      expect(role.derived, role.name).toBe(Boolean(role.derivation?.dark ?? role.derivation?.light));
    }
  });

  it('declares the scales', () => {
    expect(file.scales.map((s) => s.name)).toContain('radius-control');
    expect(file.schema_version).toBe(1);
  });
});
