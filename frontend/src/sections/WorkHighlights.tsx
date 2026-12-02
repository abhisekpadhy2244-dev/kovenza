import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { Section } from '@/components/ui/Section';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Reveal } from '@/components/ui/Reveal';
import { CaseStudyCard } from '@/components/work/CaseStudyCard';
import { getCaseStudies } from '@/lib/caseStudies';

export async function WorkHighlights() {
  const result = await getCaseStudies(1);
  const studies = result?.items.slice(0, 3) ?? [];
  if (studies.length === 0) return null;

  return (
    <Section aria-labelledby="work-heading">
      <Container>
        <Reveal>
          <SectionHeading
            id="work-heading"
            eyebrow="Our Work"
            title="Campaigns and collaborations."
            description="A selection of real projects, from the challenge to the outcome."
          />
        </Reveal>

        <ul className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {studies.map((study, index) => (
            <li key={study.slug}>
              <Reveal delay={index * 0.06} className="h-full">
                <CaseStudyCard study={study} />
              </Reveal>
            </li>
          ))}
        </ul>

        <Link
          href="/our-work"
          className="mt-10 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-heading hover:text-highlight"
        >
          See all our work
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </Container>
    </Section>
  );
}