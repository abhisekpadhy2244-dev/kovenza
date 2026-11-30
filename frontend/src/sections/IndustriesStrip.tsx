import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { Section } from '@/components/ui/Section';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Reveal } from '@/components/ui/Reveal';
import { getIndustries } from '@/lib/catalog';

export async function IndustriesStrip() {
  const industries = await getIndustries();
  if (industries.length === 0) return null;

  return (
    <Section aria-labelledby="industries-heading">
      <Container>
        <Reveal>
          <SectionHeading
            id="industries-heading"
            eyebrow="Industries"
            title="Across the sectors brands work in."
          />
        </Reveal>

        <Reveal delay={0.1}>
          <ul className="mt-12 flex flex-wrap gap-3">
            {industries.map((industry) => (
              <li
                key={industry.slug}
                className="rounded-full border border-[color:var(--line)] px-5 py-3 text-[0.9375rem] font-medium text-heading"
              >
                {industry.name}
              </li>
            ))}
          </ul>
          <Link
            href="/industries"
            className="mt-10 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-heading hover:text-highlight"
          >
            Explore industries
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </Reveal>
      </Container>
    </Section>
  );
}