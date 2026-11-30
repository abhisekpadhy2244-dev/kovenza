import Link from 'next/link';
import { getSiteContent } from '@/lib/siteContent';

/** Optional announcement bar. Shown only when it is switched on and has text. */
export async function SiteBanner() {
  const { content } = await getSiteContent();
  const banner = content['site.banner'];
  if (!banner.enabled || !banner.text) return null;

  const linkClass = 'font-semibold underline underline-offset-4 hover:no-underline';
  const hasLink = Boolean(banner.linkHref && banner.linkLabel);
  const external = /^https:\/\//i.test(banner.linkHref);

  return (
    <div role="region" aria-label="Announcement" className="on-dark bg-dark text-dark-text">
      <div className="mx-auto flex max-w-site flex-wrap items-center justify-center gap-x-4 gap-y-1 px-5 py-2.5 text-center text-sm sm:px-8">
        <p>{banner.text}</p>
        {hasLink && external ? (
          <a href={banner.linkHref} target="_blank" rel="noopener noreferrer" className={linkClass}>
            {banner.linkLabel}
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        ) : null}
        {hasLink && !external ? (
          <Link href={banner.linkHref} className={linkClass}>
            {banner.linkLabel}
          </Link>
        ) : null}
      </div>
    </div>
  );
}