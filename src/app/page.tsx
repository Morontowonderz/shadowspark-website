import type { Metadata } from 'next';
import { marketingMetadata } from '@/lib/seo';
import { Navigation } from "@/components/sections/Navigation";
import { CompanyHero } from "@/components/sections/CompanyHero";
import { WhyShadowSpark } from "@/components/sections/WhyShadowSpark";
import { SovereignDashboardPreview } from "@/components/sections/SovereignDashboardPreview";
import { SovereignPipeline } from "@/components/sections/SovereignPipeline";
import { RegulatoryPulse } from "@/components/sections/RegulatoryPulse";
import { Problem } from "@/components/sections/Problem";
import { FintechSolutions } from "@/components/sections/FintechSolutions";
import { ConciergeSection } from "@/components/concierge/ConciergeSection";
import { MornicaProduct } from "@/components/sections/MornicaProduct";
import { RoiMetrics } from "@/components/sections/RoiMetrics";
import { CaseStudy } from "@/components/sections/CaseStudy";
import { About } from "@/components/sections/About";
import { Pricing } from "@/components/sections/Pricing";
import { TrustCompliance } from "@/components/sections/TrustCompliance";
import { FinalCTA } from "@/components/sections/FinalCTA";
import { Footer } from "@/components/sections/Footer";

const homeDescription =
  'ShadowSpark Technologies is a product and technology company from Nigeria building Lodgist, WhatsApp AI, delivery and compliance products, plus fintech workflow pilots.';

export const metadata: Metadata = {
  ...marketingMetadata(
    '/',
    'ShadowSpark Technologies — Software and AI products from Nigeria',
    homeDescription,
  ),
  keywords: [
    "African fintech",
    "loan automation",
    "KYC verification",
    "WhatsApp banking",
    "NDPA compliance",
    "Nigeria fintech",
    "AI lending",
    "microfinance automation",
    "CBN compliance",
    "digital lending",
  ],
};

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-950">
      <Navigation />
      <CompanyHero />
      <WhyShadowSpark />
      <SovereignDashboardPreview />
      <SovereignPipeline />
      <RegulatoryPulse />
      <Problem />
      <FintechSolutions />
      <ConciergeSection />
      <MornicaProduct />
      <RoiMetrics />
      <CaseStudy />
      <About />
      <Pricing />
      <TrustCompliance />
      <FinalCTA />
      <Footer />
    </div>
  );
}
