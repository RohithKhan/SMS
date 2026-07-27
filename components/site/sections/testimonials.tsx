'use client';

import { motion } from 'framer-motion';
import { Reveal, Section, SectionHeading } from '@/components/site/section';
import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

const TESTIMONIALS = [
  {
    quote: "Scholara replaced six disconnected tools across our 14 campuses. Our staff finally have one place to look, and our board finally has one source of truth. The operational efficiency we've gained is staggering.",
    name: 'Dr. Amara Okafor',
    role: 'Director of Operations',
    org: 'Northfield Group',
    featured: true,
  },
  {
    quote: "The parent portal transformed how families engage with us. Attendance disputes dropped 80% in the first term alone because parents are notified in real-time.",
    name: 'David Chen',
    role: 'Principal',
    org: 'Riverside Academy',
  },
  {
    quote: "As a superintendent managing 9 schools, the cross-institution analytics are a revelation. I spot problems weeks earlier than I used to.",
    name: 'Sofia Reyes',
    role: 'Superintendent',
    org: 'St. Aurora District',
  },
  {
    quote: "Data migration was our biggest fear, but the Scholara team handled the transition seamlessly. We moved 12,000 student records over a weekend.",
    name: 'Marcus Thorne',
    role: 'Head of IT',
    org: 'Pioneer Education Trust',
  }
];

export function Testimonials() {
  return (
    <Section id="testimonials" className="py-32 relative overflow-hidden">
      <div className="absolute inset-0 bg-background/50 z-[-2]" />
      <div className="absolute top-0 right-0 w-full h-[500px] bg-gradient-to-b from-primary/5 to-transparent pointer-events-none z-[-1]" />
      
      <SectionHeading
        eyebrow="Customer Stories"
        title={
          <>
            Trusted by the world's <br className="hidden md:block" />
            <span className="text-primary">most demanding institutions.</span>
          </>
        }
        description="Don't just take our word for it. Hear from the administrators and educators who run their daily operations on Scholara."
      />

      <div className="mt-20 max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid md:grid-cols-2 gap-6">
           {/* Featured Testimonial */}
           <Reveal delay={0.1} className="md:row-span-2">
             <div className="h-full rounded-3xl border border-white/10 bg-gradient-to-br from-primary/10 via-background to-background p-8 md:p-12 premium-shadow relative group">
                <div className="absolute top-0 right-0 w-64 h-64 bg-primary/20 blur-[100px] rounded-full pointer-events-none opacity-50 group-hover:opacity-100 transition-opacity duration-700" />
                
                <div className="flex gap-1 mb-8">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Star key={i} className="w-5 h-5 fill-primary text-primary" />
                  ))}
                </div>
                
                <blockquote className="text-xl md:text-2xl font-medium leading-relaxed text-foreground mb-12">
                  "{TESTIMONIALS[0].quote}"
                </blockquote>
                
                <div className="flex items-center gap-4 mt-auto">
                  <div className="w-12 h-12 rounded-full bg-foreground text-background flex items-center justify-center font-bold text-lg">
                    {TESTIMONIALS[0].name.charAt(4)}
                  </div>
                  <div>
                    <p className="font-semibold">{TESTIMONIALS[0].name}</p>
                    <p className="text-sm text-muted-foreground">{TESTIMONIALS[0].role}, {TESTIMONIALS[0].org}</p>
                  </div>
                </div>
             </div>
           </Reveal>
           
           <div className="grid gap-6">
             {TESTIMONIALS.slice(1).map((t, i) => (
               <Reveal key={i} delay={0.2 + (i * 0.1)}>
                 <div className="rounded-3xl border border-white/5 bg-black/5 dark:bg-white/5 p-8 transition-colors hover:bg-black/10 dark:hover:bg-white/10">
                    <div className="flex gap-1 mb-4">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star key={s} className="w-3.5 h-3.5 fill-chart-2 text-chart-2" />
                      ))}
                    </div>
                    
                    <blockquote className="text-sm leading-relaxed text-muted-foreground mb-6">
                      "{t.quote}"
                    </blockquote>
                    
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-background border border-white/10 flex items-center justify-center font-bold text-xs">
                        {t.name.charAt(0)}
                      </div>
                      <div>
                        <p className="text-xs font-semibold">{t.name}</p>
                        <p className="text-[10px] text-muted-foreground">{t.role}, {t.org}</p>
                      </div>
                    </div>
                 </div>
               </Reveal>
             ))}
           </div>
        </div>
      </div>
    </Section>
  );
}
