import Link from 'next/link';
import { ExternalLink, MapPin } from 'lucide-react';
import { formatCount, PLATFORM_LABELS, type PublicCreatorCard } from '@/lib/creators';
import { optimizedImage } from '@/lib/images';

export function CreatorCard({ creator }: { creator: PublicCreatorCard }) {
  const location = [creator.city, creator.country].filter(Boolean).join(', ');

  return (
    <article className="flex h-full flex-col rounded-2xl border border-[color:var(--line)] bg-page p-6 transition-all duration-300 hover:-translate-y-0.5 hover:border-decor hover:shadow-[0_12px_32px_-16px_rgba(16,21,43,0.25)]">
      <div className="flex items-center gap-4">
        {creator.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={optimizedImage(creator.photoUrl, 240)}
            alt={creator.photoAlt}
            loading="lazy"
            className="h-16 w-16 shrink-0 rounded-full object-cover"
          />
        ) : (
          <span
            aria-hidden="true"
            className="inline-flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-alt font-serif text-2xl text-heading"
          >
            {creator.displayName.charAt(0).toUpperCase()}
          </span>
        )}
        <div className="min-w-0">
          <h3 className="text-xl">
            <Link
              href={`/creators/${creator.slug}`}
              className="underline-offset-4 hover:text-highlight hover:underline"
            >
              {creator.displayName}
            </Link>
          </h3>
          <p className="mt-1 inline-block rounded-full bg-alt px-3 py-0.5 text-xs font-semibold text-heading">
            {creator.category}
          </p>
        </div>
      </div>

      <p className="mt-4 flex-1 text-[0.9375rem] leading-relaxed">{creator.shortIntro}</p>

      <p className="mt-4 flex items-center gap-2 text-sm">
        <MapPin size={16} className="shrink-0 text-highlight" aria-hidden="true" />
        {location}
      </p>
      {creator.audienceSize !== null ? (
        <p className="mt-1 text-sm">
          <span className="font-semibold text-heading">{formatCount(creator.audienceSize)}</span> audience (verified)
        </p>
      ) : null}

      {creator.socialAccounts.length > 0 ? (
        <ul className="mt-4 flex flex-wrap gap-2">
          {creator.socialAccounts.map((social) => (
            <li key={`${social.platform}-${social.url}`}>
              <a
                href={social.url}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-heading/20 px-3 text-xs font-semibold text-heading transition-colors hover:bg-hover hover:text-button-text"
              >
                {PLATFORM_LABELS[social.platform] ?? social.platform}
                <ExternalLink size={12} aria-hidden="true" />
                <span className="sr-only">
                  {' '}
                  for {creator.displayName} (opens in a new tab)
                </span>
              </a>
            </li>
          ))}
        </ul>
      ) : null}
    </article>
  );
}