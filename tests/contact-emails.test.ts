import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const contactEmail = 'stephen@shadowspark-tech.com';
const contactSurfaces = [
  ['src/app/api/chat/route.ts', 1, false],
  ['src/components/sections/EnterpriseContact.tsx', 2, true],
  ['src/app/(marketing)/cookies/page.tsx', 3, true],
  ['src/app/(marketing)/privacy/page.tsx', 3, true],
  ['src/app/(marketing)/security/page.tsx', 2, true],
  ['src/app/(marketing)/terms/page.tsx', 3, true],
] as const;

describe('public contact email addresses', () => {
  it.each(contactSurfaces)('%s uses the approved contact email', async (file, count, hasMailto) => {
    const source = await readFile(path.join(process.cwd(), file), 'utf8');

    expect(source.split(contactEmail)).toHaveLength(count + 1);
    expect(source).not.toMatch(/(?:hello|privacy|security|legal)@shadowspark\.(?:tech|ng)\b/);
    if (hasMailto) {
      expect(source).toContain(`href="mailto:${contactEmail}"`);
    }
  });
});
