'use client';

import { motion, useMotionTemplate, useMotionValue } from 'framer-motion';
import { Reveal, Section, SectionHeading } from '@/components/site/section';
import { Layers, ShieldCheck, Zap, Globe, Database, Network, School } from 'lucide-react';
import React, { MouseEvent } from 'react';
import { cn } from '@/lib/utils';

interface FeatureCardProps {
  title: string;
  description: string;
  icon: React.ElementType;
  className?: string;
  children?: React.ReactNode;
}

function FeatureCard({ title, description, icon: Icon, className, children }: FeatureCardProps) {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  function handleMouseMove({ currentTarget, clientX, clientY }: MouseEvent) {
    const { left, top } = currentTarget.getBoundingClientRect();
    mouseX.set(clientX - left);
    mouseY.set(clientY - top);
  }

  return (
    <div
      className={cn(
        "group relative flex flex-col rounded-3xl border border-white/10 bg-black/5 dark:bg-white/5 overflow-hidden transition-all hover:bg-black/10 dark:hover:bg-white/10",
        className
      )}
      onMouseMove={handleMouseMove}
    >
      <motion.div
        className="pointer-events-none absolute -inset-px rounded-3xl opacity-0 transition duration-300 group-hover:opacity-100"
        style={{
          background: useMotionTemplate`
            radial-gradient(
              650px circle at ${mouseX}px ${mouseY}px,
              rgba(120, 119, 198, 0.15),
              transparent 80%
            )
          `,
        }}
      />
      
      <div className="relative flex h-full flex-col p-8 z-10">
        <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-foreground text-background shadow-lg">
          <Icon className="h-6 w-6" />
        </div>
        <h3 className="mb-3 font-display text-xl font-semibold tracking-tight">{title}</h3>
        <p className="text-muted-foreground leading-relaxed flex-grow">{description}</p>
        
        {children && (
          <div className="mt-8 flex-1">
            {children}
          </div>
        )}
      </div>
    </div>
  );
}

export function PlatformOverview() {
  return (
    <Section id="platform" className="pt-24 pb-32">
      <SectionHeading
        eyebrow="Platform Architecture"
        title={
          <>
            Engineered for <span className="text-primary">unlimited scale.</span>
          </>
        }
        description="Scholara isn't just a management tool. It's an enterprise-grade operating system designed from the ground up for massive educational networks."
      />

      <div className="mx-auto mt-20 max-w-6xl grid grid-cols-1 md:grid-cols-3 gap-6 px-4 sm:px-6">
        
        {/* Large Card 1 */}
        <Reveal delay={0.1} className="md:col-span-2">
          <FeatureCard
            icon={Network}
            title="True Multi-Tenancy"
            description="Manage a single campus or a network of hundreds of schools from one unified dashboard. Each institution is securely isolated by tenant with independent branding and policies, all running on shared, hyper-scalable infrastructure."
            className="md:row-span-2 min-h-[400px]"
          >
            <div className="w-full h-full rounded-xl border border-white/10 bg-background/50 flex items-center justify-center overflow-hidden relative">
              <div className="absolute inset-0 grid-pattern opacity-10" />
              {/* Abstract visualization of multi-tenancy */}
              <div className="relative flex items-center justify-center gap-8 w-full">
                <div className="flex flex-col gap-4">
                  {[1,2,3].map(i => (
                    <motion.div 
                      key={i}
                      initial={{ opacity: 0.5, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 2, repeat: Infinity, repeatType: "reverse", delay: i * 0.2 }}
                      className="w-16 h-12 rounded-lg bg-primary/20 border border-primary/30 flex items-center justify-center"
                    >
                      <School className="w-5 h-5 text-primary" />
                    </motion.div>
                  ))}
                </div>
                
                <div className="h-px w-16 bg-gradient-to-r from-primary/50 to-chart-2/50" />
                
                <motion.div 
                  animate={{ scale: [1, 1.05, 1], boxShadow: ["0 0 0 0 rgba(120,119,198,0)", "0 0 40px 10px rgba(120,119,198,0.2)", "0 0 0 0 rgba(120,119,198,0)"] }}
                  transition={{ duration: 4, repeat: Infinity }}
                  className="w-24 h-24 rounded-2xl bg-foreground text-background flex items-center justify-center z-10"
                >
                  <Database className="w-10 h-10" />
                </motion.div>
              </div>
            </div>
          </FeatureCard>
        </Reveal>

        {/* Small Card 1 */}
        <Reveal delay={0.2} className="md:col-span-1">
          <FeatureCard
            icon={Zap}
            title="Real-time Synchronization"
            description="Attendance, notices, and grades propagate instantly via WebSockets to staff and parents."
          />
        </Reveal>

        {/* Small Card 2 */}
        <Reveal delay={0.3} className="md:col-span-1">
          <FeatureCard
            icon={ShieldCheck}
            title="Bank-grade Security"
            description="Role-based access controls, comprehensive audit trails, and automated compliance reporting."
          />
        </Reveal>

        {/* Medium Card Spanning Full Width */}
        <Reveal delay={0.4} className="md:col-span-3">
          <FeatureCard
            icon={Layers}
            title="Unified Data Architecture"
            description="A single, cohesive schema across every module. Changes in admissions immediately reflect in finance and academics without manual syncing or fragile integrations."
            className="flex flex-col md:flex-row gap-8 items-center"
          >
            <div className="w-full flex-1 flex justify-end">
               {/* Decorative elements representing unified data */}
               <div className="flex -space-x-4">
                 {['bg-blue-500', 'bg-cyan-500', 'bg-teal-500', 'bg-indigo-500'].map((color, i) => (
                   <motion.div 
                     key={i}
                     initial={{ y: 0 }}
                     animate={{ y: [0, -10, 0] }}
                     transition={{ duration: 3, delay: i * 0.2, repeat: Infinity }}
                     className={`w-16 h-16 rounded-full ${color} mix-blend-multiply dark:mix-blend-screen opacity-80 blur-md border-2 border-background`}
                   />
                 ))}
               </div>
            </div>
          </FeatureCard>
        </Reveal>

      </div>
    </Section>
  );
}
