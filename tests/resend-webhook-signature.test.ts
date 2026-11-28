import { createHmac } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { emailEventCreate, updateLeadEngagementMock } = vi.hoisted(() => ({
  emailEventCreate: vi.fn(),
  updateLeadEngagementMock: vi.fn(),
}));

vi.mock('@/lib/prisma', () => ({ prisma: { emailEvent: { create: emailEventCreate } } }));
vi.mock('@/lib/scoring/engagement-scorer', () => ({ updateLeadEngagement: updateLeadEngagementMock }));

import { NextRequest } from 'next/server';
import { verifyResendWebhook } from '@/lib/email/resend-webhook-signature';
import { POST } from '@/app/api/webhooks/resend/route';

// Published Svix example (also shown in Resend's "Verify webhook requests" docs).
const SVIX_SECRET = 'whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw';
const SVIX_ID = 'msg_p5jXN8AQM9LWM0D4loKWxJek';
const SVIX_TIMESTAMP = '1614265330';
const SVIX_PAYLOAD = '{"test": 2432232314}';
const SVIX_SIGNATURE = 'v1,g0hM9SsE+OTPJTGt/tmIKtSyZlE3uFJELVlNIOLJ1OE=';

function sign(secret: string, id: string, timestamp: string, payload: string): string {
  const key = Buffer.from(secret.replace(/^whsec_/, ''), 'base64');
  return `v1,${createHmac('sha256', key).update(`${id}.${timestamp}.${payload}`).digest('base64')}`;
}

describe('verifyResendWebhook (Svix scheme)', () => {
  const headers = { id: SVIX_ID, timestamp: SVIX_TIMESTAMP, signature: SVIX_SIGNATURE };
  const now = Number(SVIX_TIMESTAMP);

  it('accepts the published Svix example', () => {
    expect(verifyResendWebhook(SVIX_PAYLOAD, headers, SVIX_SECRET, now)).toBe(true);
  });

  it('accepts when one of several space-separated signatures matches', () => {
    const multi = { ...headers, signature: `v1,bm90LXRoaXMtb25l ${SVIX_SIGNATURE}` };
    expect(verifyResendWebhook(SVIX_PAYLOAD, multi, SVIX_SECRET, now)).toBe(true);
  });

  it('rejects a modified payload', () => {
    expect(verifyResendWebhook('{"test": 1}', headers, SVIX_SECRET, now)).toBe(false);
  });

  it('rejects a wrong secret', () => {
    expect(
      verifyResendWebhook(SVIX_PAYLOAD, headers, 'whsec_' + Buffer.from('other-secret').toString('base64'), now),
    ).toBe(false);
  });

  it('rejects a timestamp outside the 5-minute window (replay)', () => {
    expect(verifyResendWebhook(SVIX_PAYLOAD, headers, SVIX_SECRET, now + 301)).toBe(false);
    expect(verifyResendWebhook(SVIX_PAYLOAD, headers, SVIX_SECRET, now - 301)).toBe(false);
    expect(verifyResendWebhook(SVIX_PAYLOAD, headers, SVIX_SECRET, now + 299)).toBe(true);
  });

  it.each([
    ['missing svix-id', { ...headers, id: null }],
    ['missing svix-timestamp', { ...headers, timestamp: null }],
    ['missing svix-signature', { ...headers, signature: null }],
    ['non-v1 signature', { ...headers, signature: SVIX_SIGNATURE.replace('v1,', 'v2,') }],
    ['hex HMAC (old custom scheme)', {
      ...headers,
      signature: createHmac('sha256', SVIX_SECRET).update(SVIX_PAYLOAD).digest('hex'),
    }],
  ])('rejects %s', (_label, badHeaders) => {
    expect(verifyResendWebhook(SVIX_PAYLOAD, badHeaders, SVIX_SECRET, now)).toBe(false);
  });

  it.each([undefined, null, '', '  '])('rejects everything when the secret is %j', (secret) => {
    expect(verifyResendWebhook(SVIX_PAYLOAD, headers, secret, now)).toBe(false);
  });
});

describe('POST /api/webhooks/resend', () => {
  const secret = 'whsec_' + Buffer.from('route-test-signing-secret-0123456789').toString('base64');
  const payload = JSON.stringify({
    type: 'email.opened',
    created_at: '2026-11-28T12:00:00.000Z',
    data: { headers: [{ name: 'X-Lead-Id', value: 'lead-1' }], created_at: '2026-11-28T12:00:00.000Z' },
  });

  function request(headers: Record<string, string>, body = payload) {
    return new NextRequest('http://localhost/api/webhooks/resend', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body,
    });
  }

  function signedHeaders(body = payload) {
    const id = 'msg_route_test';
    const timestamp = String(Math.floor(Date.now() / 1000));
    return { 'svix-id': id, 'svix-timestamp': timestamp, 'svix-signature': sign(secret, id, timestamp, body) };
  }

  beforeEach(() => {
    vi.stubEnv('RESEND_WEBHOOK_SECRET', secret);
    emailEventCreate.mockReset();
    emailEventCreate.mockResolvedValue({});
    updateLeadEngagementMock.mockReset();
    updateLeadEngagementMock.mockResolvedValue(undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('records the event for a correctly signed Resend (Svix) request', async () => {
    const response = await POST(request(signedHeaders()));

    expect(response.status).toBe(200);
    expect(emailEventCreate).toHaveBeenCalledWith({
      data: { leadId: 'lead-1', type: 'opened', metadata: { link: undefined, timestamp: '2026-11-28T12:00:00.000Z' } },
    });
    expect(updateLeadEngagementMock).toHaveBeenCalledTimes(1);
  });

  it('returns 401 for an unsigned request', async () => {
    const response = await POST(request({}));

    expect(response.status).toBe(401);
    expect(emailEventCreate).not.toHaveBeenCalled();
  });

  it('returns 401 for a forged signature', async () => {
    const headers = { ...signedHeaders(), 'svix-signature': 'v1,' + Buffer.alloc(32).toString('base64') };
    const response = await POST(request(headers));

    expect(response.status).toBe(401);
    expect(emailEventCreate).not.toHaveBeenCalled();
  });

  it('returns 401 when the body was changed after signing', async () => {
    const response = await POST(request(signedHeaders(), payload.replace('email.opened', 'email.clicked')));

    expect(response.status).toBe(401);
    expect(emailEventCreate).not.toHaveBeenCalled();
  });

  it('returns 401 without leaking config when RESEND_WEBHOOK_SECRET is unset', async () => {
    vi.stubEnv('RESEND_WEBHOOK_SECRET', '');
    const response = await POST(request(signedHeaders()));

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: 'Invalid signature' });
    expect(emailEventCreate).not.toHaveBeenCalled();
  });
});
