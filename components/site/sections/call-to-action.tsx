'use client';

import { motion } from 'framer-motion';
import { Reveal, Section } from '@/components/site/section';
import { ArrowRight, PlayCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export function CallToAction() {
  return (
    <Section id="cta" className="py-32 relative overflow-hidden">
      <Reveal delay={0.1} className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="relative rounded-[3rem] overflow-hidden bg-foreground text-background premium-shadow-lg p-12 md:p-20 text-center">
          
          {/* Background animated gradients */}
          <div className="absolute inset-0 z-0">
             <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full max-w-[600px] max-h-[600px] bg-gradient-to-tr from-primary/40 via-purple-500/30 to-blue-500/20 blur-[100px] rounded-full mix-blend-screen animate-pulse" />
             <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-20 [mask-image:linear-gradient(180deg,transparent,black)] mix-blend-overlay" />
          </div>

          <div className="relative z-10 flex flex-col items-center">
            <h2 className="font-display text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6">
              Ready to modernize <br className="hidden sm:block" /> your institution?
            </h2>
            
            <p className="text-lg md:text-xl text-background/70 mb-10 max-w-2xl">
              Join the world's most innovative educational organizations running on Scholara. Deploy in weeks, not months.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
              <Button 
                asChild 
                size="lg" 
                className="h-14 px-8 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 text-base font-semibold shadow-[0_0_40px_rgba(37,99,235,0.4)] hover:shadow-[0_0_60px_rgba(37,99,235,0.6)] transition-all"
              >
                <Link href="#pricing">
                  Start your deployment
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button 
                asChild 
                variant="outline"
                size="lg" 
                className="h-14 px-8 rounded-full border-white/20 bg-transparent text-background hover:bg-white/10 hover:text-background text-base font-semibold transition-all"
              >
                <Link href="#platform">
                  <PlayCircle className="mr-2 h-5 w-5" />
                  View the platform
                </Link>
              </Button>
            </div>
            
            <p className="mt-8 text-xs font-medium text-background/50">
              No credit card required • Free tailored migration plan
            </p>
          </div>
        </div>
      </Reveal>
    </Section>
  );
}
