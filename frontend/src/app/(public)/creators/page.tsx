import type { Metadata } from 'next';
import Link from 'next/link';
import { Container } from '@/components/ui/Container';
import { Section } from '@/components/ui/Section';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { ButtonLink, buttonClasses } from '@/components/ui/Button';
import { Reveal } from '@/components/ui/Reveal';
import { CreatorCard } from '@/components/creators/CreatorCard';
import { FormUnavailable } from '@/components/forms/FormUnavailable';
import { AUDIENCE_OPTIONS, getCreatorFilters, getCreators, PLATFORM_LABELS } from '@/lib/creators';
import { withSeo } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return withSeo({
    title: 'Creators',
    description:
      'Browse independent creators from the KOVÉNZA network across fashion, beauty, travel, food, technology and more.',
    alternates: { canonical: '/creators' },
  });
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const selectClass =
  'block w-full min-h-[48px] rounded-xl border border-body bg-page px-4 py-3 text-base text-heading focus:border-highlight focus:outline-none focus:ring-2 focus:ring-decor';

function FilterSelect({
  name,
  label,
  value,
  allLabel,
  options,
}: {
  name: string;
  label: string;
  value: string;
  allLabel: string;
  options: { value: string; label: string }[];
}) {
  return (
    <div>
      <label htmlFor={`f-${name}`} className="mb-2 block text-sm font-semibold text-heading">
        {label}
      </label>
      <select id={`f-${name}`} name={name} defaultValue={value} className={selectClass}>
        <option value="">{allLabel}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export default async function CreatorsPage({ searchParams }: { searchParams: SearchParams }) {
  const raw = await searchParams;
  const read = (key: string): string => {
    const value = raw[key];
    return (Array.isArray(value) ? value[0] : value)?.trim().slice(0, 100) ?? '';
  };

  const filters = await getCreatorFilters();

  // Only accept values the filter lists actually offer.
  const valid = {
    q: read('q'),
    category: filters?.categories.some((item) => item.slug === read('category')) ? read('category') : '',
    country: filters?.countries.includes(read('country')) ? read('country') : '',
    language: filters?.languages.includes(read('language')) ? read('language') : '',
    niche: filters?.niches.includes(read('niche')) ? read('niche') : '',
    platform: filters?.platforms.includes(read('platform')) ? read('platform') : '',
    audience: AUDIENCE_OPTIONS.some((item) => item.value === read('audience')) ? read('audience') : '',
  };
  const page = Math.max(1, Math.min(10000, parseInt(read('page'), 10) || 1));

  const base = new URLSearchParams();
  for (const [key, value] of Object.entries(valid)) if (value) base.set(key, value);
  const hasFilters = base.size > 0;

  const query = new URLSearchParams(base);
  query.set('page', String(page));
  const result = filters ? await getCreators(query) : null;

  const pageHref = (target: number) => {
    const params = new URLSearchParams(base);
    if (target > 1) params.set('page', String(target));
    const text = params.toString();
    return text ? `/creators?${text}` : '/creators';
  };

  const pages = result ? Math.max(1, Math.ceil(result.total / result.pageSize)) : 1;

  return (
    <>
      <Section className="pb-10 pt-20 md:pb-14 md:pt-28">
        <Container>
          <Reveal>
            <SectionHeading
              as="h1"
              eyebrow="Creators"
              title="Meet creators from our network."
              description="Every profile here has been reviewed and approved by our team. The creators are independent, and being listed does not mean they are exclusively represented or managed by KOVÉNZA."
            />
          </Reveal>
        </Container>
      </Section>

      {!filters || !result ? (
        <Section tone="alt" className="py-16">
          <Container>
            <FormUnavailable />
          </Container>
        </Section>
      ) : filters.total === 0 ? (
        <Section tone="alt" className="py-20">
          <Container>
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl">Our creator network is being curated.</h2>
              <p className="mt-4 text-lg leading-relaxed">
                We review every creator before their profile appears here. Check back soon, or tell us what your
                brand needs and we will help find the right voices.
              </p>
              <div className="mt-8 flex flex-col justify-center gap-4 sm:flex-row">
                <ButtonLink href="/brand-enquiry">Partner With KOVÉNZA</ButtonLink>
                <ButtonLink href="/become-a-creator" variant="secondary">
                  Become a creator
                </ButtonLink>
              </div>
            </div>
          </Container>
        </Section>
      ) : (
        <Section tone="alt" className="py-12 md:py-16">
          <Container>
            <form
              method="get"
              action="/creators"
              aria-label="Filter creators"
              className="rounded-2xl border border-[color:var(--line)] bg-page p-5 sm:p-6"
            >
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="sm:col-span-2 lg:col-span-4">
                  <label htmlFor="f-q" className="mb-2 block text-sm font-semibold text-heading">
                    Search
                  </label>
                  <input
                    id="f-q"
                    name="q"
                    type="search"
                    defaultValue={valid.q}
                    placeholder="Search by name or description"
                    className={selectClass}
                  />
                </div>
                <FilterSelect
                  name="category"
                  label="Category"
                  allLabel="All categories"
                  value={valid.category}
                  options={filters.categories.map((item) => ({ value: item.slug, label: item.name }))}
                />
                <FilterSelect
                  name="country"
                  label="Country"
                  allLabel="All countries"
                  value={valid.country}
                  options={filters.countries.map((item) => ({ value: item, label: item }))}
                />
                <FilterSelect
                  name="platform"
                  label="Platform"
                  allLabel="All platforms"
                  value={valid.platform}
                  options={filters.platforms.map((item) => ({ value: item, label: PLATFORM_LABELS[item] ?? item }))}
                />
                <FilterSelect
                  name="audience"
                  label="Verified audience size"
                  allLabel="Any size"
                  value={valid.audience}
                  options={AUDIENCE_OPTIONS}
                />
                <FilterSelect
                  name="language"
                  label="Language"
                  allLabel="All languages"
                  value={valid.language}
                  options={filters.languages.map((item) => ({ value: item, label: item }))}
                />
                {filters.niches.length > 0 ? (
                  <FilterSelect
                    name="niche"
                    label="Content niche"
                    allLabel="All niches"
                    value={valid.niche}
                    options={filters.niches.map((item) => ({ value: item, label: item }))}
                  />
                ) : null}
              </div>
              <div className="mt-5 flex flex-wrap gap-3">
                <button type="submit" className={buttonClasses({})}>
                  Apply filters
                </button>
                {hasFilters ? (
                  <Link href="/creators" className={buttonClasses({ variant: 'secondary' })}>
                    Clear filters
                  </Link>
                ) : null}
              </div>
              <p className="mt-4 text-xs">
                The audience filter only matches audience numbers our team has verified.
              </p>
            </form>

            <p role="status" className="mt-8 text-sm">
              {result.total} {result.total === 1 ? 'creator' : 'creators'}
              {hasFilters ? ' match your filters' : ''}
            </p>

            {result.items.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-[color:var(--line)] bg-page p-8 text-center">
                <p className="text-lg">No creators match those filters.</p>
                <Link
                  href="/creators"
                  className="mt-3 inline-block font-semibold text-heading underline underline-offset-4 hover:text-highlight"
                >
                  Clear filters
                </Link>
              </div>
            ) : (
              <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {result.items.map((creator) => (
                  <li key={creator.slug}>
                    <CreatorCard creator={creator} />
                  </li>
                ))}
              </ul>
            )}

            {pages > 1 ? (
              <nav aria-label="Pagination" className="mt-10 flex items-center justify-between gap-4 text-sm">
                {page > 1 ? (
                  <Link href={pageHref(page - 1)} className={buttonClasses({ variant: 'secondary' })}>
                    Previous
                  </Link>
                ) : (
                  <span />
                )}
                <span>
                  Page {page} of {pages}
                </span>
                {page < pages ? (
                  <Link href={pageHref(page + 1)} className={buttonClasses({ variant: 'secondary' })}>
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