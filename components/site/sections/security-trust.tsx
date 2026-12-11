'use client';

import { motion } from 'framer-motion';
import { Reveal, Section, SectionHeading } from '@/components/site/section';
import { ShieldCheck, Lock, HardDrive, Cloud, FileCode2, History } from 'lucide-react';

const SECURITY_FEATURES = [
  { icon: Lock, title: 'End-to-End Encryption', desc: 'All data is encrypted at rest (AES-256) and in transit (TLS 1.3). Your institution’s information is completely unreadable to unauthorized parties.' },
  { icon: ShieldCheck, title: 'Role-Based Access Control', desc: 'Granular permissions ensure staff, teachers, and admins only access the exact data they need to perform their duties.' },
  { icon: History, title: 'Immutable Audit Logs', desc: 'Every action, login, and data modification is logged immutably, ensuring complete traceability and compliance.' },
  { icon: Cloud, title: '99.99% Guaranteed Uptime', desc: 'Deployed on enterprise-grade cloud infrastructure with automatic failover and load balancing across multiple availability zones.' },
  { icon: HardDrive, title: 'Automated Daily Backups', desc: 'Your data is backed up automatically every 12 hours and stored in geo-redundant vaults to guarantee zero data loss.' },
  { icon: FileCode2, title: 'Compliance Ready', desc: 'Built to meet the stringent requirements of FERPA, GDPR, and other international data protection regulations.' },
];

export function SecurityTrust() {
  return (
    <Section id="security" className="py-24 bg-background border-t border-white/5">
      <div className="grid lg:grid-cols-2 gap-16 items-center">
        
        {/* Left: Animated Shield Visual */}
        <Reveal className="order-2 lg:order-1 relative aspect-square max-w-md mx-auto w-full flex items-center justify-center">
           <div className="absolute inset-0 bg-green-500/10 blur-[100px] rounded-full z-0" />
           
           <div className="relative z-10 w-full h-full max-w-[320px] max-h-[320px] rounded-full border border-green-500/20 flex items-center justify-center">
              <motion.div 
                animate={{ rotate: 360 }} 
                transition={{ duration: 40, repeat: Infinity, ease: "linear" }}
                className="absolute inset-0 rounded-full border-t border-r border-green-500/30 border-dashed"
              />
              
              <div className="w-[240px] h-[240px] rounded-full border border-green-500/30 flex items-center justify-center bg-background/50 backdrop-blur-sm">
                <motion.div 
                  animate={{ rotate: -360 }} 
                  transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
                  className="absolute inset-0 rounded-full border-b border-l border-green-500/40 border-dotted"
                />

                <div className="w-[160px] h-[160px] rounded-full border border-green-500/50 flex items-center justify-center bg-green-500/5 premium-shadow">
                  <motion.div
                    animate={{ scale: [1, 1.05, 1], opacity: [0.8, 1, 0.8] }}
                    transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                    className="flex flex-col items-center gap-2"
                  >
                    <ShieldCheck className="w-16 h-16 text-green-500" />
                    <span className="text-xs font-medium text-green-500 uppercase tracking-widest">Secured</span>
                  </motion.div>
                </div>
              </div>
           </div>

           {/* Floating nodes */}
           {[
             { top: '10%', left: '20%', delay: 0 },
             { top: '80%', left: '15%', delay: 1 },
             { top: '40%', right: '10%', delay: 2 },
             { bottom: '15%', right: '25%', delay: 3 },
           ].map((pos, i) => (
             <motion.div
               key={i}
               animate={{ y: [0, -15, 0], opacity: [0.5, 1, 0.5] }}
               transition={{ duration: 4, delay: pos.delay, repeat: Infinity, ease: "easeInOut" }}
               className="absolute w-2 h-2 bg-green-500 rounded-full shadow-[0_0_10px_rgba(34,197,94,0.8)]"
               style={{ top: pos.top, left: pos.left, right: pos.right, bottom: pos.bottom }}
             />
           ))}
        </Reveal>

        {/* Right: Content */}
        <div className="order-1 lg:order-2">
          <SectionHeading
            align="left"
            eyebrow="Enterprise Trust"
            title={
              <>
                Uncompromising <br />
                <span className="text-primary">Data Security.</span>
              </>
            }
            description="Your institution's data is your most valuable asset. Scholara is engineered with bank-grade security protocols to ensure it remains protected, private, and always available."
          />

          <div className="mt-12 space-y-8">
            {SECURITY_FEATURES.map((feature, i) => (
              <Reveal key={i} delay={i * 0.1}>
                <div className="flex gap-4 group">
                  <div className="mt-1 w-10 h-10 rounded-xl bg-black/5 dark:bg-white/5 border border-white/10 flex items-center justify-center shrink-0 group-hover:bg-primary/10 group-hover:border-primary/20 transition-colors">
                    <feature.icon className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-foreground mb-1">{feature.title}</h4>
                    <p className="text-sm text-muted-foreground leading-relaxed">{feature.desc}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </Section>
  );
}
