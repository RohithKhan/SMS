'use client';

import Link from 'next/link';
import { motion, useMotionTemplate, useMotionValue } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Reveal, Section, SectionHeading } from '@/components/site/section';
import { ROLES } from '@/lib/roles';
import { cn } from '@/lib/utils';
import React, { MouseEvent } from 'react';

function RoleCard({ role }: { role: typeof ROLES[0] }) {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  function handleMouseMove({ currentTarget, clientX, clientY }: MouseEvent) {
    const { left, top } = currentTarget.getBoundingClientRect();
    mouseX.set(clientX - left);
    mouseY.set(clientY - top);
  }

  return (
    <motion.div
      whileHover={{ y: -4 }}
      onMouseMove={handleMouseMove}
      transition={{ type: 'spring', stiffness: 300, damping: 22 }}
      className="group relative h-full overflow-hidden rounded-[2rem] border border-white/10 bg-black/5 dark:bg-white/5 p-6 md:p-8 transition-colors hover:bg-black/10 dark:hover:bg-white/10"
    >
      <motion.div
        className="pointer-events-none absolute -inset-px rounded-[2rem] opacity-0 transition duration-300 group-hover:opacity-100"
        style={{
          background: useMotionTemplate`
            radial-gradient(
              400px circle at ${mouseX}px ${mouseY}px,
              rgba(120, 119, 198, 0.1),
              transparent 80%
            )
          `,
        }}
      />
      
      <div className={cn(
        'pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full opacity-0 blur-3xl transition-opacity duration-700 group-hover:opacity-100 bg-gradient-to-br',
        role.accent
      )} />
      
      <div className="relative z-10 flex flex-col h-full">
        <span className={cn(
          'flex h-12 w-12 items-center justify-center rounded-2xl text-foreground ring-1 shadow-sm transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-3 bg-gradient-to-br',
          role.accent,
          role.ring
        )}>
          <role.icon className="h-5 w-5" />
        </span>
        
        <h3 className="mt-6 font-display text-xl font-semibold tracking-tight">{role.name}</h3>
        <p className="mt-1 text-xs font-medium uppercase tracking-widest text-primary/80 mb-3">
          {role.tagline}
        </p>
        <p className="text-sm leading-relaxed text-muted-foreground flex-grow mb-8">
          {role.description}
        </p>
        
        <Link 
          href={role.loginPath}
          className="inline-flex items-center justify-center w-full rounded-xl bg-background border border-white/10 py-3 text-sm font-semibold transition-all hover:bg-foreground hover:text-background"
        >
          Access Portal
          <ArrowRight className="ml-2 h-4 w-4" />
        </Link>
      </div>
    </motion.div>
  );
}

export function RoleBasedAccess() {
  return (
    <Section id="portals" className="py-32">
      <SectionHeading
        eyebrow="Role-Based Workspaces"
        title={
          <>
            Eight portals. <br className="hidden md:block" />
            <span className="text-muted-foreground">One unified platform.</span>
          </>
        }
        description="Every stakeholder gets a purpose-built, secure workspace designed exclusively for their operational needs."
      />

      <div className="mt-20 grid gap-6 sm:grid-cols-2 lg:grid-cols-4 max-w-7xl mx-auto px-4 sm:px-6">
        {ROLES.map((role, i) => (
          <Reveal key={role.slug} delay={(i % 4) * 0.1}>
            <RoleCard role={role} />
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
