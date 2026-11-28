import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { createLeadMock } = vi.hoisted(() => ({ createLeadMock: vi.fn() }));

vi.mock('@/lib/lead-service', () => ({ createLead: createLeadMock }));

import { NextRequest } from 'next/server';
import { POST } from '@/app/api/lead/route';

const storedLead = {
  id: 'lead-123',
  email: 'existing@example.com',
  phoneNumber: '+2348012345678',
  status: 'PAID',
  paymentRef: 'shadowspark_lead-123_1700000000000',
  metadata: { message: 'private enquiry text' },
};

function leadRequest(body: string): NextRequest {
  return new NextRequest('http://localhost/api/lead', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
  });
}

describe('POST /api/lead', () => {
  beforeEach(() => {
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
    createLeadMock.mockReset();
    createLeadMock.mockResolvedValue({ success: true, lead: storedLead });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns a generic receipt and never echoes the stored lead', async () => {
    const response = await POST(
      leadRequest(JSON.stringify({ email: 'existing@example.com', source: 'test' }))
    );

    expect(response.status).toBe(200);
    const text = await response.text();
    expect(JSON.parse(text)).toEqual({ success: true });
    expect(text).not.toContain('lead-123');
    expect(text).not.toContain('+2348012345678');
    expect(text).not.toContain('shadowspark_lead-123');
    expect(text).not.toContain('private enquiry text');
    expect(createLeadMock).toHaveBeenCalledWith({
      email: 'existing@example.com',
      metadata: { source: 'test' },
    });
  });

  it('rejects a request without an email', async () => {
    const response = await POST(leadRequest(JSON.stringify({ source: 'test' })));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'Email is required' });
    expect(createLeadMock).not.toHaveBeenCalled();
  });

  it('returns a generic error without internal details when saving fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    createLeadMock.mockRejectedValue(new Error('connect ECONNREFUSED 10.0.0.5:5432'));

    const response = await POST(leadRequest(JSON.stringify({ email: 'a@example.com' })));

    expect(response.status).toBe(500);
    const text = await response.text();
    expect(JSON.parse(text)).toEqual({ error: 'Failed to process lead' });
    expect(text).not.toContain('ECONNREFUSED');
  });
});
