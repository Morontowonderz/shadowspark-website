import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { marketingMetadata, SITE_URL } from '@/lib/seo';

const repositoryRoot = process.cwd();

async function source(relativePath: string): Promise<string> {
  return readFile(path.join(repositoryRoot, relativePath), 'utf8');
}

describe('marketing doctrine', () => {
  it('uses the verified deployed URL for canonical and social metadata', () => {
    const metadata = marketingMetadata(
      '/pricing',
      'Pricing',
      'Pilot pricing and configuration options.',
    );

    expect(SITE_URL).toBe('https://shadowspark-tech.com');
    expect(metadata.metadataBase?.toString()).toBe(`${SITE_URL}/`);
    expect(metadata.alternates?.canonical).toBe(`${SITE_URL}/pricing`);
    expect(metadata.openGraph).toMatchObject({
      title: 'Pricing | ShadowSpark',
      url: `${SITE_URL}/pricing`,
    });
    expect(metadata.twitter).toMatchObject({
      card: 'summary_large_image',
      title: 'Pricing | ShadowSpark',
    });
  });

  it('routes every Sign In link to the dashboard login', async () => {
    const registerPage = await source('src/app/(auth)/register/page.tsx');

    expect(registerPage).toContain('href="/login"');
    expect(registerPage).not.toContain("vercel.app");
  });

  it('marks the public contact submit action for analytics', async () => {
    const contactSection = await source('src/components/sections/CTA.tsx');

    expect(contactSection).toContain("type='submit'");
    expect(contactSection).toContain("data-analytics='contact-submit'");
  });

  it('removes known unsupported customer and pricing claims from audited routes', async () => {
    const auditedFiles = await Promise.all(
      [
        'src/app/(marketing)/about/page.tsx',
        'src/app/(marketing)/pricing/page.tsx',
        'src/components/sections/About.tsx',
        'src/components/sections/CaseStudy.tsx',
        'src/components/sections/FinalCTA.tsx',
        'src/components/sections/Pricing.tsx',
        'src/components/sections/SovereignDashboardPreview.tsx',
      ].map(source),
    );
    const auditedText = auditedFiles.join('\n');

    expect(auditedText).not.toContain('Join Nigerian lenders already using ShadowSpark');
    expect(auditedText).not.toContain('platform powers loan origination');
    expect(auditedText).not.toContain('MOST POPULAR');
    expect(auditedText).not.toContain('Live view · Lagos Mainnet');
    expect(auditedText).toContain('Pilot program');
    expect(auditedText).toContain('Example');
  });

  it('enforces conversion upgrades: zero hedging, 4-week pilot scope, CBN/NDPA HITL compliance, and PDF spec', async () => {
    const upgradedSections = await Promise.all(
      [
        'src/components/sections/WhyShadowSpark.tsx',
        'src/components/sections/SovereignDashboardPreview.tsx',
        'src/components/sections/SovereignPipeline.tsx',
        'src/components/sections/RegulatoryPulse.tsx',
        'src/components/sections/FintechSolutions.tsx',
        'src/components/sections/RoiMetrics.tsx',
        'src/components/sections/CaseStudy.tsx',
        'src/components/sections/About.tsx',
        'src/components/sections/TrustCompliance.tsx',
        'src/components/sections/FinalCTA.tsx',
      ].map(source),
    );
    const upgradedText = upgradedSections.join('\n');

    expect(upgradedText).not.toMatch(/illustrative/i);
    expect(upgradedText).not.toMatch(/does not assume/i);
    expect(upgradedText).not.toMatch(/rather than claiming/i);
    expect(upgradedText).not.toMatch(/example workflows/i);

    expect(upgradedText).toContain('Sample Pilot Data');
    expect(upgradedText).toContain('Pilot Scope at a Glance');
    expect(upgradedText).toContain('4 weeks');
    expect(upgradedText).toContain('1 Ops Lead + 1 Engineer');
    expect(upgradedText).toContain('Exit Deliverables');

    expect(upgradedText).toContain('Architected to support CBN KYC tier verification');
    expect(upgradedText).toContain('NDPA consent logging');
    expect(upgradedText).toContain('AI Drafts Action');
    expect(upgradedText).toContain('Operator Approves');
    expect(upgradedText).toContain('System Dispatches & Logs');

    expect(upgradedText).toContain('Book a Pilot Discovery Call');
    expect(upgradedText).toContain('/docs/shadowspark-pilot-architecture-spec.pdf');
    expect(upgradedText).toContain('/demo#simulator');
    expect(upgradedText).toContain('/demo#loan-officer-dashboard');
    expect(upgradedText).toContain('/security');
    expect(upgradedText).toContain('/#compliance');

    const pdfBytes = await readFile(
      path.join(repositoryRoot, 'public/docs/shadowspark-pilot-architecture-spec.pdf'),
      'utf8',
    );
    expect(pdfBytes.startsWith('%PDF-')).toBe(true);
  });
});
