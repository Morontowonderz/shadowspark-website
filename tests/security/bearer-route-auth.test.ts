import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Every Prisma model method resolves to an empty result; tests only care
// whether the auth guard lets the request reach the database.
const { prismaCalls } = vi.hoisted(() => ({ prismaCalls: [] as string[] }));

vi.mock('@/lib/prisma', () => {
  const model = (name: string) =>
    new Proxy(
      {},
      {
        get: (_target, method: string) => async () => {
          prismaCalls.push(`${name}.${method}`);
          return method.startsWith('find') && method.endsWith('Many') ? [] : null;
        },
      },
    );
  return {
    prisma: new Proxy({}, { get: (_target, name: string) => model(name) }),
  };
});
vi.mock('@/auth', () => ({ auth: vi.fn(async () => null) }));
vi.mock('@/lib/email', () => ({ sendEmail: vi.fn() }));
vi.mock('@/components/email/EmailTemplate', () => ({ EmailTemplate: () => null }));
vi.mock('@/lib/sniper/queue', () => ({ sniperQueue: { add: vi.fn() } }));
vi.mock('@mendable/firecrawl-js', () => ({ default: class {} }));
vi.mock('@google/generative-ai', () => ({ GoogleGenerativeAI: class {} }));

import { hasValidBearerToken } from '@/lib/auth/bearer-token';
import { GET as operatorLeads } from '@/app/api/operator/leads/route';
import { GET as operatorMetrics } from '@/app/api/operator/metrics/route';
import { POST as sniperDiscard } from '@/app/api/sniper/discard/route';
import { POST as sniperFire } from '@/app/api/sniper/fire/route';
import { POST as sniperIngest } from '@/app/api/sniper/ingest/route';
import { POST as sniperWorker } from '@/app/api/sniper/worker/route';

type Handler = (request: Request) => Promise<Response>;

const routes: Array<{ name: string; envKey: string; handler: Handler; method: 'GET' | 'POST'; url: string }> = [
  { name: 'GET /api/operator/leads?format=json', envKey: 'MOBILE_OPERATOR_KEY', handler: operatorLeads, method: 'GET', url: 'http://localhost/api/operator/leads?format=json' },
  { name: 'GET /api/operator/metrics?format=json', envKey: 'MOBILE_OPERATOR_KEY', handler: operatorMetrics, method: 'GET', url: 'http://localhost/api/operator/metrics?format=json' },
  { name: 'POST /api/sniper/discard', envKey: 'MOBILE_OPERATOR_KEY', handler: sniperDiscard, method: 'POST', url: 'http://localhost/api/sniper/discard' },
  { name: 'POST /api/sniper/fire', envKey: 'MOBILE_OPERATOR_KEY', handler: sniperFire, method: 'POST', url: 'http://localhost/api/sniper/fire' },
  { name: 'POST /api/sniper/ingest', envKey: 'INGEST_API_KEY', handler: sniperIngest, method: 'POST', url: 'http://localhost/api/sniper/ingest' },
  { name: 'POST /api/sniper/worker', envKey: 'WORKER_SECRET', handler: sniperWorker as Handler, method: 'POST', url: 'http://localhost/api/sniper/worker' },
];

const ENV_KEYS = ['MOBILE_OPERATOR_KEY', 'INGEST_API_KEY', 'WORKER_SECRET'];
const REAL_SECRET = 'a-long-random-test-secret-0123456789abcdef';

function call(route: (typeof routes)[number], authorization?: string) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (authorization !== undefined) headers.authorization = authorization;
  return route.handler(
    new Request(route.url, {
      method: route.method,
      headers,
      body: route.method === 'POST' ? '{}' : undefined,
    }),
  );
}

describe('hasValidBearerToken', () => {
  it.each([undefined, null, '', '   '])('denies everything when the secret is %j', (secret) => {
    expect(hasValidBearerToken('Bearer undefined', secret)).toBe(false);
    expect(hasValidBearerToken('Bearer ', secret)).toBe(false);
    expect(hasValidBearerToken('Bearer null', secret)).toBe(false);
    expect(hasValidBearerToken(null, secret)).toBe(false);
  });

  it('accepts only the exact secret with the Bearer scheme', () => {
    expect(hasValidBearerToken(`Bearer ${REAL_SECRET}`, REAL_SECRET)).toBe(true);
    expect(hasValidBearerToken(REAL_SECRET, REAL_SECRET)).toBe(false);
    expect(hasValidBearerToken(`bearer ${REAL_SECRET}`, REAL_SECRET)).toBe(false);
    expect(hasValidBearerToken(`Bearer ${REAL_SECRET}x`, REAL_SECRET)).toBe(false);
    expect(hasValidBearerToken('Bearer wrong', REAL_SECRET)).toBe(false);
    expect(hasValidBearerToken(undefined, REAL_SECRET)).toBe(false);
  });
});

describe.each(routes)('$name auth', (route) => {
  const saved: Record<string, string | undefined> = {};

  beforeEach(() => {
    prismaCalls.length = 0;
    for (const key of ENV_KEYS) saved[key] = process.env[key];
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
  });

  afterEach(() => {
    for (const key of ENV_KEYS) {
      if (saved[key] === undefined) delete process.env[key];
      else process.env[key] = saved[key];
    }
    vi.restoreAllMocks();
  });

  it(`returns 401 for "Bearer undefined" when ${route.envKey} is unset`, async () => {
    delete process.env[route.envKey];
    const response = await call(route, 'Bearer undefined');
    expect(response.status).toBe(401);
    expect(prismaCalls).toEqual([]);
  });

  it(`returns 401 for "Bearer " when ${route.envKey} is blank`, async () => {
    process.env[route.envKey] = '';
    const response = await call(route, 'Bearer ');
    expect(response.status).toBe(401);
    expect(prismaCalls).toEqual([]);
  });

  it('returns 401 without an Authorization header', async () => {
    process.env[route.envKey] = REAL_SECRET;
    const response = await call(route);
    expect(response.status).toBe(401);
    expect(prismaCalls).toEqual([]);
  });

  it('returns 401 for a wrong token', async () => {
    process.env[route.envKey] = REAL_SECRET;
    const response = await call(route, 'Bearer not-the-secret');
    expect(response.status).toBe(401);
    expect(prismaCalls).toEqual([]);
  });

  it('lets the correct token past the auth guard', async () => {
    process.env[route.envKey] = REAL_SECRET;
    const response = await call(route, `Bearer ${REAL_SECRET}`);
    expect(response.status).not.toBe(401);
  });
});
