import { ButtonLink } from "@/components/ui/Button";
import { Section } from "@/components/ui/Section";
import { EnquiryForm } from "@/components/forms/EnquiryForm";

export function FinalCta() {
  return (
    <Section tone="navy" id="enquire" labelledBy="cta-title">
      <div aria-hidden className="absolute -right-24 top-0 h-96 w-96 rounded-full bg-gold-500/15 blur-3xl" />
      <div className="relative grid items-start gap-12 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <p className="eyebrow eyebrow-light">Start today</p>
          <h2 id="cta-title" className="mt-3 text-4xl leading-tight text-white sm:text-5xl">Ready to plan your next step?</h2>
          <p className="mt-5 max-w-lg text-lg leading-8 text-navy-100">
            Tell us a little about your plans. A counsellor will review your request and get back to you. Free consultation, no obligation.
          </p>
          <div className="mt-8">
            <ButtonLink href="/book-consultation" variant="gold" size="lg">Book Free Consultation</ButtonLink>
          </div>
        </div>
        <div className="rounded-3xl bg-white p-6 text-ink shadow-lift sm:p-8">
          <h3 className="font-display text-2xl text-navy-950">Send an enquiry</h3>
          <EnquiryForm id="home-enquiry" compact className="mt-5" />
        </div>
      </div>
    </Section>
  );
}
