import { Container } from '@/components/ui/Container';
import { Section } from '@/components/ui/Section';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Reveal } from '@/components/ui/Reveal';
import { getSiteContent } from '@/lib/siteContent';

export async function Introduction() {
  const { content } = await getSiteContent();
  const intro = content['home.intro'];

  return (
    <Section tone="alt" aria-labelledby="intro-heading">
      <Container>
        <div className="grid gap-12 lg:grid-cols-2 lg:gap-20">
          <Reveal>
            <SectionHeading id="intro-heading" eyebrow="Who we are" title="WHERE BRANDS MEET CULTURE." />
          </Reveal>
          <Reveal delay={0.1}>
            <div className="space-y-5 text-lg leading-relaxed">
              <p>{intro.paragraph1}</p>
              <p>{intro.paragraph2}</p>
            </div>
          </Reveal>
        </div>
      </Container>
    </Section>
  );
}