import { FloatingNavbar } from '@/components/site/floating-navbar';
import { SiteFooter } from '@/components/site/site-footer';
import { Hero } from '@/components/site/sections/hero';
import { PremiumBackground } from '@/components/site/premium-background';

import { TrustedBy } from '@/components/site/sections/trusted-by';
import { PlatformOverview } from '@/components/site/sections/platform-overview';
import { CoreFeatures } from '@/components/site/sections/core-features';
import { ProductShowcase } from '@/components/site/sections/product-showcase';
import { AnalyticsSection } from '@/components/site/sections/analytics-section';
import { AIFeatures } from '@/components/site/sections/ai-features';
import { SecurityTrust } from '@/components/site/sections/security-trust';
import { RoleBasedAccess } from '@/components/site/sections/role-based-access';
import { WhyScholara } from '@/components/site/sections/why-scholara';
import { Testimonials } from '@/components/site/sections/testimonials';
import { Pricing } from '@/components/site/sections/pricing';
import { FAQ } from '@/components/site/sections/faq';
import { CallToAction } from '@/components/site/sections/call-to-action';

export default function Home() {
  return (
    <div className="relative min-h-screen">
      <PremiumBackground />
      <FloatingNavbar />
      
      <main className="relative z-10 flex flex-col items-center w-full">
        <Hero />
        <TrustedBy />
        <PlatformOverview />
        <CoreFeatures />
        <ProductShowcase />
        <AnalyticsSection />
        <AIFeatures />
        <SecurityTrust />
        <RoleBasedAccess />
        <WhyScholara />
        <Testimonials />
        <Pricing />
        <FAQ />
        <CallToAction />
      </main>
      
      <SiteFooter />
    </div>
  );
}
