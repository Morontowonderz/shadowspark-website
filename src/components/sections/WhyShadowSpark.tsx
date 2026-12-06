'use client';

import { useEffect, useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { Coins, Database, Lock, Scale } from 'lucide-react';

import { trackMetaEvent } from '@/components/meta-events';

const differentiators = [
  {
    icon: Database,
    title: 'Balanced Naira Ledgers',
    description:
      'Validate balanced double-entry transaction records and operator-visible audit trails in a structured 4-week sandbox before full rollout.',
  },
  {
    icon: Scale,
    title: 'Regulatory Control Mapping',
    description:
      'Map CBN KYC tiers, NDPA consent logs, and audit evidence directly to operator review queues during pilot onboarding.',
  },
  {
    icon: Lock,
    title: 'Identity & Consent Controls',
    description:
      'Test BVN and NIN verification boundaries, timestamped consent capture, and evidence logs in an isolated environment.',
  },
  {
    icon: Coins,
    title: 'Structured Asset Workflows',
    description:
      'Evaluate collateral tracking and repayment schedules alongside core loan operations prior to live deployment.',
  },
];

/** Presents structured pilot capabilities for Nigerian lending workflows. */
export function WhyShadowSpark() {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.2 });

  useEffect(() => {
    if (isInView) {
      trackMetaEvent('WhyShadowSparkView', { location: 'home_page' });
    }
  }, [isInView]);

  return (
    <section ref={ref} id='why' className='bg-slate-950 py-16 sm:py-20 lg:py-24'>
      <div className='mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'>
        <div className='mb-12 text-center'>
          <span className='text-xs font-semibold uppercase tracking-widest text-amber-500'>
            Pilot program
          </span>
          <h2 className='mt-4 text-3xl font-bold text-white sm:text-4xl'>
            Validate Financial Workflows Before Production
          </h2>
          <p className='mx-auto mt-4 max-w-2xl text-base text-slate-400'>
            ShadowSpark pilot scopes combine Naira double-entry ledgers, explicit operator
            sign-off, and measurable 4-week acceptance criteria.
          </p>
        </div>

        <div className='grid gap-6 sm:grid-cols-2 lg:grid-cols-4'>
          {differentiators.map((item, index) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: index * 0.08 }}
              className='rounded-xl border border-slate-700 bg-slate-900 p-6 transition-colors hover:border-slate-600 hover:bg-slate-800'
            >
              <div className='mb-4 inline-flex rounded-lg bg-amber-500/10 p-3'>
                <item.icon className='h-6 w-6 text-amber-500' />
              </div>
              <h3 className='text-lg font-semibold text-slate-100'>{item.title}</h3>
              <p className='mt-2 text-sm leading-relaxed text-slate-400'>
                {item.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
