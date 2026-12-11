'use client';

import { motion } from 'framer-motion';
import { Reveal, Section, SectionHeading } from '@/components/site/section';
import { Gauge, Layers, LifeBuoy, LineChart, Cpu, Fingerprint } from 'lucide-react';
import { cn } from '@/lib/utils';

const REASONS = [
  {
    icon: Gauge,
    title: 'Built for scale',
    body: 'Our true multi-tenant architecture effortlessly handles dozens of schools and tens of thousands of concurrent users without degradation.',
  },
  {
    icon: Fingerprint,
    title: 'Precision Access',
    body: 'Eight purpose-built portals ensure administrators, teachers, parents, and students see exactly what they need—and nothing more.',
  },
  {
    icon: LineChart,
    title: 'Insight over data',
    body: 'Don\'t just collect data. Our executive dashboards surface what matters: retention trends, financial risks, and academic opportunities.',
  },
  {
    icon: Cpu,
    title: 'Real-time by design',
    body: 'WebSockets power live attendance, instant notices, and immediate grade publication, keeping your entire ecosystem in sync.',
  },
  {
    icon: LifeBuoy,
    title: 'White-glove migration',
    body: 'Our dedicated deployment engineers migrate your legacy data and train every department before a single student logs in.',
  },
  {
    icon: Layers,
    title: 'Elegant by default',
    body: 'An interface your staff and parents will actually enjoy using. We obsess over the details so you can focus on education.',
  },
];

export function WhyScholara() {
  return (
    <Section id="why" className="relative py-32 bg-background border-t border-white/5">
      {/* Subtle background glow */}
      <div className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-primary/5 blur-[120px] rounded-full pointer-events-none" />
      
      <SectionHeading
        eyebrow="The Scholara Advantage"
        title={<>Why leading institutions <br className="hidden md:block" /> choose Scholara.</>}
        description="We didn't just digitize school management. We completely re-engineered it to meet the demands of modern, large-scale educational organizations."
      />

      <div className="mt-20 grid gap-6 md:grid-cols-2 lg:grid-cols-3 max-w-7xl mx-auto px-4 sm:px-6">
        {REASONS.map((r, i) => (
          <Reveal key={r.title} delay={(i % 3) * 0.1}>
            <div className="group flex flex-col h-full rounded-3xl border border-white/10 bg-black/5 dark:bg-white/5 p-8 transition-all duration-300 hover:bg-black/10 dark:hover:bg-white/10 hover:border-primary/30">
              <span className="mb-6 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-chart-2 text-white shadow-md transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6">
                <r.icon className="h-5 w-5" />
              </span>
              <h3 className="font-display text-xl font-semibold mb-3">{r.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{r.body}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
