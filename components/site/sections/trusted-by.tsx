'use client';

import { motion } from 'framer-motion';
import { Building2, Landmark, GraduationCap, Library, School, BookOpen } from 'lucide-react';
import { staggerContainer, slideUp } from '@/lib/animations';

const LOGOS = [
  { name: 'Stanford High', icon: Landmark },
  { name: 'Obridge Academy', icon: Building2 },
  { name: 'St. Peter College', icon: GraduationCap },
  { name: 'Westminster', icon: Library },
  { name: 'Trinity Prep', icon: School },
  { name: 'Eton Institute', icon: BookOpen },
];

export function TrustedBy() {
  return (
    <section className="w-full py-16 md:py-24 border-y border-white/5 bg-background/50 backdrop-blur-sm">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="text-sm font-medium text-muted-foreground uppercase tracking-widest mb-10"
        >
          Powering the operations of premier institutions globally
        </motion.p>
        
        <motion.div
          variants={staggerContainer}
          initial="initial"
          whileInView="animate"
          viewport={{ once: true, margin: "-100px" }}
          className="flex flex-wrap justify-center gap-x-12 gap-y-10 md:gap-x-20 opacity-60 grayscale hover:grayscale-0 transition-all duration-700"
        >
          {LOGOS.map((Logo, i) => (
            <motion.div
              key={i}
              variants={slideUp}
              className="flex items-center gap-3 text-foreground hover:text-primary transition-colors cursor-pointer group"
            >
              <Logo.icon className="w-8 h-8 opacity-70 group-hover:opacity-100 transition-opacity" />
              <span className="font-display font-bold text-lg md:text-xl tracking-tight opacity-70 group-hover:opacity-100 transition-opacity">
                {Logo.name}
              </span>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
