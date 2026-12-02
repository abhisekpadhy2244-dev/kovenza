import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { Section } from '@/components/ui/Section';
import { JsonLd } from '@/components/seo/JsonLd';
import { CallToAction } from '@/sections/CallToAction';
import { getCaseStudy } from '@/lib/caseStudies';
import { optimizedImage } from '@/lib/images';
import { siteConfig } from '@/lib/site';

type Params = Promise<{ slug: string }>;

const clip = (value: string, max: number) => (value.length > max ? `${value.slice(0, max - 1).trim()}…` : value);

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  let study;
  try {
    study = await getCaseStudy(slug);
  } catch {
    return { title: 'Case study' };
  }
  if (!study) return { title: 'Case study not found', robots: { index: false } };

  const title = study.seoTitle || study.title;
  const description = study.seoDescription || clip(study.overview, 160);
  const cover = study.images[0];

  return {
    title,
    description,
    alternates: { canonical: `/our-work/${study.slug}` },
    openGraph: {
      title,
      description,
      type: 'article',
      ...(cover ? { images: [{ url: optimizedImage(cover.url, 1200) }] } : {}),
    },
  };
}

const labelClass = 'font-sans text-sm font-semibold uppercase tracking-[0.14em] text-heading';

export default async function CaseStudyPage({ params }: { params: Params }) {
  const { slug } = await params;
  const study = await getCaseStudy(slug);
  if (!study) notFound();

  const steps = [
    { title: 'The Challenge', text: study.challenge },
    { title: 'The Strategy', text: study.strategy },
    { title: 'Creator Selection', text: study.creatorSelection },
    { title: 'Execution', text: study.execution },
    { title: 'Outcome', text: study.outcome },
  ];
  const cover = study.images[0];
  const gallery = study.images.slice(1);

  const article = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: study.title,
    description: clip(study.overview, 200),
    ...(study.publishedAt ? { datePublished: study.publishedAt } : {}),
    dateModified: study.updatedAt,
    ...(cover ? { image: optimizedImage(cover.url, 1200) } : {}),
    mainEntityOfPage: `${siteConfig.url}/our-work/${study.slug}`,
    publisher: { '@type': 'Organization', name: siteConfig.name, url: siteConfig.url },
  };

  return (
    <>
      <JsonLd data={article} />

      <Section className="pb-12 pt-14 md:pb-16 md:pt-20">
        <Container>
          <Link
            href="/our-work"
            className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-heading hover:text-highlight"
          >
            <ArrowLeft size={16} aria-hidden="true" /> All case studies
          </Link>

          <p className="eyebrow mb-4 mt-6">
            {study.brandName}
            {study.industry ? ` · ${study.industry}` : ''}
          </p>
          <h1 className="max-w-4xl text-4xl sm:text-5xl lg:text-6xl">{study.title}</h1>
          <p className="mt-6 max-w-3xl text-xl leading-relaxed">{study.overview}</p>

          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={optimizedImage(cover.url, 1600)}
              alt={cover.altText}
              className="mt-10 aspect-[16/9] w-full rounded-3xl object-cover"
            />
          ) : null}

          <dl className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {study.goal ? (
              <div>
                <dt className={labelClass}>Campaign goal</dt>
                <dd className="mt-2 leading-relaxed">{study.goal}</dd>
              </div>
            ) : null}
            {study.creatorCategories.length > 0 ? (
              <div>
                <dt className={labelClass}>Creator categories</dt>
                <dd className="mt-2">{study.creatorCategories.join(', ')}</dd>
              </div>
            ) : null}
            {study.deliverables.length > 0 ? (
              <div>
                <dt className={labelClass}>Deliverables</dt>
                <dd className="mt-2">
                  <ul className="space-y-1">
                    {study.deliverables.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </dd>
              </div>
            ) : null}
          </dl>
        </Container>
      </Section>

      <Section tone="alt" className="py-16 md:py-24">
        <Container>
          <ol className="mx-auto max-w-3xl space-y-14">
            {steps.map((step, index) => (
              <li key={step.title}>
                <p className="mb-3 font-serif text-sm font-semibold text-highlight">
                  {String(index + 1).padStart(2, '0')}
                </p>
                <h2 className="text-3xl sm:text-4xl">{step.title}</h2>
                <p className="mt-4 whitespace-pre-line text-lg leading-relaxed">{step.text}</p>
              </li>
            ))}
          </ol>
        </Container>
      </Section>

      {study.verifiedResults.length > 0 ? (
        <Section className="py-16 md:py-24" aria-labelledby="results-heading">
          <Container>
            <h2 id="results-heading" className="text-3xl sm:text-4xl">
              Verified results
            </h2>
            <dl className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {study.verifiedResults.map((result) => (
                <div key={`${result.label}-${result.value}`} className="rounded-2xl border border-[color:var(--line)] p-6">
                  <dt className="text-sm font-medium">{result.label}</dt>
                  <dd className="mt-2 font-serif text-3xl text-heading">{result.value}</dd>
                </div>
              ))}
            </dl>
          </Container>
        </Section>
      ) : null}

      {gallery.length > 0 ? (
        <Section tone={study.verifiedResults.length > 0 ? 'alt' : 'white'} className="py-16 md:py-24">
          <Container>
            <h2 className="text-3xl sm:text-4xl">Gallery</h2>
            <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {gallery.map((image) => (
                <li key={image.url}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={optimizedImage(image.url, 900)}
                    alt={image.altText}
                    loading="lazy"
                    className="aspect-[4/3] w-full rounded-2xl object-cover"
                  />
                </li>
              ))}
            </ul>
          </Container>
        </Section>
      ) : null}

      <CallToAction />
    </>
  );
}