// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from 'vitest';
import { cli } from './helpers.js';

describe('graal-outputs usage', () => {
  it('prints the usage and fails with no command', async () => {
    const result = await cli();
    expect(result.code).toBe(1);
    expect(result.err).toContain('graal-outputs keycloak');
    expect(result.err).toContain('graal-outputs email');
    expect(result.err).toContain('graal-outputs standalone');
  });

  it('prints the usage on stdout for --help', async () => {
    const result = await cli('--help');
    expect(result.code).toBe(0);
    expect(result.out).toContain('graal-outputs standalone');
  });

  it('refuses an unknown command, an unknown option and a missing --theme', async () => {
    expect((await cli('nope')).code).toBe(1);
    expect((await cli('standalone', '--bogus')).code).toBe(1);
    const missing = await cli('email', '--out', 'x');
    expect(missing.code).toBe(1);
    expect(missing.err).toContain('--theme');
  });
});
