'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowLeft, GraduationCap, ShieldCheck, Lock, Cloud, Server, type LucideIcon } from 'lucide-react';
import { ThemeSwitcher } from '@/components/site/theme-switcher';
import { GradientBlob, BlueprintGrid } from '@/components/site/backgrounds';
import { cn } from '@/lib/utils';

export interface AuthLayoutProps {
  portalName: string;
  description: string;
  icon: LucideIcon;
  accentClass: string; // e.g., 'from-blue-500 to-cyan-400'
  blobColors: [string, string]; // e.g., ['bg-blue-500/20', 'bg-cyan-400/15']
  illustration: React.ReactNode;
  stats: { label: string; value: string; icon: LucideIcon; colorClass: string }[];
  children: React.ReactNode;
}

export function AuthLayout({
  portalName,
  description,
  icon: Icon,
  accentClass,
  blobColors,
  illustration,
  stats,
  children,
}: AuthLayoutProps) {
  const TRUST_BADGES = [
    { label: 'Role-Based Auth', icon: ShieldCheck },
    { label: 'End-to-End Encrypted', icon: Lock },
    { label: 'Cloud Hosted', icon: Cloud },
    { label: '99.99% Uptime', icon: Server },
  ];

  return (
    <div className="relative h-[100dvh] overflow-hidden bg-background">
      <div className="grid h-full lg:grid-cols-2">
        {/* Left Panel — Enterprise Presentation */}
        <div className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-surface-2 p-8 lg:p-10">
          {/* Subtle Background Elements */}
          <BlueprintGrid className="opacity-20" />
          <GradientBlob className="-top-24 -left-16 h-[32rem] w-[32rem]" color={blobColors[0]} />
          <GradientBlob className="bottom-0 right-0 h-[26rem] w-[26rem]" color={blobColors[1]} delay={4} />

          {/* Logo & Branding */}
          <div className="relative z-10 flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2.5 transition-opacity hover:opacity-80">
              <span className={cn("flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-md bg-gradient-to-br", accentClass)}>
                <GraduationCap className="h-5 w-5" />
              </span>
              <span className="font-display text-xl font-bold tracking-tight">Scholara</span>
            </Link>
          </div>

          {/* Central Illustration Area */}
          <div className="relative z-10 mx-auto flex w-full max-w-[20rem] flex-1 flex-col items-center justify-center">
            {illustration}
          </div>

          {/* Statistics & Features */}
          <div className="relative z-10 mt-auto space-y-6">
            <div className="grid grid-cols-3 gap-4 border-b border-white/5 pb-6">
              {stats.map((stat, i) => (
                <div key={i} className="flex flex-col gap-1">
                  <span className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                    <stat.icon className={cn("h-4 w-4", stat.colorClass)} />
                    {stat.label}
                  </span>
                  <span className="font-display text-2xl font-semibold tracking-tight text-foreground">
                    {stat.value}
                  </span>
                </div>
              ))}
            </div>

            {/* Trust Indicators */}
            <div>
            <div className="flex flex-wrap gap-4 text-xs font-medium text-muted-foreground">
              {TRUST_BADGES.map((badge, i) => (
                <span key={i} className="flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1.5 ring-1 ring-white/10 dark:bg-black/20">
                  <badge.icon className="h-3.5 w-3.5" />
                  {badge.label}
                </span>
              ))}
            </div>
            </div>
          </div>
        </div>

        {/* Right Panel — Login Form */}
        <div className="relative flex flex-col overflow-hidden px-4 py-6 sm:px-8 lg:p-10 h-full">
          {/* Subtle Right Panel Blobs */}
          <GradientBlob className="-top-20 right-0 h-72 w-72 opacity-40" color={blobColors[0]} />
          <GradientBlob className="bottom-0 -left-16 h-64 w-64 opacity-40" color={blobColors[1]} delay={4} />

          <div className="relative w-full max-w-md z-10 mx-auto flex flex-col h-full">
            {/* Header controls */}
            <div className="flex items-center justify-between mb-auto pb-4 shrink-0">
              <Link href="/" className="flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
                <ArrowLeft className="h-4 w-4" /> Back to home
              </Link>
              <ThemeSwitcher />
            </div>

            <div className="flex flex-col justify-center my-auto shrink-0">
              {/* Mobile-only Logo & Illustration */}
            <div className="lg:hidden mb-8 flex flex-col items-center text-center">
              <Link href="/" className="flex items-center gap-2.5 mb-6">
                <span className={cn("flex h-10 w-10 items-center justify-center rounded-2xl text-white shadow-md bg-gradient-to-br", accentClass)}>
                  <GraduationCap className="h-6 w-6" />
                </span>
                <span className="font-display text-2xl font-bold tracking-tight">Scholara</span>
              </Link>
              <div className="h-32 w-32 mb-4 opacity-80 pointer-events-none">
                {illustration}
              </div>
            </div>

              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
                className="mb-6"
              >
                <span className={cn("hidden lg:inline-flex mb-4 h-10 w-10 items-center justify-center rounded-xl text-white shadow-md bg-gradient-to-br", accentClass)}>
                  <Icon className="h-5 w-5" />
                </span>
                <h1 className="font-display text-2xl font-semibold tracking-tight lg:text-3xl">
                  {portalName}
                </h1>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                  {description}
                </p>
              </motion.div>

              {/* Form Container */}
              <div className="w-full">
                {children}
              </div>
            </div>
            
            {/* Mobile-only Trust Indicators */}
            <div className="lg:hidden mt-auto pt-6 shrink-0 flex flex-wrap justify-center gap-3 text-[10px] font-medium text-muted-foreground opacity-80">
              {TRUST_BADGES.slice(0, 3).map((badge, i) => (
                <span key={i} className="flex items-center gap-1">
                  <badge.icon className="h-3 w-3" />
                  {badge.label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
