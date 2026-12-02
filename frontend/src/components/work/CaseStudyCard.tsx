import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { CaseStudyCardData } from '@/lib/caseStudies';
import { optimizedImage } from '@/lib/images';

export function CaseStudyCard({ study }: { study: CaseStudyCardData }) {
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-[color:var(--line)] bg-page transition-all duration-300 hover:-translate-y-0.5 hover:border-decor hover:shadow-[0_12px_32px_-16px_rgba(16,21,43,0.25)]">
      {study.coverUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={optimizedImage(study.coverUrl, 800)}
          alt={study.coverAlt}
          loading="lazy"
          className="aspect-[4/3] w-full object-cover"
        />
      ) : (
        <div className="flex aspect-[4/3] items-center justify-center bg-alt px-6 text-center font-serif text-2xl text-heading">
          {study.brandName}
        </div>
      )}
      <div className="flex flex-1 flex-col p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-heading">
          {study.brandName}
          {study.industry ? ` · ${study.industry}` : ''}
        </p>
        <h3 className="mt-3 text-2xl">
          <Link href={`/our-work/${study.slug}`} className="underline-offset-4 hover:text-highlight hover:underline">
            {study.title}
          </Link>
        </h3>
        <p className="mt-3 line-clamp-3 flex-1 text-[0.9375rem] leading-relaxed">{study.overview}</p>
        <Link
          href={`/our-work/${study.slug}`}
          className="mt-5 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-heading hover:text-highlight"
        >
          Read the case study
          <ArrowRight size={16} aria-hidden="true" />
          <span className="sr-only">: {study.title}</span>
        </Link>
      </div>
    </article>
  );
}