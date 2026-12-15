// Revenue Concierge demo replies for the home page section.
// Order: deterministic guardrails -> Gemini (only when GEMINI_API_KEY is set) -> scripted reply.
// Every path returns 200 with a usable reply for valid input; it never surfaces a model error.

import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateText } from "ai";
import { z } from "zod";

import {
  applyGuardrails,
  CONCIERGE_NICHES,
  conciergeSystemPrompt,
  groundedReply,
  type ConciergeNiche,
} from "@/lib/concierge/scenarios";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

// Same alias as /api/chat: new AI Studio keys 404 on pinned flash versions.
const GEMINI_MODEL = "gemini-flash-latest";
const LLM_TIMEOUT_MS = 6_000;
const MAX_BODY_BYTES = 8_000;
const MAX_MESSAGE_CHARS = 500;

const requestSchema = z
  .object({
    niche: z.enum(CONCIERGE_NICHES).default("ac"),
    message: z.string().trim().min(1).max(MAX_MESSAGE_CHARS),
    activeStep: z.number().int().min(0).max(10).optional(),
    history: z
      .array(
        z
          .object({
            direction: z.enum(["in", "out"]),
            text: z.string().max(MAX_MESSAGE_CHARS * 2),
          })
          .strict(),
      )
      .max(12)
      .optional(),
  })
  .strict();

type HistoryTurn = { direction: "in" | "out"; text: string };

async function geminiReply(
  niche: ConciergeNiche,
  message: string,
  history: HistoryTurn[],
): Promise<string | null> {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (!geminiKey) return null;

  try {
    const google = createGoogleGenerativeAI({ apiKey: geminiKey });
    const { text } = await generateText({
      model: google(GEMINI_MODEL),
      system: conciergeSystemPrompt(niche),
      messages: [
        ...history.slice(-6).map((turn) => ({
          role: turn.direction === "in" ? ("user" as const) : ("assistant" as const),
          content: turn.text.slice(0, MAX_MESSAGE_CHARS),
        })),
        { role: "user" as const, content: message },
      ],
      maxOutputTokens: 220,
      temperature: 0.2,
      maxRetries: 0,
      abortSignal: AbortSignal.timeout(LLM_TIMEOUT_MS),
    });
    const reply = text.trim();
    return reply ? reply.slice(0, 800) : null;
  } catch (error) {
    console.error("[concierge-demo] model reply failed; using scripted reply", {
      name: error instanceof Error ? error.name : "Error",
    });
    return null;
  }
}

/**
 * Returns one demo concierge reply for a sample business.
 *
 * @param request - JSON body { niche, message, history? }.
 * @returns 200 with a reply, 400 on invalid input, 413 if too large, 429 when rate limited.
 */
export async function POST(request: Request): Promise<Response> {
  try {
    const limit = await rateLimit(request, "concierge-demo", 12, "1 m");
    if (!limit.success) {
      return Response.json({ error: "Too many requests" }, { status: 429, headers: limit.headers });
    }
  } catch {
    console.error("[concierge-demo] rate-limit check failed; continuing request");
  }

  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (declaredLength > MAX_BODY_BYTES) {
    return Response.json({ error: "Request too large" }, { status: 413 });
  }

  let raw: string;
  try {
    raw = await request.text();
  } catch {
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }
  if (new TextEncoder().encode(raw).length > MAX_BODY_BYTES) {
    return Response.json({ error: "Request too large" }, { status: 413 });
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Validation failed", fields: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const { niche, message, history = [] } = parsed.data;

  const guardrail = applyGuardrails(niche, message);
  if (guardrail) return Response.json(guardrail);

  const llm = await geminiReply(niche, message, history);
  return Response.json(groundedReply(niche, message, llm));
}
