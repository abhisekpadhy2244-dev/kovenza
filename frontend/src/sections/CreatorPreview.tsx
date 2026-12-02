import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { Section } from '@/components/ui/Section';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Reveal } from '@/components/ui/Reveal';
import { CreatorCard } from '@/components/creators/CreatorCard';
import { getCreators } from '@/lib/creators';

export async function CreatorPreview() {
  const result = await getCreators(new URLSearchParams({ page: '1' }));
  const creators = result?.items.slice(0, 3) ?? [];
  if (creators.length === 0) return null;

  return (
    <Section tone="alt" aria-labelledby="creators-heading">
      <Container>
        <Reveal>
          <SectionHeading
            id="creators-heading"
            eyebrow="Creators"
            title="Creators from our network."
            description="Every profile has been reviewed by our team. These creators are independent and are not exclusively represented or managed by KOVÉNZA."
          />
        </Reveal>

        <ul className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {creators.map((creator, index) => (
            <li key={creator.slug}>
              <Reveal delay={index * 0.06} className="h-full">
                <CreatorCard creator={creator} />
              </Reveal>
            </li>
          ))}
        </ul>

        <Link
          href="/creators"
          className="mt-10 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-heading hover:text-highlight"
        >
          View all creators
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </Container>
    </Section>
  );
}