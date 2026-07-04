import Container from "./Container";

export interface Faq {
  q: string;
  a: string;
}

/** FAQ block + FAQPage structured data for the SEO landing pages. */
export default function FaqSection({ faqs, title = "Questions, answered" }: { faqs: Faq[]; title?: string }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <section className="py-16">
      <Container className="max-w-3xl">
        <h2 className="font-display font-bold tracking-tight text-3xl md:text-4xl">{title}</h2>
        <dl className="mt-8 divide-y divide-ink/10">
          {faqs.map((f) => (
            <div key={f.q} className="py-5">
              <dt className="font-medium">{f.q}</dt>
              <dd className="mt-2 text-stone">{f.a}</dd>
            </div>
          ))}
        </dl>
      </Container>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
    </section>
  );
}
