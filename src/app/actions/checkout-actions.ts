"use server";

const unavailable = "Online checkout is unavailable. Contact ShadowSpark for payment instructions.";

export async function processCheckout(_leadId: string, _data: {
  companyName: string;
  goal: string;
  leadVolume: string;
  painPoint: string;
  packageId: string;
  termsAccepted: boolean;
}): Promise<{ paymentUrl: string }> {
  void _leadId;
  void _data;
  throw new Error(unavailable);
}

export async function getLeadForPayment(_leadId: string): Promise<{ email: string | null; status: string }> {
  void _leadId;
  throw new Error(unavailable);
}

// Client callbacks are not proof of settlement. Only a verified webhook or an
// explicitly authorized, reconciled manual transfer may record payment success.
export async function verifyPayment(_leadId: string, _reference: string) {
  void _leadId;
  void _reference;
  return { success: false, error: "Payment not confirmed. Contact ShadowSpark for support." };
}
