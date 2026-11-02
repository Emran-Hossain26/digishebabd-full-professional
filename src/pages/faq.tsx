// FAQ page — admin-managed accordion.

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/site/bits";
import { useData } from "@/data/store";
import { usePageMeta } from "@/lib/seo";
import { Link } from "react-router-dom";

export function FaqPage() {
  const faqs = useData("faqs");
  usePageMeta("FAQ", "Answers about payments, delivery, warranty and more.");
  const active = faqs.filter((f) => f.active).sort((a, b) => a.order - b.order);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <div className="text-center">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Frequently Asked Questions</h1>
        <p className="mt-2 text-muted-foreground">Everything about payments, delivery and warranty.</p>
      </div>

      {active.length === 0 ? (
        <EmptyState className="mt-8" title="No FAQs yet" />
      ) : (
        <Accordion type="single" collapsible className="mt-8">
          {active.map((f) => (
            <AccordionItem key={f.id} value={f.id}>
              <AccordionTrigger className="text-left text-sm font-bold sm:text-base">{f.q}</AccordionTrigger>
              <AccordionContent className="text-sm leading-relaxed text-muted-foreground">{f.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      )}

      <div className="mt-10 rounded-2xl bg-accent px-6 py-8 text-center">
        <h2 className="text-lg font-extrabold text-accent-foreground">Still have questions?</h2>
        <p className="mt-1 text-sm text-accent-foreground/80">Message us — we usually reply within minutes (9am–11pm).</p>
        <Button asChild className="mt-4"><Link to="/contact">Contact Support</Link></Button>
      </div>
    </div>
  );
}
