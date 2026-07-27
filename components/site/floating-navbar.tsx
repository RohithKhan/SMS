'use client';

import * as React from 'react';
import Link from 'next/link';
import { motion, AnimatePresence, useScroll, useMotionValueEvent } from 'framer-motion';
import { GraduationCap, Menu, X, ArrowRight, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';

import { cn } from '@/lib/utils';

const LINKS = [
  { label: 'Platform', href: '#platform' },
  { label: 'Modules', href: '#modules' },
  { label: 'Showcase', href: '#showcase' },
  { label: 'AI', href: '#ai' },
  { label: 'Security', href: '#security' },
  { label: 'Pricing', href: '#pricing' },
   { label: 'Login', href: '#portals' },
];

export function FloatingNavbar() {
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  const [activeItem, setActiveItem] = React.useState<string | null>(null);

  useMotionValueEvent(scrollY, "change", (latest) => {
    setScrolled(latest > 20);
  });

  return (
    <motion.header
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className={cn(
        'fixed inset-x-0 top-0 z-50 transition-all duration-500',
        scrolled ? 'py-4' : 'py-6'
      )}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div
          className={cn(
            'mx-auto flex w-full max-w-5xl items-center justify-between rounded-full px-5 py-2.5 transition-all duration-500',
            scrolled
              ? 'glass-strong premium-shadow-lg scale-100'
              : 'bg-transparent border border-transparent scale-[1.01]'
          )}
        >
          <Link href="/" className="flex items-center gap-2 group z-50 relative">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-foreground text-background shadow-md transition-transform duration-300 group-hover:scale-105">
              <GraduationCap className="h-4 w-4" />
            </span>
            <span className="font-display text-[1.05rem] font-bold tracking-tight">
              Scholara.
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex absolute left-1/2 -translate-x-1/2">
            {LINKS.map((l) => (
              <div 
                key={l.href} 
                className="relative"
                onMouseEnter={() => setActiveItem(l.href)}
                onMouseLeave={() => setActiveItem(null)}
              >
                <Link
                  href={l.href}
                  className={cn(
                    "relative z-10 block rounded-full px-4 py-2 text-sm font-medium transition-colors duration-200",
                    activeItem === l.href ? "text-foreground" : "text-muted-foreground"
                  )}
                >
                  {l.label}
                </Link>
                {activeItem === l.href && (
                  <motion.div
                    layoutId="navbar-indicator"
                    className="absolute inset-0 z-0 rounded-full bg-accent/80 dark:bg-accent/50"
                    transition={{ type: 'spring', bounce: 0.2, duration: 0.6 }}
                  />
                )}
              </div>
            ))}
          </nav>

          <div className="flex items-center gap-3 z-50 relative">
            {/* <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex rounded-full text-sm font-medium h-9 px-4">
              <Link href="#portals">Sign in</Link>
            </Button> */}
            <Button asChild size="sm" className="group hidden sm:inline-flex rounded-full bg-foreground text-background hover:bg-foreground/90 h-9 px-5">
              <Link href="#pricing">
                Get Started
                <ArrowRight className="ml-1.5 h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden rounded-full h-9 w-9"
              onClick={() => setOpen((v) => !v)}
            >
              <motion.div
                animate={{ rotate: open ? 90 : 0 }}
                transition={{ duration: 0.2 }}
              >
                {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </motion.div>
            </Button>
          </div>
        </div>

        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, y: -20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.95 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="glass-strong mt-4 overflow-hidden rounded-3xl premium-shadow-lg md:hidden origin-top max-w-sm mx-auto"
            >
              <div className="flex flex-col p-4 space-y-1">
                {LINKS.map((l, i) => (
                  <motion.div
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 + 0.1 }}
                    key={l.href}
                  >
                    <Link
                      href={l.href}
                      onClick={() => setOpen(false)}
                      className="block rounded-xl px-4 py-3.5 text-sm font-medium text-muted-foreground hover:bg-accent/50 hover:text-foreground transition-all"
                    >
                      {l.label}
                    </Link>
                  </motion.div>
                ))}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="pt-2 pb-1"
                >
                  <Link
                    href="#pricing"
                    onClick={() => setOpen(false)}
                    className="flex items-center justify-center rounded-xl bg-foreground text-background px-4 py-3.5 text-sm font-semibold transition-all hover:opacity-90"
                  >
                    Get Started Free
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </motion.div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.header>
  );
}
