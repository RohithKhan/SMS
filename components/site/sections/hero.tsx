'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, PlayCircle, ShieldCheck, Sparkles, Users, CheckCircle2, FileText, BellRing, Calendar, BarChart3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AnimatedCounter } from '@/components/site/animated-counter';
import { fadeIn, slideUp, staggerContainer, floatAnimation } from '@/lib/animations';

const TRUST = [
  { value: 120, suffix: '+', label: 'Campuses' },
  { value: 450, suffix: 'K', label: 'Students' },
  { value: 99.99, suffix: '%', label: 'Uptime', decimals: 2 },
  { value: 4, suffix: '.9★', label: 'App Rating', decimals: 1 },
];

function DashboardPreview() {
  return (
    <div className="relative w-full aspect-[4/3] max-w-[600px] mx-auto xl:max-w-none xl:w-[120%] xl:-mr-[20%] z-10">
      {/* Decorative Glows */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-gradient-to-tr from-primary/20 via-chart-2/20 to-transparent blur-3xl -z-10 rounded-full opacity-60" />

      {/* Main Dashboard Window */}
      <motion.div
        initial={{ opacity: 0, y: 40, rotateX: 5 }}
        animate={{ opacity: 1, y: 0, rotateX: 0 }}
        transition={{ duration: 1, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="w-full h-full glass-strong rounded-2xl premium-shadow-lg border border-white/20 dark:border-white/10 overflow-hidden flex flex-col"
        style={{ perspective: 1000 }}
      >
        {/* Window Header */}
        <div className="h-10 border-b border-white/10 flex items-center px-4 gap-2 bg-black/5 dark:bg-white/5">
          <div className="flex gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-red-400/80" />
            <div className="w-2.5 h-2.5 rounded-full bg-yellow-400/80" />
            <div className="w-2.5 h-2.5 rounded-full bg-green-400/80" />
          </div>
          <div className="mx-auto flex items-center gap-2 px-3 py-1 rounded-md bg-background/50 text-[10px] font-medium text-muted-foreground">
            <ShieldCheck className="w-3 h-3 text-green-500" />
            scholara.app/dashboard
          </div>
        </div>

        {/* Dashboard Content */}
        <div className="flex-1 p-4 md:p-6 grid grid-cols-12 gap-4 bg-background/40">
          {/* Sidebar */}
          <div className="col-span-3 space-y-2 hidden md:block">
            {[
              { icon: BarChart3, label: 'Overview', active: true },
              { icon: Users, label: 'Students' },
              { icon: FileText, label: 'Examinations' },
              { icon: Calendar, label: 'Schedule' },
              { icon: BellRing, label: 'Notices' },
            ].map((item, i) => (
              <div
                key={i}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                  item.active ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent'
                }`}
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </div>
            ))}
          </div>

          {/* Main Content Area */}
          <div className="col-span-12 md:col-span-9 space-y-4">
            {/* Top Stats */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Total Students', value: '2,451', change: '+12' },
                { label: 'Attendance', value: '96.4%', change: '+1.2%' },
                { label: 'Fee Collection', value: '$124.5k', change: '+8.4%' },
              ].map((stat, i) => (
                <div key={i} className="glass rounded-xl p-3 border border-white/10 shadow-sm">
                  <p className="text-[10px] text-muted-foreground mb-1">{stat.label}</p>
                  <p className="text-lg font-semibold">{stat.value}</p>
                  <p className="text-[9px] text-green-500 mt-1">{stat.change} this month</p>
                </div>
              ))}
            </div>

            {/* Chart Area Mock */}
            <div className="glass rounded-xl p-4 border border-white/10 h-32 flex items-end gap-2 shadow-sm">
              {[40, 70, 45, 90, 65, 85, 100].map((h, i) => (
                <div key={i} className="w-full bg-primary/20 rounded-t-sm relative group cursor-pointer transition-all hover:bg-primary/40" style={{ height: `${h}%` }}>
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 opacity-0 group-hover:opacity-100 transition-opacity bg-foreground text-background text-[9px] px-1.5 py-0.5 rounded">
                    {h}%
                  </div>
                </div>
              ))}
            </div>
            
            {/* Recent Activity */}
            <div className="glass rounded-xl p-3 border border-white/10 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                 <p className="text-xs font-semibold">Recent Activity</p>
                 <span className="text-[9px] text-primary cursor-pointer">View All</span>
              </div>
              <div className="space-y-2">
                {[
                  { title: 'Grade 10 Results Published', time: '2m ago' },
                  { title: 'New Admission: Sarah Connor', time: '15m ago' },
                ].map((act, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-chart-2" />
                    <p className="text-[10px] flex-1">{act.title}</p>
                    <p className="text-[9px] text-muted-foreground">{act.time}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Floating Live Widgets */}
      <motion.div
        animate={floatAnimation.animate}
        className="absolute -left-6 top-1/4 glass rounded-2xl p-3 premium-shadow-lg border border-white/20 z-20 hidden sm:block"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-green-500/20 text-green-600 dark:text-green-400">
            <CheckCircle2 className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs font-semibold">Attendance Synced</p>
            <p className="text-[10px] text-muted-foreground">Just now • Grade 10-A</p>
          </div>
        </div>
      </motion.div>

      <motion.div
        animate={{
          y: [0, 15, 0],
          transition: { duration: 4, repeat: Infinity, ease: 'easeInOut', delay: 1 }
        }}
        className="absolute -right-8 bottom-1/3 glass rounded-2xl p-3 premium-shadow-lg border border-white/20 z-20 hidden md:block"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-500/20 text-blue-600 dark:text-blue-400">
            <FileText className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs font-semibold">Report Generated</p>
            <p className="text-[10px] text-muted-foreground">Term 2 Analytics</p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export function Hero() {
  return (
    <section className="relative overflow-hidden pt-32 pb-20 sm:pt-40 sm:pb-28">
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-16 lg:grid-cols-2">
          
          {/* Left Content */}
          <motion.div 
            variants={staggerContainer}
            initial="initial"
            animate="animate"
            className="z-20"
          >
            <motion.div variants={slideUp}>
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3.5 py-1.5 text-xs font-medium text-primary backdrop-blur mb-6">
                <Sparkles className="h-3.5 w-3.5" />
                The Next Generation of Education Management
              </div>
            </motion.div>

            <motion.h1
              variants={slideUp}
              className="font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl md:text-6xl"
            >
              The Best School Management for{' '}
              <br className="hidden md:block" />
              <span className="text-gradient animate-gradient-x">modern institutions.</span>
            </motion.h1>

            <motion.p
              variants={slideUp}
              className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground"
            >
              Scholara replaces disjointed software with a beautifully unified, scalable platform. Manage operations, academics, and communications with enterprise-grade security and unprecedented elegance.
            </motion.p>

            <motion.div
              variants={slideUp}
              className="mt-8 flex flex-wrap items-center gap-4"
            >
              <Button asChild size="lg" className="group h-12 rounded-full px-8 text-base bg-foreground text-background hover:bg-foreground/90 transition-all shadow-xl">
                <Link href="#pricing">
                  Start for free
                  <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="h-12 rounded-full px-8 text-base border-border hover:bg-accent hover:text-accent-foreground transition-all">
                <Link href="#platform">
                  <PlayCircle className="mr-2 h-4 w-4" />
                  View Demo
                </Link>
              </Button>
            </motion.div>

            <motion.div variants={slideUp} className="mt-14 border-t border-border/50 pt-8">
              <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-6">
                Trusted by educational leaders worldwide
              </p>
              <dl className="grid max-w-xl grid-cols-2 gap-x-8 gap-y-6 sm:grid-cols-4">
                {TRUST.map((t) => (
                  <div key={t.label}>
                    <dd className="font-display text-2xl font-bold tracking-tight text-foreground">
                      <AnimatedCounter
                        value={t.value}
                        suffix={t.suffix}
                        decimals={t.decimals}
                      />
                    </dd>
                    <dt className="mt-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                      {t.label}
                    </dt>
                  </div>
                ))}
              </dl>
            </motion.div>
          </motion.div>

          {/* Right Content - Dashboard Preview */}
          <DashboardPreview />
          
        </div>
      </div>
    </section>
  );
}
