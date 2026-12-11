'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { GraduationCap, ShieldCheck, type LucideIcon } from 'lucide-react';
import { AuroraBackground } from '@/components/auth/aurora-background';

export interface EnterpriseFeature {
  title: string;
  description: string;
  icon: LucideIcon;
  iconBgClass: string;
  iconColorClass: string;
}

export interface EnterpriseHeroPanelProps {
  badgeText: string;
  headlinePrefix: string;
  headlineHighlight: string;
  description: string;
  features: EnterpriseFeature[];
  trustTitle: string;
  trustDescription: string;
}

export function EnterpriseHeroPanel({
  badgeText,
  headlinePrefix,
  headlineHighlight,
  description,
  features,
  trustTitle,
  trustDescription,
}: EnterpriseHeroPanelProps) {
  return (
    <div className="relative hidden lg:flex flex-col justify-between overflow-hidden p-10 xl:p-14 text-white rounded-3xl m-3 lg:m-4 mr-0 lg:mr-0 h-[calc(100dvh-1.5rem)] xl:h-[calc(100dvh-2rem)]">
      <AuroraBackground />

      <div className="relative z-10 flex flex-col h-full">
        {/* Branding */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 p-2 shadow-lg">
            <GraduationCap className="h-6 w-6 text-white" />
          </div>
          <div>
            <span className="font-display text-xl font-bold tracking-tight block">Scholara</span>
            <span className="text-xs text-blue-200 font-medium tracking-wide opacity-80">Enterprise Education Platform</span>
          </div>
        </div>

        {/* Main Content Area (Vertically centered) */}
        <div className="flex-1 flex flex-col justify-center py-10 xl:py-0">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1.5 mb-6 backdrop-blur-md">
              <ShieldCheck className="h-3.5 w-3.5 text-blue-400" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-300">
                {badgeText}
              </span>
            </div>

            <h1 className="font-display text-4xl xl:text-5xl font-bold tracking-tight leading-tight mb-4">
              {headlinePrefix} <span className="bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent">{headlineHighlight}</span>.
            </h1>
            <p className="text-base xl:text-lg text-blue-100/80 max-w-md leading-relaxed mb-10">
              {description}
            </p>
          </motion.div>

          <div className="space-y-6 xl:space-y-8 max-w-md">
            {features.map((feature, idx) => (
              <motion.div 
                key={idx}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.2 + idx * 0.1, ease: [0.16, 1, 0.3, 1] }}
                className="flex items-start gap-4"
              >
                <div className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${feature.iconBgClass} shadow-inner shadow-white/10 ring-1 ring-white/10`}>
                  <feature.icon className={`h-5 w-5 ${feature.iconColorClass}`} />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white mb-0.5">{feature.title}</h3>
                  <p className="text-xs text-blue-200/70 leading-relaxed pr-6">{feature.description}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Trust Card */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.8 }}
          className="shrink-0 mt-8 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-md flex items-center gap-4 max-w-sm"
        >
          <div className="flex items-center justify-center rounded-full bg-blue-500/20 p-2 ring-1 ring-blue-500/30">
            <ShieldCheck className="h-5 w-5 text-blue-300" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-white">{trustTitle}</h4>
            <p className="text-xs text-blue-200/70">{trustDescription}</p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
