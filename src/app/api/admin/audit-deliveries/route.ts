import { z } from "zod";
import { auth } from "@/auth";
import { hasAdminIdentity } from "@/lib/auth/authorization";
import { auditLeadSchema, deliver, outstanding } from "@/lib/audit-delivery";
import { prisma } from "@/lib/prisma";

const headers = { "Cache-Control": "private, no-store" };
const empty = (status: number) => new Response(null, { status, headers });

export async function GET(request: Request) {
  if (!hasAdminIdentity((await auth())?.user)) return empty(403);
  const after = new URL(request.url).searchParams.get("after");
  if (after && !z.string().uuid().safeParse(after).success) return empty(400);
  const events = await prisma.systemEvent.findMany({
    where: { ...outstanding, ...(after ? { id: { gt: after } } : {}) },
    select: { id: true, message: true, createdAt: true },
    orderBy: { id: "asc" },
    take: 50,
  });
  return Response.json(events, { headers });
}

export async function POST(request: Request) {
  if (!hasAdminIdentity((await auth())?.user)) return empty(403);
  if (request.headers.get("origin") !== new URL(request.url).origin ||
      request.headers.get("content-type") !== "application/json") return empty(403);
  const input = z.object({ id: z.string().uuid() }).strict().safeParse(await request.json().catch(() => null));
  if (!input.success) return empty(400);
  const event = await prisma.systemEvent.findFirst({
    where: { ...outstanding, id: input.data.id },
    select: { metadata: true },
  });
  if (!event) return empty(404);
  const lead = auditLeadSchema.safeParse(event.metadata);
  if (!lead.success) return empty(409);
  return empty(await deliver(input.data.id, lead.data) ? 204 : 503);
}
