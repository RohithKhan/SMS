'use client';

import Link from 'next/link';
import { GraduationCap, ArrowUpRight, Github, Twitter, Linkedin } from 'lucide-react';
import { ROLES } from '@/lib/roles';

const COLUMNS = [
  {
    title: 'Platform',
    links: ['Overview', 'Core Modules', 'Architecture', 'Scholara AI', 'Security', 'Pricing'],
  },
  {
    title: 'Workspaces',
    links: ROLES.map((r) => r.name),
  },
  {
    title: 'Resources',
    links: ['Documentation', 'API Reference', 'Case Studies', 'Changelog', 'System Status'],
  },
  {
    title: 'Company',
    links: ['About', 'Careers', 'Partners', 'Contact Sales', 'Privacy Policy'],
  },
];

export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden bg-background pt-24 pb-12 border-t border-white/5">
      {/* Decorative background element */}
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[800px] h-[300px] bg-gradient-to-t from-primary/10 to-transparent blur-[100px] pointer-events-none rounded-t-full" />
      
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-[2fr_1fr_1fr_1fr_1fr]">
          <div className="max-w-xs">
            <Link href="/" className="flex items-center gap-2 group mb-6">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-foreground text-background shadow-md transition-transform duration-300 group-hover:scale-105">
                <GraduationCap className="h-4 w-4" />
              </span>
              <span className="font-display text-[1.05rem] font-bold tracking-tight">
                Scholara.
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-muted-foreground mb-8">
              The intelligent OS for modern educational institutions. Engineered for massive scale, bank-grade security, and unprecedented elegance.
            </p>
            <div className="flex gap-4">
              {[
                { icon: Twitter, label: 'Twitter' },
                { icon: Linkedin, label: 'LinkedIn' },
                { icon: Github, label: 'GitHub' },
              ].map((s) => (
                <a
                  key={s.label}
                  href="#"
                  className="text-muted-foreground hover:text-foreground transition-colors"
                  aria-label={s.label}
                >
                  <s.icon className="h-5 w-5" />
                </a>
              ))}
            </div>
            
            <div className="mt-8 flex items-center gap-3 px-3 py-2 bg-black/5 dark:bg-white/5 rounded-xl border border-white/10 w-fit">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-xs font-medium text-muted-foreground">All systems operational</span>
            </div>
          </div>

          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h4 className="text-xs font-semibold text-foreground tracking-wide mb-6">
                {col.title}
              </h4>
              <ul className="space-y-4">
                {col.links.map((l) => (
                  <li key={l}>
                    <a
                      href="#"
                      className="text-sm text-muted-foreground transition-colors hover:text-primary inline-flex items-center group"
                    >
                      {l}
                      <ArrowUpRight className="w-3 h-3 ml-1 opacity-0 -translate-y-1 translate-x-1 group-hover:opacity-100 group-hover:translate-y-0 group-hover:translate-x-0 transition-all" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-20 pt-8 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} Scholara Inc. All rights reserved.
          </p>
          <div className="flex items-center gap-6 text-sm text-muted-foreground">
            <a href="#" className="hover:text-foreground transition-colors">Terms of Service</a>
            <a href="#" className="hover:text-foreground transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-foreground transition-colors">Cookie Policy</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
