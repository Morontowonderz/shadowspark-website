import { NextResponse } from "next/server";
import type { Prisma } from "@/generated/prisma/client/client";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { hasAdminIdentity } from "@/lib/auth/authorization";

export const dynamic = 'force-dynamic';

type LeadWithDemoAndPayments = Prisma.LeadGetPayload<{
  include: { demo: true; payments: true };
}>;

function normalizeStatus(lead: LeadWithDemoAndPayments) {
  if (lead.status === "MANUAL_TRANSFER_PENDING") return "Transfer Pending";
  if (lead.status === "REJECTED") return "Rejected";
  if (lead.demo?.approved || lead.demoApproved) return "Approved";
  if (lead.demo) return "Demo Generated";
  if (lead.status === "PAID" || lead.paymentRef) return "Paid";
  return "New";
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const format = searchParams.get('format');

  if (format === 'json') {
    const authHeader = request.headers.get('authorization');
    if (authHeader !== `Bearer ${process.env.MOBILE_OPERATOR_KEY}`) {
      return NextResponse.json({ error: "Unauthorized mobile request" }, { status: 401 });
    }

    const leadsData = await prisma.lead.findMany({
      include: { demo: true, payments: true },
      orderBy: { createdAt: "desc" },
      take: 50
    });

    const formattedLeads = leadsData.map((lead: LeadWithDemoAndPayments) => ({
      id: lead.id,
      domain: lead.phoneNumber || "Unknown",
      status: normalizeStatus(lead),
      auditScore: lead.leadScore || 0,
      createdAt: lead.createdAt.toISOString()
    }));

    return NextResponse.json(
      { leads: formattedLeads },
      { headers: { 'Access-Control-Allow-Origin': '*' } }
    );
  }

  const session = await auth();
  if (!hasAdminIdentity(session?.user)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Basic fallback for non-mobile web if needed
  return NextResponse.json({ error: "Use format=json for mobile operator view" }, { status: 400 });
}
