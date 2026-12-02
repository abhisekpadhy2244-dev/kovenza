import type { Metadata } from 'next';
import { Hero } from '@/sections/Hero';
import { Introduction } from '@/sections/Introduction';
import { ServicesGrid } from '@/sections/ServicesGrid';
import { CreatorPreview } from '@/sections/CreatorPreview';
import { WorkHighlights } from '@/sections/WorkHighlights';
import { WhyKovenza } from '@/sections/WhyKovenza';
import { IndustriesStrip } from '@/sections/IndustriesStrip';
import { CallToAction } from '@/sections/CallToAction';
import { JsonLd } from '@/components/seo/JsonLd';
import { withSeo } from '@/lib/seo';
import { getSiteContact } from '@/lib/siteContent';
import { siteConfig } from '@/lib/site';

export async function generateMetadata(): Promise<Metadata> {
  return withSeo({ alternates: { canonical: '/' } });
}

export default async function HomePage() {
  const { contact, social } = await getSiteContact();

  const organization = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: siteConfig.name,
    url: siteConfig.url,
    description: siteConfig.description,
    ...(contact.email ? { email: contact.email } : {}),
    ...(social.length > 0 ? { sameAs: social.map((item) => item.href) } : {}),
  };

  return (
    <>
      <JsonLd data={organization} />
      <Hero />
      <Introduction />
      <ServicesGrid />
      {/* These two render nothing until real published creators and case studies exist. */}
      <CreatorPreview />
      <WorkHighlights />
      <WhyKovenza />
      <IndustriesStrip />
      <CallToAction />
    </>
  );
}