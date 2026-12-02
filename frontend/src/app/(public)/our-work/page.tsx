import type { Metadata } from 'next';
import Link from 'next/link';
import { Container } from '@/components/ui/Container';
import { Section } from '@/components/ui/Section';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { ButtonLink, buttonClasses } from '@/components/ui/Button';
import { Reveal } from '@/components/ui/Reveal';
import { CaseStudyCard } from '@/components/work/CaseStudyCard';
import { FormUnavailable } from '@/components/forms/FormUnavailable';
import { getCaseStudies } from '@/lib/caseStudies';
import { withSeo } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return withSeo({
    title: 'Our Work',
    description: 'Case studies of creator campaigns and brand collaborations delivered by KOVÉNZA.',
    alternates: { canonical: '/our-work' },
  });
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function OurWorkPage({ searchParams }: { searchParams: SearchParams }) {
  const raw = await searchParams;
  const value = raw.page;
  const page = Math.max(1, Math.min(10000, parseInt((Array.isArray(value) ? value[0] : value) ?? '1', 10) || 1));

  const result = await getCaseStudies(page);
  const pages = result ? Math.max(1, Math.ceil(result.total / result.pageSize)) : 1;
  const href = (target: number) => (target > 1 ? `/our-work?page=${target}` : '/our-work');

  return (
    <>
      <Section className="pb-12 pt-20 md:pb-16 md:pt-28">
        <Container>
          <Reveal>
            <SectionHeading
              as="h1"
              eyebrow="Our Work"
              title="Campaigns built around real goals."
              description="Each case study follows the same path: the challenge, the strategy, how creators were selected, the execution and the outcome."
            />
          </Reveal>
        </Container>
      </Section>

      {!result ? (
        <Section tone="alt" className="py-16">
          <Container>
            <FormUnavailable />
          </Container>
        </Section>
      ) : result.total === 0 ? (
        <Section tone="alt" className="py-20">
          <Container>
            <div className="mx-auto max-w-2xl text-center">
              <p className="eyebrow mb-4">Coming soon</p>
              <h2 className="text-3xl">Our case studies are on their way.</h2>
              <p className="mt-4 text-lg leading-relaxed">
                We only publish real, completed projects. Check back soon, or tell us about your campaign and
                we will talk through how we would approach it.
              </p>
              <div className="mt-8 flex justify-center">
                <ButtonLink href="/brand-enquiry">Partner With KOVÉNZA</ButtonLink>
              </div>
            </div>
          </Container>
        </Section>
      ) : (
        <Section tone="alt" className="py-12 md:py-16">
          <Container>
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {result.items.map((study) => (
                <li key={study.slug}>
                  <CaseStudyCard study={study} />
                </li>
              ))}
            </ul>

            {pages > 1 ? (
              <nav aria-label="Pagination" className="mt-10 flex items-center justify-between gap-4 text-sm">
                {page > 1 ? (
                  <Link href={href(page - 1)} className={buttonClasses({ variant: 'secondary' })}>
                    Previous
                  </Link>
                ) : (
                  <span />
                )}
                <span>
                  Page {page} of {pages}
                </span>
                {page < pages ? (
                  <Link href={href(page + 1)} className={buttonClasses({ variant: 'secondary' })}>
                    Next
                  </Link>
                ) : (
                  <span />
                )}
              </nav>
            ) : null}
          </Container>
        </Section>
      )}
    </>
  );
}