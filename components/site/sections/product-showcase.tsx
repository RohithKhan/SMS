'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Reveal, Section, SectionHeading } from '@/components/site/section';
import { cn } from '@/lib/utils';
import { Users, CalendarCheck, BarChart3, Bell, ShieldCheck, FileText, CheckCircle2 } from 'lucide-react';

const TABS = [
  { id: 'attendance', label: 'Attendance', icon: CalendarCheck },
  { id: 'students', label: 'Students', icon: Users },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'notices', label: 'Notices', icon: Bell },
];

function AttendanceUI() {
  return (
    <div className="w-full h-[400px] bg-background/50 rounded-xl border border-white/10 p-6 flex flex-col shadow-inner">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h4 className="font-semibold text-sm">Grade 10-A Attendance</h4>
          <p className="text-xs text-muted-foreground">Today, {new Date().toLocaleDateString()}</p>
        </div>
        <div className="px-3 py-1 bg-green-500/20 text-green-500 rounded-full text-xs font-medium">
          96% Present
        </div>
      </div>
      
      <div className="flex-1 overflow-hidden space-y-2">
        {[
          { name: 'Alex Johnson', id: 'STD-1001', status: 'present' },
          { name: 'Sarah Connor', id: 'STD-1002', status: 'present' },
          { name: 'Michael Smith', id: 'STD-1003', status: 'absent' },
          { name: 'Emily Davis', id: 'STD-1004', status: 'late' },
          { name: 'James Wilson', id: 'STD-1005', status: 'present' },
        ].map((s, i) => (
          <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-black/5 dark:bg-white/5 border border-white/5">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-[10px] font-bold text-primary">
                {s.name.charAt(0)}
              </div>
              <div>
                <p className="text-xs font-semibold">{s.name}</p>
                <p className="text-[10px] text-muted-foreground">{s.id}</p>
              </div>
            </div>
            
            <div className="flex gap-2">
              <div className={cn(
                "w-6 h-6 rounded-md flex items-center justify-center", 
                s.status === 'present' ? 'bg-green-500/20 text-green-500' : 'bg-background border border-white/10'
              )}>
                <CheckCircle2 className="w-3 h-3" />
              </div>
              <div className={cn(
                "w-6 h-6 rounded-md flex items-center justify-center", 
                s.status === 'absent' ? 'bg-red-500/20 text-red-500' : 'bg-background border border-white/10'
              )}>
                <span className="text-[10px] font-bold">A</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function StudentsUI() {
  return (
    <div className="w-full h-[400px] bg-background/50 rounded-xl border border-white/10 p-6 flex flex-col shadow-inner">
      <div className="flex justify-between items-center mb-6">
        <h4 className="font-semibold text-sm">Student Directory</h4>
        <div className="w-48 h-8 rounded-md bg-black/10 dark:bg-white/10 border border-white/5 flex items-center px-3">
          <span className="text-[10px] text-muted-foreground">Search students...</span>
        </div>
      </div>
      
      <div className="grid grid-cols-2 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="p-4 rounded-xl bg-black/5 dark:bg-white/5 border border-white/5 flex items-center gap-4">
             <div className="w-12 h-12 rounded-full bg-primary/20" />
             <div>
               <div className="w-24 h-3 bg-white/20 rounded-full mb-2" />
               <div className="w-16 h-2 bg-white/10 rounded-full" />
             </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function AnalyticsUI() {
  return (
    <div className="w-full h-[400px] bg-background/50 rounded-xl border border-white/10 p-6 flex flex-col shadow-inner">
      <div className="flex justify-between items-center mb-6">
        <h4 className="font-semibold text-sm">Revenue vs Expenses</h4>
        <select className="bg-background border border-white/10 text-xs rounded-md px-2 py-1 outline-none">
          <option>This Year</option>
        </select>
      </div>
      
      <div className="flex-1 flex items-end gap-4 px-4 pb-4">
        {[60, 40, 80, 50, 90, 70, 100].map((h, i) => (
          <div key={i} className="flex-1 flex flex-col justify-end gap-1 group">
            <div className="w-full bg-chart-1/80 rounded-t-sm transition-all group-hover:bg-chart-1" style={{ height: `${h}%` }} />
            <div className="w-full bg-chart-2/80 rounded-t-sm transition-all group-hover:bg-chart-2" style={{ height: `${h - 20}%` }} />
          </div>
        ))}
      </div>
    </div>
  );
}

function NoticesUI() {
  return (
    <div className="w-full h-[400px] bg-background/50 rounded-xl border border-white/10 p-6 flex flex-col shadow-inner">
      <div className="flex justify-between items-center mb-6">
        <h4 className="font-semibold text-sm">Recent Notices</h4>
        <div className="px-3 py-1 bg-primary text-primary-foreground rounded-md text-[10px] font-medium">
          + New Notice
        </div>
      </div>
      
      <div className="space-y-3">
        {[
          { title: 'Annual Sports Day 2026', date: 'Oct 12', status: 'Published' },
          { title: 'Mid-term Examination Schedule', date: 'Oct 10', status: 'Published' },
          { title: 'Parent-Teacher Meeting', date: 'Oct 05', status: 'Draft' },
        ].map((n, i) => (
          <div key={i} className="p-3 rounded-lg bg-black/5 dark:bg-white/5 border border-white/5 flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <FileText className="w-4 h-4 text-primary" />
              </div>
              <div>
                <p className="text-xs font-semibold">{n.title}</p>
                <p className="text-[10px] text-muted-foreground">{n.date}</p>
              </div>
            </div>
            <div className={cn(
              "px-2 py-0.5 rounded text-[9px] font-medium border",
              n.status === 'Published' ? "bg-green-500/10 text-green-500 border-green-500/20" : "bg-yellow-500/10 text-yellow-500 border-yellow-500/20"
            )}>
              {n.status}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProductShowcase() {
  const [activeTab, setActiveTab] = useState(TABS[0].id);

  return (
    <Section id="showcase" className="py-24">
      <SectionHeading
        eyebrow="Interactive Showcase"
        title={<>Experience the platform.</>}
        description="A beautiful interface that requires zero training. Everything is exactly where you expect it to be."
      />

      <Reveal className="mt-16 max-w-5xl mx-auto">
        <div className="glass-strong rounded-[2.5rem] p-4 md:p-8 premium-shadow-lg border border-white/10 relative overflow-hidden">
          {/* Decorative */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 blur-[100px] rounded-full pointer-events-none" />
          
          <div className="flex flex-col lg:flex-row gap-8">
            
            {/* Sidebar Tabs */}
            <div className="flex lg:flex-col gap-2 overflow-x-auto lg:w-64 flex-shrink-0 pb-4 lg:pb-0 scrollbar-hide">
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "relative flex items-center gap-3 px-4 py-3.5 rounded-xl text-sm font-medium transition-all duration-300 text-left whitespace-nowrap",
                    activeTab === tab.id ? "text-foreground" : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                  )}
                >
                  {activeTab === tab.id && (
                    <motion.div
                      layoutId="showcase-tab"
                      className="absolute inset-0 bg-white/10 dark:bg-white/5 rounded-xl border border-white/10"
                      initial={false}
                      transition={{ type: 'spring', bounce: 0.2, duration: 0.6 }}
                    />
                  )}
                  <tab.icon className={cn("w-4 h-4 relative z-10 transition-colors", activeTab === tab.id ? "text-primary" : "")} />
                  <span className="relative z-10">{tab.label}</span>
                </button>
              ))}
            </div>

            {/* Content Area */}
            <div className="flex-1 relative bg-black/20 dark:bg-black/40 rounded-2xl border border-white/5 overflow-hidden">
              <div className="h-10 border-b border-white/5 flex items-center px-4 gap-2 bg-black/10">
                <div className="flex gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-white/20" />
                  <div className="w-2.5 h-2.5 rounded-full bg-white/20" />
                  <div className="w-2.5 h-2.5 rounded-full bg-white/20" />
                </div>
                <div className="mx-auto flex items-center gap-2 px-3 py-1 rounded-md bg-white/5 text-[10px] font-medium text-muted-foreground border border-white/5">
                  <ShieldCheck className="w-3 h-3 text-green-500" />
                  Preview Mode
                </div>
              </div>

              <div className="p-4 md:p-6 bg-gradient-to-b from-transparent to-background/5">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, y: 10, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.98 }}
                    transition={{ duration: 0.3 }}
                  >
                    {activeTab === 'attendance' && <AttendanceUI />}
                    {activeTab === 'students' && <StudentsUI />}
                    {activeTab === 'analytics' && <AnalyticsUI />}
                    {activeTab === 'notices' && <NoticesUI />}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

          </div>
        </div>
      </Reveal>
    </Section>
  );
}
