import type { Metadata } from 'next';
import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { Section } from '@/components/ui/Section';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { ButtonLink } from '@/components/ui/Button';
import { Reveal } from '@/components/ui/Reveal';
import { BrandEnquiryForm } from '@/components/forms/BrandEnquiryForm';
import { FormUnavailable } from '@/components/forms/FormUnavailable';
import { getFormOptions } from '@/lib/formOptions';
import { withSeo } from '@/lib/seo';
import { getSiteContact } from '@/lib/siteContent';
import { whatsappLink } from '@/lib/whatsapp';

export async function generateMetadata(): Promise<Metadata> {
  return withSeo({
    title: 'Contact',
    description: 'Contact KOVÉNZA to discuss a brand collaboration, a campaign or the creator network.',
    alternates: { canonical: '/contact' },
  });
}

// The form options come from the API, so this page must not be built ahead of time.
export const dynamic = 'force-dynamic';

const pending = 'To be supplied by the KOVÉNZA team';
const labelClass = 'font-sans text-sm font-semibold uppercase tracking-[0.14em] text-heading';
const linkClass = 'text-heading underline underline-offset-4 hover:text-highlight';

export default async function ContactPage() {
  const [{ contact, social }, options] = await Promise.all([getSiteContact(), getFormOptions()]);
  const whatsapp = whatsappLink('brand', contact.whatsappNumber);

  return (
    <Section className="pb-16 pt-20 md:pb-24 md:pt-28">
      <Container>
        <div className="grid gap-14 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
          <Reveal>
            <SectionHeading
              as="h1"
              eyebrow="Contact"
              title="Let’s talk about your brand."
              description="Tell us what you want to achieve and we’ll come back to you about the next steps."
            />

            <dl className="mt-12 space-y-8">
              <div className="flex gap-4">
                <Mail size={22} className="mt-1 shrink-0 text-highlight" aria-hidden="true" />
                <div>
                  <dt className={labelClass}>Business email</dt>
                  <dd className="mt-1">
                    {contact.email ? (
                      <a href={`mailto:${contact.email}`} className={linkClass}>
                        {contact.email}
                      </a>
                    ) : (
                      <span>{pending}</span>
                    )}
                  </dd>
                </div>
              </div>

              <div className="flex gap-4">
                <MessageCircle size={22} className="mt-1 shrink-0 text-highlight" aria-hidden="true" />
                <div>
                  <dt className={labelClass}>WhatsApp</dt>
                  <dd className="mt-1">
                    {whatsapp ? (
                      <ButtonLink href={whatsapp} variant="secondary" className="mt-2">
                        Chat on WhatsApp
                        <span className="sr-only"> (opens in a new tab)</span>
                      </ButtonLink>
                    ) : (
                      <span>{pending}</span>
                    )}
                  </dd>
                </div>
              </div>

              {contact.phone ? (
                <div className="flex gap-4">
                  <Phone size={22} className="mt-1 shrink-0 text-highlight" aria-hidden="true" />
                  <div>
                    <dt className={labelClass}>Phone</dt>
                    <dd className="mt-1">{contact.phone}</dd>
                  </div>
                </div>
              ) : null}

              {contact.address ? (
                <div className="flex gap-4">
                  <MapPin size={22} className="mt-1 shrink-0 text-highlight" aria-hidden="true" />
                  <div>
                    <dt className={labelClass}>Address</dt>
                    <dd className="mt-1 whitespace-pre-line">{contact.address}</dd>
                  </div>
                </div>
              ) : null}

              {social.length > 0 ? (
                <div>
                  <dt className={labelClass}>Follow us</dt>
                  <dd className="mt-2 flex flex-wrap gap-x-6 gap-y-2">
                    {social.map((item) => (
                      <a key={item.label} href={item.href} target="_blank" rel="noopener noreferrer" className={linkClass}>
                        {item.label}
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    ))}
                  </dd>
                </div>
              ) : null}
            </dl>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="rounded-3xl border border-[color:var(--line)] bg-alt p-6 sm:p-10">
              <p className="eyebrow mb-3">Brand enquiry</p>
              <h2 className="mb-8 text-3xl">Send us your brief.</h2>
              {options ? <BrandEnquiryForm options={options} /> : <FormUnavailable />}
            </div>
          </Reveal>
        </div>
      </Container>
    </Section>
  );
}