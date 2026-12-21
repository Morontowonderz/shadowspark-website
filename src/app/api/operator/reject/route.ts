import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { hasAdminIdentity } from "@/lib/auth/authorization";

export async function PATCH(req: Request) {
  const session = await auth();
  if (!hasAdminIdentity(session?.user)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { leadId } = await req.json();
    if (!leadId) {
      return NextResponse.json({ error: "leadId is required" }, { status: 400 });
    }

    const result = await prisma.lead.updateMany({
      where: { id: leadId, status: { not: "MANUAL_TRANSFER_PENDING" } },
      data: { status: "REJECTED", demoApproved: false },
    });
    if (result.count !== 1) return NextResponse.json({ error: "Lead not found or manual transfer must be reconciled first" }, { status: 409 });
    const lead = await prisma.lead.findUnique({ where: { id: leadId }, include: { demo: true } });

    return NextResponse.json({ ok: true, lead });
  } catch {
    return NextResponse.json({ error: "Rejection failed" }, { status: 500 });
  }
}
