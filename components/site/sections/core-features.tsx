'use client';

import { motion } from 'framer-motion';
import { Reveal, Section, SectionHeading } from '@/components/site/section';
import {
  CalendarCheck,
  FileCheck2,
  Megaphone,
  Wallet,
  Users,
  GraduationCap,
  BarChart3,
  Bell,
  ArrowRight
} from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

const FEATURES = [
  {
    icon: GraduationCap,
    title: 'Student Management',
    body: 'Complete lifecycle from admission to alumni. Unified profiles, guardians, documents, and historical data.',
    color: 'from-blue-500/20 to-cyan-500/20',
    iconColor: 'text-blue-500',
  },
  {
    icon: CalendarCheck,
    title: 'Smart Attendance',
    body: 'Class, biometric and QR-based capture with instant absentee alerts to parents and administrative staff.',
    color: 'from-emerald-500/20 to-green-500/20',
    iconColor: 'text-emerald-500',
  },
  {
    icon: FileCheck2,
    title: 'Examination Suite',
    body: 'Automated timetables, question banks, grading workflows, and secure result publication.',
    color: 'from-purple-500/20 to-fuchsia-500/20',
    iconColor: 'text-purple-500',
  },
  {
    icon: Megaphone,
    title: 'Notice Management',
    body: 'Targeted circulars by class, role, or institution with read-receipts and automated delivery tracking.',
    color: 'from-orange-500/20 to-red-500/20',
    iconColor: 'text-orange-500',
  },
  {
    icon: Wallet,
    title: 'Fees & Finance',
    body: 'Automated fee structures, secure online payments, instant receipts, and real-time bank reconciliation.',
    color: 'from-yellow-500/20 to-amber-500/20',
    iconColor: 'text-yellow-500',
  },
  {
    icon: Users,
    title: 'Staff & HR',
    body: 'Streamlined onboarding, payroll processing, leave management, and teaching schedule integration.',
    color: 'from-indigo-500/20 to-blue-500/20',
    iconColor: 'text-indigo-500',
  },
  {
    icon: BarChart3,
    title: 'Executive Analytics',
    body: 'Board-ready dashboards providing cross-campus insights on enrollment, revenue, and academic performance.',
    color: 'from-rose-500/20 to-pink-500/20',
    iconColor: 'text-rose-500',
  },
  {
    icon: Bell,
    title: 'Parent Engagement',
    body: 'A dedicated mobile-first portal keeping families informed on attendance, grades, fees, and notices.',
    color: 'from-teal-500/20 to-emerald-500/20',
    iconColor: 'text-teal-500',
  },
];

export function CoreFeatures() {
  return (
    <Section id="modules" className="bg-background relative border-t border-white/5 py-32">
      <div className="absolute inset-0 bg-gradient-to-b from-surface-2/20 to-transparent pointer-events-none" />
      
      <SectionHeading
        eyebrow="Core Modules"
        title={
          <>
            Everything you need. <br />
            <span className="text-muted-foreground">Perfectly integrated.</span>
          </>
        }
        description="Replace dozens of fragmented tools with one cohesive suite. Every module in Scholara is built to enterprise standards and designed to work together."
      />

      <div className="mt-24 grid gap-6 sm:grid-cols-2 lg:grid-cols-4 max-w-7xl mx-auto px-4 sm:px-6">
        {FEATURES.map((f, i) => (
          <Reveal key={f.title} delay={(i % 4) * 0.1}>
            <div className="group relative h-full overflow-hidden rounded-[2rem] border border-white/10 bg-black/5 dark:bg-white/5 p-8 transition-all duration-500 hover:bg-black/10 dark:hover:bg-white/10 hover:border-white/20">
              {/* Subtle background glow on hover */}
              <div className={cn("absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 bg-gradient-to-br", f.color)} />
              
              <div className="relative z-10 flex flex-col h-full">
                <div className="mb-6 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-background shadow-md border border-white/10 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-3">
                  <f.icon className={cn("h-5 w-5", f.iconColor)} />
                </div>
                
                <h3 className="mb-3 font-display text-lg font-bold tracking-tight text-foreground">{f.title}</h3>
                
                <p className="text-sm leading-relaxed text-muted-foreground flex-grow mb-6">
                  {f.body}
                </p>

                <div className="mt-auto">
                  <Link href="#showcase" className="inline-flex items-center text-xs font-semibold text-primary opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300">
                    Explore module
                    <ArrowRight className="ml-1 h-3 w-3" />
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
