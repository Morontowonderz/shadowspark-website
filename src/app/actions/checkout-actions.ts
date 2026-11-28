"use server";
import { prisma } from "@/lib/prisma";
import { verifyPaystackTransaction } from "@/lib/payments/paystack";

// $1 demo deposit, in the smallest currency unit (must match the checkout page).
const DEMO_DEPOSIT_MINOR_UNITS = 100;
const REFERENCE_PATTERN = /^[A-Za-z0-9_.=-]{1,128}$/;

export async function processCheckout(leadId: string, data: { 
  companyName: string; 
  goal: string; 
  leadVolume: string;
  painPoint: string;
  packageId: string; 
  termsAccepted: boolean; 
}) {
  if (!data.termsAccepted) throw new Error("Terms must be accepted");

  const demoDepositAmountKobo = 100; // $1 Demo Deposit (in kobo)
  const demoDepositAmountUsd = 1;
  const mockPaystackLink = `https://checkout.paystack.com/test_${leadId}_${Date.now()}?amount=${demoDepositAmountKobo}`;

  await prisma.lead.update({
    where: { id: leadId },
    data: {
      termsAccepted: true,
      miniAuditData: {
        companyName: data.companyName,
        goal: data.goal,
        leadVolume: data.leadVolume,
        painPoint: data.painPoint,
        selectedPackage: data.packageId,
        demoDepositUsd: demoDepositAmountUsd,
        creditedToFinal: true
      },
      paymentRef: mockPaystackLink,
    }
  });

  return { paymentUrl: mockPaystackLink };
}

export async function getLeadForPayment(leadId: string) {
  const lead = await prisma.lead.findUnique({
    where: { id: leadId },
    select: { email: true, status: true }
  });
  if (!lead) throw new Error("Lead not found");
  return lead;
}

/**
 * Records a demo-deposit payment only after Paystack itself confirms it.
 * Callable from the browser (server action), so nothing the caller sends is
 * trusted: the reference must belong to this lead and Paystack must report a
 * successful charge of at least the deposit amount.
 */
export async function verifyPayment(leadId: string, reference: string) {
  if (process.env.PAYMENTS_ENABLED !== "true") {
    return { success: false, error: "Payments are currently disabled." };
  }

  if (
    typeof leadId !== "string" ||
    !leadId ||
    typeof reference !== "string" ||
    !REFERENCE_PATTERN.test(reference) ||
    !reference.startsWith(`shadowspark_${leadId}_`)
  ) {
    return { success: false, error: "Invalid payment reference." };
  }

  try {
    const existing = await prisma.payment.findUnique({ where: { reference } });
    if (existing) {
      if (existing.leadId === leadId && existing.status === "success") {
        return { success: true };
      }
      return { success: false, error: "Payment could not be verified." };
    }

    const transaction = await verifyPaystackTransaction(reference);
    if (
      transaction.status !== "success" ||
      transaction.reference !== reference ||
      !Number.isInteger(transaction.amount) ||
      transaction.amount < DEMO_DEPOSIT_MINOR_UNITS
    ) {
      console.warn("[VERIFY PAYMENT] Paystack did not confirm a valid deposit", {
        leadId,
        reference,
        status: transaction.status,
        amount: transaction.amount,
        currency: transaction.currency,
      });
      return { success: false, error: "Payment could not be verified." };
    }

    await prisma.payment.create({
      data: {
        amount: transaction.amount,
        status: "success",
        reference,
        leadId,
      }
    });

    await prisma.lead.update({
      where: { id: leadId },
      data: {
        status: "Paid - Awaiting Deployment",
        paymentRef: reference,
      }
    });

    await prisma.systemEvent.create({
      data: {
        type: "PAYMENT_SUCCESS",
        message: `Semantic Engine payment verified with Paystack for lead ${leadId}`,
        metadata: {
          leadId,
          reference,
          amount: transaction.amount,
          currency: transaction.currency,
        }
      }
    });

    return { success: true };
  } catch (error) {
    console.error("[VERIFY PAYMENT ERROR]:", error);
    return { success: false, error: "Failed to verify payment." };
  }
}
