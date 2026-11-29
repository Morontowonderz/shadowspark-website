import crypto from "crypto";

const BASE = "https://api.paystack.co";

function authHeader() {
  return { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` };
}

export async function getPaystackBalance(): Promise<number> {
  if (process.env.PAYMENTS_ENABLED !== "true") return 0;

  const res = await fetch(`${BASE}/balance`, { headers: authHeader() });
  const data = await res.json();
  if (!data.status) throw new Error("Failed to fetch Paystack balance");

  const ngnBalance = data.data.find((b: { currency: string; balance: number }) => b.currency === "NGN");
  const balance: number = ngnBalance?.balance ?? 0;
  console.log("[Paystack:balance] NGN balance:", balance, "kobo");
  return balance;
}

export async function initiateTransfer(
  amountKobo: number,
  recipientCode: string,
  reason: string
): Promise<{ transferCode: string; reference: string }> {
  if (process.env.PAYMENTS_ENABLED !== "true") {
    throw new Error("Payments are disabled. Set PAYMENTS_ENABLED=true to enable disbursements.");
  }

  if (!Number.isInteger(amountKobo) || amountKobo <= 0) {
    throw new Error(`Amount must be a positive integer (kobo). Got: ${amountKobo}`);
  }

  const balance = await getPaystackBalance();
  if (balance < amountKobo) {
    throw new Error(
      `Insufficient Paystack balance. Required: ${amountKobo} kobo, Available: ${balance} kobo`
    );
  }

  const reference = `trf_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;

  const res = await fetch(`${BASE}/transfer`, {
    method: "POST",
    headers: { ...authHeader(), "Content-Type": "application/json" },
    body: JSON.stringify({
      source: "balance",
      amount: amountKobo,
      recipient: recipientCode,
      reason,
      reference,
    }),
  });

  const data = await res.json();
  if (!data.status) throw new Error(`Transfer failed: ${data.message}`);

  console.log("[Paystack:transfer] Initiated transfer %s for %d kobo", reference, amountKobo);
  return { transferCode: data.data.transfer_code, reference };
}

export type PaystackTransaction = {
  status: string;
  reference: string;
  amount: number;
  currency: string;
};

/**
 * Looks up a transaction on Paystack's own API (server-side, secret key).
 * This is the only trustworthy source for whether a charge succeeded and for
 * how much: anything the browser reports can be forged.
 * Throws when the secret key is missing or Paystack does not confirm the lookup.
 */
export async function verifyPaystackTransaction(reference: string): Promise<PaystackTransaction> {
  const secretKey = process.env.PAYSTACK_SECRET_KEY?.trim();
  if (!secretKey) {
    throw new Error("PAYSTACK_SECRET_KEY is not configured");
  }

  const res = await fetch(`${BASE}/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${secretKey}` },
    cache: "no-store",
  });
  const body = await res.json().catch(() => null);

  if (!res.ok || !body?.status || !body.data) {
    throw new Error(`Paystack verification failed (HTTP ${res.status})`);
  }

  return {
    status: String(body.data.status ?? ""),
    reference: String(body.data.reference ?? ""),
    amount: Number(body.data.amount),
    currency: String(body.data.currency ?? ""),
  };
}
