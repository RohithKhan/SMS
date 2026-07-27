'use client';

import { motion } from 'framer-motion';
import { Reveal, Section, SectionHeading } from '@/components/site/section';
import { AnimatedCounter } from '@/components/site/animated-counter';
import { BarChart3, TrendingUp, Users, Wallet } from 'lucide-react';

const STATS = [
  { label: 'Active Users', value: 450000, suffix: '+', icon: Users },
  { label: 'Fee Transactions', value: 12.4, suffix: 'M', prefix: '$', decimals: 1, icon: Wallet },
  { label: 'Platform Uptime', value: 99.99, suffix: '%', decimals: 2, icon: TrendingUp },
];

export function AnalyticsSection() {
  return (
    <Section id="analytics" className="border-t border-white/5 py-24 bg-surface-2/30">
      <div className="grid lg:grid-cols-2 gap-16 items-center">
        
        {/* Left: Content */}
        <div>
          <SectionHeading
            align="left"
            eyebrow="Executive Analytics"
            title={
              <>
                Board-ready insights. <br />
                <span className="text-primary">In real-time.</span>
              </>
            }
            description="Stop waiting for weekly reports. Scholara gives administrative leaders a live, unified view of enrollment trends, fee collections, and academic performance across every campus."
          />

          <Reveal className="mt-10 grid gap-6 sm:grid-cols-2">
            {STATS.map((stat, i) => (
              <div key={i} className="flex flex-col gap-2 p-5 rounded-2xl border border-white/10 bg-background/50 backdrop-blur-sm">
                <div className="flex items-center gap-2 text-muted-foreground mb-2">
                  <stat.icon className="w-4 h-4" />
                  <span className="text-xs font-semibold uppercase tracking-wider">{stat.label}</span>
                </div>
                <div className="font-display text-3xl font-bold tracking-tight text-foreground flex items-end gap-1">
                  <AnimatedCounter value={stat.value} suffix={stat.suffix} prefix={stat.prefix} decimals={stat.decimals} />
                </div>
              </div>
            ))}
          </Reveal>
        </div>

        {/* Right: Abstract Chart Visual */}
        <Reveal delay={0.2} className="relative aspect-square max-w-md mx-auto w-full">
          <div className="absolute inset-0 bg-gradient-to-tr from-primary/10 via-chart-2/10 to-transparent blur-[80px] rounded-full" />
          
          <div className="relative h-full w-full glass-strong rounded-[2.5rem] border border-white/10 premium-shadow-lg p-6 flex flex-col justify-end overflow-hidden">
            <div className="absolute top-6 left-6 flex items-center gap-3">
               <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
                 <BarChart3 className="w-5 h-5 text-primary" />
               </div>
               <div>
                 <p className="text-sm font-semibold">Revenue Growth</p>
                 <p className="text-[10px] text-green-500 font-medium">+14.2% YoY</p>
               </div>
            </div>

            <div className="h-64 flex items-end justify-between gap-2 px-2 pb-2">
              {[30, 45, 60, 50, 75, 85, 65, 95].map((h, i) => (
                <motion.div
                  key={i}
                  initial={{ height: 0 }}
                  whileInView={{ height: `${h}%` }}
                  viewport={{ once: true }}
                  transition={{ duration: 1, delay: i * 0.1, ease: "easeOut" }}
                  className="w-full bg-gradient-to-t from-primary/80 to-chart-2/80 rounded-t-md relative group"
                >
                  <div className="absolute inset-x-0 bottom-0 top-0 bg-gradient-to-t from-background/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                </motion.div>
              ))}
            </div>
            
            {/* Horizontal Grid lines */}
            <div className="absolute bottom-6 inset-x-0 h-px bg-white/5" />
            <div className="absolute bottom-24 inset-x-0 h-px bg-white/5" />
            <div className="absolute bottom-44 inset-x-0 h-px bg-white/5" />
          </div>
        </Reveal>

      </div>
    </Section>
  );
}
