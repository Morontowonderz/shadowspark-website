import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const SCRIPTS = ['deploy_db.sh', 'deploy-cloud-sql.sh'];

describe.each(SCRIPTS)('%s', (script) => {
  const source = readFileSync(path.resolve(__dirname, '../..', script), 'utf8');

  it('does not contain a literal --password value', () => {
    const passwords = [...source.matchAll(/--password[= ]"?([^"\s]*)"?/g)].map((m) => m[1]);
    expect(passwords.length).toBeGreaterThan(0);
    for (const value of passwords) {
      expect(value).toBe('${SHADOWSPARK_DB_PASSWORD}');
    }
  });

  it('does not embed a literal password in a postgres URL', () => {
    const urls = [...source.matchAll(/postgres(?:ql)?:\/\/[^:\s"]+:([^@\s"]+)@/g)].map((m) => m[1]);
    for (const value of urls) {
      expect(value).toBe('${SHADOWSPARK_DB_PASSWORD}');
    }
  });

  it('refuses to run without SHADOWSPARK_DB_PASSWORD', () => {
    expect(source).toMatch(/: "\$\{SHADOWSPARK_DB_PASSWORD:\?/);
  });
});
