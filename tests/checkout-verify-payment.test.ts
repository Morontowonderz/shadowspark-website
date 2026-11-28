import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { paymentCreate, paymentFindUnique, leadUpdate, systemEventCreate } = vi.hoisted(() => ({
  paymentCreate: vi.fn(),
  paymentFindUnique: vi.fn(),
  leadUpdate: vi.fn(),
  systemEventCreate: vi.fn(),
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    payment: { create: paymentCreate, findUnique: paymentFindUnique },
    lead: { update: leadUpdate, findUnique: vi.fn() },
    systemEvent: { create: systemEventCreate },
  },
}));

import { verifyPayment } from '@/app/actions/checkout-actions';

const LEAD_ID = 'lead-abc';
const REFERENCE = `shadowspark_${LEAD_ID}_1764300000000`;

function paystackResponse(data: Record<string, unknown>, ok = true, status = 200) {
  return {
    ok,
    status,
    json: async () => ({ status: ok, message: ok ? 'Verification successful' : 'Error', data }),
  };
}

function expectNothingRecorded() {
  expect(paymentCreate).not.toHaveBeenCalled();
  expect(leadUpdate).not.toHaveBeenCalled();
  expect(systemEventCreate).not.toHaveBeenCalled();
}

describe('verifyPayment server action', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.stubEnv('PAYMENTS_ENABLED', 'true');
    vi.stubEnv('PAYSTACK_SECRET_KEY', 'sk_test_example');
    for (const mock of [paymentCreate, paymentFindUnique, leadUpdate, systemEventCreate]) {
      mock.mockReset();
      mock.mockResolvedValue({});
    }
    paymentFindUnique.mockResolvedValue(null);
    fetchMock = vi.fn().mockResolvedValue(
      paystackResponse({ status: 'success', reference: REFERENCE, amount: 100, currency: 'NGN' })
    );
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('refuses when payments are disabled and never calls Paystack', async () => {
    vi.stubEnv('PAYMENTS_ENABLED', 'false');

    const result = await verifyPayment(LEAD_ID, REFERENCE);

    expect(result.success).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
    expectNothingRecorded();
  });

  it('refuses when the Paystack secret key is missing (fails closed)', async () => {
    vi.stubEnv('PAYSTACK_SECRET_KEY', '');

    const result = await verifyPayment(LEAD_ID, REFERENCE);

    expect(result.success).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
    expectNothingRecorded();
  });

  it('rejects a made-up reference without asking Paystack', async () => {
    const result = await verifyPayment(LEAD_ID, 'anything-i-like');

    expect(result.success).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
    expectNothingRecorded();
  });

  it("rejects another lead's reference", async () => {
    const result = await verifyPayment('lead-other', REFERENCE);

    expect(result.success).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
    expectNothingRecorded();
  });

  it('rejects when Paystack reports the charge as not successful', async () => {
    fetchMock.mockResolvedValue(
      paystackResponse({ status: 'abandoned', reference: REFERENCE, amount: 100, currency: 'NGN' })
    );

    const result = await verifyPayment(LEAD_ID, REFERENCE);

    expect(result.success).toBe(false);
    expectNothingRecorded();
  });

  it('rejects when Paystack does not know the reference', async () => {
    fetchMock.mockResolvedValue(paystackResponse({}, false, 400));

    const result = await verifyPayment(LEAD_ID, REFERENCE);

    expect(result.success).toBe(false);
    expectNothingRecorded();
  });

  it('rejects an underpaid charge', async () => {
    fetchMock.mockResolvedValue(
      paystackResponse({ status: 'success', reference: REFERENCE, amount: 50, currency: 'NGN' })
    );

    const result = await verifyPayment(LEAD_ID, REFERENCE);

    expect(result.success).toBe(false);
    expectNothingRecorded();
  });

  it('records the payment only after Paystack confirms it, using the server-side amount', async () => {
    const result = await verifyPayment(LEAD_ID, REFERENCE);

    expect(result).toEqual({ success: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`https://api.paystack.co/transaction/verify/${REFERENCE}`);
    expect(init.headers.Authorization).toBe('Bearer sk_test_example');
    expect(paymentCreate).toHaveBeenCalledWith({
      data: { amount: 100, status: 'success', reference: REFERENCE, leadId: LEAD_ID },
    });
    expect(leadUpdate).toHaveBeenCalledWith({
      where: { id: LEAD_ID },
      data: { status: 'Paid - Awaiting Deployment', paymentRef: REFERENCE },
    });
    expect(systemEventCreate).toHaveBeenCalledTimes(1);
  });

  it('treats a repeat call for an already-recorded payment as success without new writes', async () => {
    paymentFindUnique.mockResolvedValue({ leadId: LEAD_ID, status: 'success', reference: REFERENCE });

    const result = await verifyPayment(LEAD_ID, REFERENCE);

    expect(result).toEqual({ success: true });
    expect(fetchMock).not.toHaveBeenCalled();
    expectNothingRecorded();
  });
});
