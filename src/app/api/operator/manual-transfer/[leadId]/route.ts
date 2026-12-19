import { auth } from "@/auth";
import { hasAdminIdentity } from "@/lib/auth/authorization";
import { confirmManualTransfer, issueManualTransfer, ManualTransferError, manualTransferBody } from "@/lib/manual-transfer";

export const runtime = "nodejs";

export async function POST(request: Request, { params }: { params: Promise<{ leadId: string }> }) {
  const session = await auth();
  if (!hasAdminIdentity(session?.user)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  if (request.headers.get("sec-fetch-site") === "cross-site" || !request.headers.get("content-type")?.startsWith("application/json")) {
    return Response.json({ error: "Invalid request" }, { status: 403 });
  }
  let raw: string;
  try { raw = await request.text(); } catch { return Response.json({ error: "Invalid body" }, { status: 400 }); }
  if (new TextEncoder().encode(raw).length > 4096) return Response.json({ error: "Request too large" }, { status: 413 });
  let body: unknown;
  try { body = JSON.parse(raw); } catch { return Response.json({ error: "Invalid body" }, { status: 400 }); }
  const parsed = manualTransferBody.safeParse(body);
  const { leadId } = await params;
  if (!parsed.success || !leadId) return Response.json({ error: "Invalid manual transfer request" }, { status: 400 });
  try {
    const result = parsed.data.action === "issue"
      ? await issueManualTransfer(leadId, parsed.data.amountNgn, session.user.id)
      : await confirmManualTransfer(leadId, parsed.data.paymentId, parsed.data.receivedNgn, parsed.data.bankReference, session.user.id);
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof ManualTransferError) return Response.json({ error: error.message }, { status: error.status });
    const code = typeof error === "object" && error !== null && "code" in error ? error.code : undefined;
    if (code === "P2002" || code === "P2034") return Response.json({ error: "Concurrent or duplicate payment activity. Refresh and reconcile before retrying." }, { status: 409 });
    console.error("[manual-transfer] operation failed", { code: typeof code === "string" ? code : undefined });
    return Response.json({ error: "Manual transfer operation failed" }, { status: 500 });
  }
}
