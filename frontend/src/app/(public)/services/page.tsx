import type { Metadata } from 'next';
import { Check } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { Section } from '@/components/ui/Section';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { ButtonLink } from '@/components/ui/Button';
import { Reveal } from '@/components/ui/Reveal';
import { CallToAction } from '@/sections/CallToAction';
import { getServices } from '@/lib/catalog';
import { optimizedImage } from '@/lib/images';
import { withSeo } from '@/lib/seo';
import { cn } from '@/lib/utils';

export async function generateMetadata(): Promise<Metadata> {
  return withSeo({
    title: 'Services',
    description:
      'Influencer marketing, creator partnerships, brand collaborations, campaign management, social media strategy, UGC, content production and digital campaigns.',
    alternates: { canonical: '/services' },
  });
}

export default async function ServicesPage() {
  const services = await getServices();

  return (
    <>
      <Section className="pb-12 pt-20 md:pb-16 md:pt-28">
        <Container>
          <Reveal>
            <SectionHeading
              as="h1"
              eyebrow="Services"
              title="How we help brands and creators work well together."
              description="Each service is shaped around what your brand wants to achieve."
            />
          </Reveal>
        </Container>
      </Section>

      {services.length === 0 ? (
        <Section tone="alt" className="py-16">
          <Container>
            <p className="text-lg">Our services are being updated. Please check back soon.</p>
          </Container>
        </Section>
      ) : null}

      {services.map((service, index) => {
        const reverse = index % 2 === 1;
        return (
          <Section
            key={service.slug}
            id={service.slug}
            tone={reverse ? 'alt' : 'white'}
            aria-labelledby={`${service.slug}-heading`}
            className="py-16 md:py-24"
          >
            <Container>
              <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
                <Reveal className={cn(reverse && 'lg:order-2')}>
                  <p className="mb-4 font-serif text-sm font-semibold text-highlight">
                    {String(index + 1).padStart(2, '0')}
                  </p>
                  <h2 id={`${service.slug}-heading`} className="text-3xl sm:text-4xl lg:text-5xl">
                    {service.name}
                  </h2>
                  <p className="mt-5 text-lg leading-relaxed">{service.summary}</p>

                  <h3 className="mt-8 font-sans text-sm font-semibold uppercase tracking-[0.14em] text-heading">
                    What it includes
                  </h3>
                  <p className="mt-3 leading-relaxed">{service.description}</p>

                  <h3 className="mt-8 font-sans text-sm font-semibold uppercase tracking-[0.14em] text-heading">
                    Business benefits
                  </h3>
                  <ul className="mt-4 space-y-3">
                    {service.benefits.map((benefit) => (
                      <li key={benefit} className="flex gap-3">
                        <Check size={20} className="mt-1 shrink-0 text-highlight" aria-hidden="true" />
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-8">
                    <ButtonLink href="/brand-enquiry">
                      Discuss Your Project
                      <span className="sr-only"> for {service.name}</span>
                    </ButtonLink>
                  </div>
                </Reveal>

                <Reveal delay={0.1} className={cn(reverse && 'lg:order-1')}>
                  {service.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={optimizedImage(service.imageUrl, 1200)}
                      alt={service.imageAlt || service.name}
                      loading="lazy"
                      className="aspect-[4/3] w-full rounded-3xl object-cover"
                    />
                  ) : (
                    <div className="flex aspect-[4/3] items-center justify-center rounded-3xl border border-[color:var(--line)] bg-page p-8 text-center">
                      <p className="max-w-xs text-sm">
                        Editorial photography for {service.name} will be added once licensed images are supplied.
                      </p>
                    </div>
                  )}
                </Reveal>
              </div>
            </Container>
          </Section>
        );
      })}

      <CallToAction />
    </>
  );
}