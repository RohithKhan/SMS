'use client';

import { Reveal, Section, SectionHeading } from '@/components/site/section';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

const FAQS = [
  {
    question: "How long does it take to deploy Scholara across our schools?",
    answer: "For a standard deployment of 5-10 schools, full migration and training typically takes 3-4 weeks. We assign a dedicated deployment engineer who handles the entire process, meaning zero downtime for your current operations."
  },
  {
    question: "Can Scholara integrate with our existing financial software?",
    answer: "Yes. Scholara offers robust API access and native integrations with popular financial systems like QuickBooks, Xero, and specialized regional accounting software used by educational boards."
  },
  {
    question: "How does the multi-tenant architecture ensure data privacy?",
    answer: "Each school operates in a completely isolated data tenant. Even though they run on shared infrastructure, the data is logically separated and encrypted. A user in School A cannot query or access data in School B unless specifically authorized via network-level permissions."
  },
  {
    question: "Do parents need to pay to use the mobile portal?",
    answer: "No. The parent portal is completely free for families to use and is included in your institution's subscription plan. We believe parent engagement should never be behind a paywall."
  },
  {
    question: "What happens if we exceed our storage limits?",
    answer: "Our Enterprise plan includes unlimited storage. For Growth plans, we provide ample storage that 99% of schools never hit. If you do approach your limit, we'll notify you well in advance, and you can seamlessly upgrade or add a storage pack."
  }
];

export function FAQ() {
  return (
    <Section id="faq" className="py-24 bg-background">
      <div className="max-w-3xl mx-auto">
        <SectionHeading
          eyebrow="FAQ"
          title="Common Questions"
          description="Everything you need to know about the product and billing."
        />

        <Reveal delay={0.2} className="mt-16">
          <Accordion type="single" collapsible className="w-full space-y-4">
            {FAQS.map((faq, i) => (
              <AccordionItem key={i} value={`item-${i}`} className="border border-white/10 bg-black/5 dark:bg-white/5 px-6 rounded-2xl data-[state=open]:bg-black/10 dark:data-[state=open]:bg-white/10 transition-colors">
                <AccordionTrigger className="text-left font-semibold text-[15px] hover:no-underline py-6">
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground leading-relaxed pb-6">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Reveal>
      </div>
    </Section>
  );
}
