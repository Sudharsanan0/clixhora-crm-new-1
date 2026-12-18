import { useState } from 'react';
import { PricingSection } from '@/components/blocks/pricing-section';
import { ProductRoadmapMarquee } from '@/components/blocks/product-roadmap-marquee';
import { AiAutomationSection } from '@/components/landing/AiAutomationSection';
import { ComparisonSection } from '@/components/landing/ComparisonSection';
import { CoreCapabilitiesSection } from '@/components/landing/CoreCapabilitiesSection';
import { DemoRequestModal } from '@/components/landing/DemoRequestModal';
import { FaqSection } from '@/components/landing/FaqSection';
import { FeaturedShowcaseSection } from '@/components/landing/FeaturedShowcaseSection';
import { FinalCtaSection } from '@/components/landing/FinalCtaSection';
import { HowItWorksSection } from '@/components/landing/HowItWorksSection';
import { LandingFooter } from '@/components/landing/LandingFooter';
import { MarketingCommsSection } from '@/components/landing/MarketingCommsSection';
import { PortalsShowcaseSection } from '@/components/landing/PortalsShowcaseSection';
import { ProductIntroSection } from '@/components/landing/ProductIntroSection';
import { SegmentsAndWhySection } from '@/components/landing/SegmentsAndWhySection';
import { TechEcosystemSection } from '@/components/landing/TechEcosystemSection';
import { TrustStripSection } from '@/components/landing/TrustStripSection';
import { Header, HeroSection } from '@/components/ui/hero-01';

export function LandingPage() {
  const [demoModalOpen, setDemoModalOpen] = useState(false);

  return (
    <div className="min-h-screen bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Header onOpenDemo={() => setDemoModalOpen(true)} />
      <main>
        {/* 2. Hero section */}
        <HeroSection onOpenDemo={() => setDemoModalOpen(true)} />
        <TechEcosystemSection />
        {/* 3. Trust indicator strip */}
        <TrustStripSection />
        {/* 4. Yajamaan vs Traditional CRM comparison */}
        <ComparisonSection />
        {/* 5. Product showcase */}
        <FeaturedShowcaseSection />
        <ProductIntroSection />
        <PortalsShowcaseSection onOpenDemo={() => setDemoModalOpen(true)} />
        {/* 6. Main features */}
        <CoreCapabilitiesSection />
        {/* 7. Lead-to-revenue workflow */}
        <HowItWorksSection />
        {/* 8. Marketing intelligence */}
        <MarketingCommsSection />
        {/* 9. AI and automation */}
        <AiAutomationSection />
        <SegmentsAndWhySection />
        {/* 10. Pricing */}
        <PricingSection onOpenDemo={() => setDemoModalOpen(true)} />
        {/* 11. Product development roadmap */}
        <ProductRoadmapMarquee />
        {/* 12. FAQ */}
        <FaqSection />
        {/* 13. Contact section */}
        <FinalCtaSection onOpenDemo={() => setDemoModalOpen(true)} />
      </main>
      {/* 14. Footer */}
      <LandingFooter />
      <DemoRequestModal open={demoModalOpen} onClose={() => setDemoModalOpen(false)} />
    </div>
  );
}
