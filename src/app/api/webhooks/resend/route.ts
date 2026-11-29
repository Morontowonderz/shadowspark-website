import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { updateLeadEngagement } from '@/lib/scoring/engagement-scorer';
import { verifyResendWebhook } from '@/lib/email/resend-webhook-signature';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const body = await req.text();
  const signingSecret = process.env.RESEND_WEBHOOK_SECRET;
  if (!signingSecret?.trim()) {
    console.error('[Resend Webhook] RESEND_WEBHOOK_SECRET is not configured; rejecting webhook');
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
  }

  const verified = verifyResendWebhook(
    body,
    {
      id: req.headers.get('svix-id'),
      timestamp: req.headers.get('svix-timestamp'),
      signature: req.headers.get('svix-signature'),
    },
    signingSecret,
  );
  if (!verified) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
  }

  const event = JSON.parse(body);
  const { type, data } = event;

  const leadId = data.headers?.find((h: { name: string; value: string }) => h.name === 'X-Lead-Id')?.value;
  if (!leadId) return NextResponse.json({ received: true });

  const eventMap: Record<string, string> = {
    'email.opened': 'opened',
    'email.clicked': 'clicked',
    'email.bounced': 'bounced',
    'email.delivered': 'delivered'
  };

  const eventType = eventMap[type];

  if (eventType) {
    const metadata = { link: data.click?.link, timestamp: data.created_at };
    
    await prisma.emailEvent.create({
      data: {
        leadId,
        type: eventType,
        metadata,
      },
    });

    if (eventType === 'opened' || eventType === 'clicked') {
      await updateLeadEngagement(leadId, eventType, metadata).catch(err => {
        console.error('[SCORING ENGINE ERROR]', err);
      });
    }
  }

  return NextResponse.json({ received: true });
}
