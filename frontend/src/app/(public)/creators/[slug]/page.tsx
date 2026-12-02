import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ExternalLink, Info, MapPin } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { Section } from '@/components/ui/Section';
import { ButtonLink } from '@/components/ui/Button';
import { formatCount, getCreator, PLATFORM_LABELS } from '@/lib/creators';
import { optimizedImage } from '@/lib/images';

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  let creator;
  try {
    creator = await getCreator(slug);
  } catch {
    return { title: 'Creator' };
  }
  if (!creator) return { title: 'Creator not found', robots: { index: false } };

  return {
    title: creator.displayName,
    description: creator.shortIntro,
    alternates: { canonical: `/creators/${creator.slug}` },
    openGraph: {
      title: creator.displayName,
      description: creator.shortIntro,
      ...(creator.photoUrl ? { images: [{ url: optimizedImage(creator.photoUrl, 1200) }] } : {}),
    },
  };
}

const labelClass = 'font-sans text-sm font-semibold uppercase tracking-[0.14em] text-heading';

export default async function CreatorProfilePage({ params }: { params: Params }) {
  const { slug } = await params;
  const creator = await getCreator(slug);
  if (!creator) notFound();

  const location = [creator.city, creator.country].filter(Boolean).join(', ');

  return (
    <Section className="pb-24 pt-14 md:pb-32 md:pt-20">
      <Container>
        <Link
          href="/creators"
          className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-heading hover:text-highlight"
        >
          <ArrowLeft size={16} aria-hidden="true" /> All creators
        </Link>

        <div className="mt-6 grid gap-12 lg:grid-cols-[1.4fr_1fr] lg:gap-20">
          <div>
            <div className="flex flex-wrap items-center gap-6">
              {creator.photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={optimizedImage(creator.photoUrl, 480)}
                  alt={creator.photoAlt}
                  className="h-28 w-28 rounded-full object-cover sm:h-36 sm:w-36"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="inline-flex h-28 w-28 items-center justify-center rounded-full bg-alt font-serif text-5xl text-heading sm:h-36 sm:w-36"
                >
                  {creator.displayName.charAt(0).toUpperCase()}
                </span>
              )}
              <div>
                <p className="eyebrow mb-2">{creator.category}</p>
                <h1 className="text-4xl sm:text-5xl">{creator.displayName}</h1>
                <p className="mt-3 flex items-center gap-2">
                  <MapPin size={16} className="text-highlight" aria-hidden="true" />
                  {location}
                </p>
              </div>
            </div>

            <p className="mt-8 text-xl leading-relaxed text-heading">{creator.shortIntro}</p>

            <h2 className={`${labelClass} mt-10`}>About</h2>
            <p className="mt-3 whitespace-pre-line text-lg leading-relaxed">{creator.biography}</p>

            {creator.collaborationInterests ? (
              <>
                <h2 className={`${labelClass} mt-10`}>Collaboration interests</h2>
                <p className="mt-3 whitespace-pre-line leading-relaxed">{creator.collaborationInterests}</p>
              </>
            ) : null}

            {creator.niches.length > 0 ? (
              <>
                <h2 className={`${labelClass} mt-10`}>Content niches</h2>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {creator.niches.map((niche) => (
                    <li key={niche} className="rounded-full bg-alt px-4 py-1.5 text-sm font-medium text-heading">
                      {niche}
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </div>

          <aside className="space-y-8 rounded-3xl border border-[color:var(--line)] bg-alt p-6 sm:p-8 lg:self-start">
            <div>
              <h2 className={labelClass}>Languages</h2>
              <p className="mt-2">{creator.languages.join(', ')}</p>
            </div>

            {creator.audienceSize !== null ? (
              <div>
                <h2 className={labelClass}>Audience</h2>
                <p className="mt-2">
                  <span className="font-serif text-3xl text-heading">{formatCount(creator.audienceSize)}</span>{' '}
                  <span className="text-sm">verified by our team</span>
                </p>
              </div>
            ) : null}

            {creator.socialAccounts.length > 0 ? (
              <div>
                <h2 className={labelClass}>Social profiles</h2>
                <ul className="mt-3 space-y-3">
                  {creator.socialAccounts.map((social) => (
                    <li key={`${social.platform}-${social.url}`}>
                      <a
                        href={social.url}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className="inline-flex min-h-[44px] items-center gap-2 font-semibold text-heading underline underline-offset-4 hover:text-highlight"
                      >
                        {PLATFORM_LABELS[social.platform] ?? social.platform}
                        {social.handle ? ` (@${social.handle})` : ''}
                        <ExternalLink size={14} aria-hidden="true" />
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                      {social.followerCount !== null ? (
                        <p className="text-sm">{formatCount(social.followerCount)} followers (verified)</p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div className="border-t border-[color:var(--line)] pt-6">
              <ButtonLink href="/brand-enquiry" className="w-full">
                Enquire about a collaboration
              </ButtonLink>
              <div className="mt-5 flex gap-3">
                <Info size={18} className="mt-0.5 shrink-0 text-heading" aria-hidden="true" />
                <p className="text-sm">
                  This creator is independent. Being listed does not mean they are exclusively represented or
                  managed by KOVÉNZA. Tell us about your campaign and our team will help.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </Container>
    </Section>
  );
}