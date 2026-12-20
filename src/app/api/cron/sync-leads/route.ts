import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const authHeader = (req.headers.get("authorization") || "").trim();
  const secret = (process.env.CRON_SECRET || "").trim();
  if (!secret || authHeader !== ("Bearer " + secret)) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  // No upstream chatbot feed exists yet. Never manufacture customer records.
  return NextResponse.json(
    { success: false, synced: 0, error: "Lead sync is not configured" },
    { status: 503, headers: { "Cache-Control": "no-store" } },
  );
}
