import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

const BUSINESS_ID = "1416205687214106";
const WEBHOOK_URL = "https://shadowspark-chatbot-524469712746.europe-central2.run.app/webhooks/whatsapp";
const VERIFY_TOKEN = "ShadowSpark_2026_Final";

async function sendSlackAlert(message: string, system: string = "WhatsApp Bot Health Alert") {
  const SLACK_WEBHOOK = process.env.SLACK_WEBHOOK_URL;
  if (SLACK_WEBHOOK) {
    try {
      await fetch(SLACK_WEBHOOK, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          text: `🚨 *${system}*\n*Status:* FAILED\n*Detail:* ${message}\n*Project:* shadowspark-production-489115` 
        })
      });
    } catch (e) {
      console.error("Failed to send Slack alert:", errorMessage(e));
    }
  }
}

export async function GET(req: Request) {
  const authHeader = (req.headers.get("authorization") || "").trim();
  const secret = (process.env.CRON_SECRET || "").trim();
  const expected = "Bearer " + secret;
  
  if (!secret || authHeader !== expected) {
    console.log("Auth Failure:", { 
      received: authHeader, 
      expected: expected ? "EXISTS" : "MISSING",
      secretLength: secret.length 
    });
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const status: Record<string, string> = {
    timestamp: new Date().toISOString(),
    webhook: "unknown",
    database: "unknown",
    meta_api: "unknown",
    redis: "unknown"
  };

  // 1. Webhook Challenge
  try {
    const res = await fetch(`${WEBHOOK_URL}?hub.mode=subscribe&hub.verify_token=${VERIFY_TOKEN}&hub.challenge=health_check`);
    const data = await res.text();
    if (data === "health_check") {
      status.webhook = "ok";
    } else {
      status.webhook = "failed";
      await sendSlackAlert("Webhook returned unexpected challenge response.");
    }
  } catch (error) {
    status.webhook = "error";
    await sendSlackAlert(`Webhook Unreachable: ${errorMessage(error)}`);
  }

  // 2. Database Connectivity
  try {
    await prisma.$queryRaw`SELECT 1`;
    status.database = "ok";
  } catch (error) {
    status.database = "error";
    await sendSlackAlert(`Database Connection Failed: ${errorMessage(error)}`);
  }

  // 3. Meta API Token Validity
  const META_TOKEN = process.env.META_ACCESS_TOKEN;
  if (META_TOKEN) {
    try {
      const res = await fetch(`https://graph.facebook.com/v21.0/${BUSINESS_ID}?access_token=${META_TOKEN}&fields=name,status`);
      if (res.ok) {
        status.meta_api = "ok";
      } else {
        const errorData = await res.json();
        status.meta_api = "error";
        await sendSlackAlert(`Meta Token Issue: ${errorData.error?.message || "Unknown API error"}`);
      }
    } catch (error) {
      status.meta_api = "error";
      await sendSlackAlert(`Meta Token Issue: ${errorMessage(error)}`);
    }
  }

  // 4. Redis Capacity
  try {
    const { redis } = await import("@/lib/redis");
    const memoryInfo = await redis.info("memory");
    const usedMatch = memoryInfo.match(/used_memory:(\d+)/);
    const maxMatch = memoryInfo.match(/maxmemory:(\d+)/);
    
    if (usedMatch) {
      const usedMemory = parseInt(usedMatch[1], 10);
      // Upstash free tier max memory defaults to 256MB
      const maxMemory = maxMatch && maxMatch[1] !== "0" ? parseInt(maxMatch[1], 10) : 256 * 1024 * 1024;
      
      const usagePercentage = (usedMemory / maxMemory) * 100;
      
      if (usagePercentage > 80) {
        status.redis = "warning";
        await sendSlackAlert(
          `Redis usage is at ${usagePercentage.toFixed(1)}% (${(usedMemory / 1024 / 1024).toFixed(2)}MB). Approaching Upstash free tier limits!`, 
          "Redis Capacity Alert"
        );
      } else {
        status.redis = "ok";
      }
    }
  } catch (error) {
    status.redis = "error";
    await sendSlackAlert(`Redis Connection Failed: ${errorMessage(error)}`, "Redis Health Alert");
  }

  return NextResponse.json(status);
}
