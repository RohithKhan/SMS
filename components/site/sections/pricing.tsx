'use client';

import { motion } from 'framer-motion';
import { Reveal, Section, SectionHeading } from '@/components/site/section';
import { Check, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useState } from 'react';

const PLANS = [
  {
    name: 'Growth',
    desc: 'Perfect for single schools looking to modernize operations.',
    price: '$299',
    period: '/month',
    features: [
      'Up to 1,500 Students',
      'Student Management System',
      'Smart Attendance & Reports',
      'Parent & Staff Portals',
      'Standard Support',
    ],
  },
  {
    name: 'Enterprise',
    desc: 'For multi-school networks and large institutions.',
    price: 'Custom',
    period: '',
    popular: true,
    features: [
      'Unlimited Students & Staff',
      'True Multi-Tenancy Architecture',
      'Executive Analytics Dashboard',
      'Scholara AI Intelligence Suite',
      'Advanced API Access',
      'Dedicated Migration Engineer',
      '24/7 Priority Support',
    ],
  }
];

export function Pricing() {
  const [annual, setAnnual] = useState(true);

  return (
    <Section id="pricing" className="py-32 bg-surface-2/30 border-t border-white/5">
      <SectionHeading
        eyebrow="Pricing"
        title="Simple, transparent pricing"
        description="Enterprise-grade software without the enterprise-grade complexity. Choose the plan that fits your institution's scale."
      />

      <div className="mt-12 flex justify-center">
        <Reveal delay={0.1}>
          <div className="flex items-center p-1 bg-black/5 dark:bg-white/5 rounded-full border border-white/10">
             <button
               onClick={() => setAnnual(false)}
               className={cn("px-6 py-2 rounded-full text-sm font-medium transition-colors", !annual ? "bg-background premium-shadow text-foreground" : "text-muted-foreground hover:text-foreground")}
             >
               Monthly
             </button>
             <button
               onClick={() => setAnnual(true)}
               className={cn("px-6 py-2 rounded-full text-sm font-medium transition-colors", annual ? "bg-background premium-shadow text-foreground" : "text-muted-foreground hover:text-foreground")}
             >
               Annually <span className="text-[10px] text-green-500 ml-1 font-bold">SAVE 20%</span>
             </button>
          </div>
        </Reveal>
      </div>

      <div className="mt-16 max-w-4xl mx-auto grid md:grid-cols-2 gap-8 px-4 sm:px-6">
        {PLANS.map((plan, i) => (
          <Reveal key={plan.name} delay={0.2 + (i * 0.1)}>
            <div className={cn(
              "relative h-full flex flex-col p-8 rounded-[2rem] border transition-all duration-300",
              plan.popular ? "bg-black/90 dark:bg-white/5 border-primary/50 premium-shadow-lg" : "bg-card border-white/10 hover:border-white/20"
            )}>
              {plan.popular && (
                <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 px-4 py-1 bg-primary text-primary-foreground text-xs font-bold uppercase tracking-widest rounded-full">
                  Most Popular
                </div>
              )}

              <div className="mb-8">
                <h3 className={cn("text-2xl font-bold font-display mb-2", plan.popular ? "text-white" : "text-foreground")}>{plan.name}</h3>
                <p className={cn("text-sm", plan.popular ? "text-gray-400" : "text-muted-foreground")}>{plan.desc}</p>
              </div>

              <div className="mb-8 flex items-baseline gap-2">
                <span className={cn("text-5xl font-bold tracking-tight font-display", plan.popular ? "text-white" : "text-foreground")}>
                  {plan.price === 'Custom' ? 'Custom' : (annual ? `$${Math.round(parseInt(plan.price.slice(1)) * 0.8)}` : plan.price)}
                </span>
                {plan.period && <span className={cn("text-sm font-medium", plan.popular ? "text-gray-400" : "text-muted-foreground")}>{plan.period}</span>}
              </div>

              <Button 
                variant={plan.popular ? "default" : "outline"} 
                className={cn("w-full h-12 rounded-xl mb-8", plan.popular ? "bg-primary text-primary-foreground hover:bg-primary/90" : "")}
              >
                {plan.price === 'Custom' ? 'Contact Sales' : 'Get Started'}
              </Button>

              <div className="space-y-4 flex-grow">
                {plan.features.map((f, j) => (
                  <div key={j} className="flex items-start gap-3">
                    <div className={cn("mt-1 w-4 h-4 rounded-full flex items-center justify-center shrink-0", plan.popular ? "bg-primary/20 text-primary" : "bg-black/5 dark:bg-white/5 text-foreground")}>
                      <Check className="w-2.5 h-2.5" />
                    </div>
                    <span className={cn("text-sm", plan.popular ? "text-gray-300" : "text-muted-foreground")}>{f}</span>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
