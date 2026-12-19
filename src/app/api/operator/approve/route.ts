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

    const approved = await prisma.$transaction(async (tx) => {
      const changed = await tx.lead.updateMany({
        where: { id: leadId, status: { not: "MANUAL_TRANSFER_PENDING" } },
        data: { status: "APPROVED", demoApproved: true },
      });
      if (changed.count !== 1) return false;
      await tx.demo.updateMany({ where: { leadId }, data: { approved: true } });
      return true;
    });
    if (!approved) return NextResponse.json({ error: "Lead not found or manual transfer must be reconciled first" }, { status: 409 });

    const lead = await prisma.lead.findUnique({
      where: { id: leadId },
      include: { demo: true },
    });

    return NextResponse.json({ ok: true, lead });
  } catch {
    return NextResponse.json({ error: "Approval failed" }, { status: 500 });
  }
}
