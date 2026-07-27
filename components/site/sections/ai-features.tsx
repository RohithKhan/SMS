'use client';

import { motion } from 'framer-motion';
import { Reveal, Section, SectionHeading } from '@/components/site/section';
import { BrainCircuit, Sparkles, LineChart, FileEdit, UserCheck, Settings, BookOpen } from 'lucide-react';
import { cn } from '@/lib/utils';

const AI_FEATURES = [
  { icon: UserCheck, title: 'Attendance Insights', desc: 'Predict absentee trends and flag students at risk of falling behind before it happens.' },
  { icon: LineChart, title: 'Performance Prediction', desc: 'Machine learning models analyze grades to forecast academic trajectories and suggest interventions.' },
  { icon: FileEdit, title: 'Notice Generator', desc: 'Draft professional, perfectly-toned circulars and emails in seconds with contextual AI.' },
  { icon: Settings, title: 'Administrative Assistant', desc: 'Automate scheduling conflicts, resource allocation, and routine queries via AI chatbots.' },
  { icon: BookOpen, title: 'Student Analytics', desc: 'Deep semantic analysis of teacher feedback and behavioral logs to understand student well-being.' },
  { icon: BrainCircuit, title: 'Automated Reports', desc: 'Generate comprehensive term reports with personalized AI-written summaries for every student.' },
];

export function AIFeatures() {
  return (
    <Section id="ai" className="relative py-32 overflow-hidden border-t border-white/5">
      {/* Intense Glowing AI Background */}
      <div className="absolute inset-0 bg-black/90 z-[-2]" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-[800px] aspect-square bg-[conic-gradient(from_90deg_at_50%_50%,#000000_0%,#3b82f6_50%,#a855f7_100%)] opacity-20 blur-[120px] rounded-full z-[-1] animate-spin-slow" style={{ animationDuration: '20s' }} />
      <div className="absolute inset-0 bg-[url('/grid.svg')] bg-center [mask-image:radial-gradient(ellipse_at_center,transparent_20%,black_80%)] opacity-20 z-[-1]" />

      <SectionHeading
        eyebrow="Scholara Intelligence"
        title={
          <span className="text-white">
            Education meets <br className="hidden md:block" />
            <span className="bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400 bg-clip-text text-transparent">
              Artificial Intelligence.
            </span>
          </span>
        }
        description={
          <span className="text-gray-400">
            Automate the mundane. Uncover hidden insights. Scholara AI works silently in the background to empower educators and administrators like never before.
          </span>
        }
      />

      <div className="mt-24 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 max-w-6xl mx-auto px-4 sm:px-6">
        {AI_FEATURES.map((feature, i) => (
          <Reveal key={i} delay={i * 0.1}>
            <div className="group relative h-full rounded-3xl border border-white/10 bg-white/5 p-8 backdrop-blur-md transition-all duration-500 hover:bg-white/10 overflow-hidden">
              {/* Subtle hover gradient */}
              <div className="absolute -inset-px rounded-3xl opacity-0 group-hover:opacity-100 transition duration-500 bg-gradient-to-br from-blue-500/10 via-purple-500/10 to-transparent pointer-events-none" />
              
              <div className="relative z-10 flex flex-col h-full">
                <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-white shadow-[0_0_20px_rgba(168,85,247,0.15)] group-hover:shadow-[0_0_30px_rgba(168,85,247,0.3)] transition-shadow duration-500 border border-white/10">
                  <feature.icon className="h-6 w-6 text-purple-300 group-hover:text-purple-200 transition-colors" />
                </div>
                
                <h3 className="mb-3 font-display text-lg font-semibold tracking-tight text-white">{feature.title}</h3>
                <p className="text-sm leading-relaxed text-gray-400 flex-grow">{feature.desc}</p>
                
                <div className="mt-6 flex items-center gap-2 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300">
                  <Sparkles className="w-3 h-3 text-blue-400" />
                  <span className="text-xs font-medium text-blue-400">Powered by AI</span>
                </div>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
