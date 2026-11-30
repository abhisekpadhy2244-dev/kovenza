import type { Metadata } from 'next';
import { Hero } from '@/sections/Hero';
import { Introduction } from '@/sections/Introduction';
import { ServicesGrid } from '@/sections/ServicesGrid';
import { WhyKovenza } from '@/sections/WhyKovenza';
import { IndustriesStrip } from '@/sections/IndustriesStrip';
import { CallToAction } from '@/sections/CallToAction';
import { withSeo } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return withSeo({ alternates: { canonical: '/' } });
}

export default function HomePage() {
  return (
    <>
      <Hero />
      <Introduction />
      <ServicesGrid />
      {/* Approved creator preview and Our Work highlights are added in Part 8.
          They render only when real approved records exist, so nothing fake appears. */}
      <WhyKovenza />
      <IndustriesStrip />
      <CallToAction />
    </>
  );
}