import { NextResponse } from "next/server";

// The legacy public flow has no authenticated lead ownership or server-priced
// checkout. Keep it unavailable until a verified payment flow replaces it.
export async function POST(_req: Request) {
  void _req;
  return NextResponse.json({ error: "Online checkout is unavailable. Contact ShadowSpark for payment instructions." }, { status: 503 });
}
