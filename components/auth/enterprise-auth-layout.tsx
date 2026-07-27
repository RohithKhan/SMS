'use client';

import React from 'react';
import { ThemeSwitcher } from '@/components/site/theme-switcher';
import { EnterpriseHeroPanel, type EnterpriseFeature } from './enterprise-hero-panel';
import { GraduationCap, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

interface EnterpriseAuthLayoutProps {
  badgeText: string;
  headlinePrefix: string;
  headlineHighlight: string;
  description: string;
  features: EnterpriseFeature[];
  trustTitle: string;
  trustDescription: string;
  children: React.ReactNode;
}

export function EnterpriseAuthLayout({
  badgeText,
  headlinePrefix,
  headlineHighlight,
  description,
  features,
  trustTitle,
  trustDescription,
  children,
}: EnterpriseAuthLayoutProps) {
  return (
    <div className="relative min-h-[100dvh] lg:h-[100dvh] overflow-hidden bg-zinc-50 dark:bg-zinc-950 flex flex-col lg:grid lg:grid-cols-2">
      {/* Left Panel */}
      <EnterpriseHeroPanel 
        badgeText={badgeText}
        headlinePrefix={headlinePrefix}
        headlineHighlight={headlineHighlight}
        description={description}
        features={features}
        trustTitle={trustTitle}
        trustDescription={trustDescription}
      />

      {/* Right Panel */}
      <div className="relative flex flex-col px-4 py-8 sm:px-8 lg:p-10 h-full flex-1">
        {/* Background Noise Texture for right panel */}
        <div className="absolute inset-0 bg-[url('/noise.png')] opacity-[0.02] dark:opacity-[0.05] pointer-events-none mix-blend-overlay" />
        
        {/* Header */}
        <div className="relative z-10 flex items-center justify-between shrink-0 mb-8 lg:mb-auto">
          <Link href="/" className="flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
            <ArrowLeft className="h-4 w-4" /> Back to home
          </Link>
          <ThemeSwitcher />
        </div>

        {/* Main Content Area */}
        <div className="relative z-10 w-full max-w-[420px] mx-auto flex flex-col justify-center my-auto">
          {children}
        </div>

        {/* Footer */}
        <div className="relative z-10 shrink-0 mt-12 lg:mt-auto text-center">
          <p className="text-xs text-muted-foreground/60">
            &copy; {new Date().getFullYear()} Scholara. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
}
