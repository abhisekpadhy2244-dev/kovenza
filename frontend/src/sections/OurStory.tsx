import { getSiteContent } from '@/lib/siteContent';

export async function OurStory() {
  const { content } = await getSiteContent();
  const paragraphs = content['about.story'].body
    .split(/\n\s*\n/)
    .map((item) => item.trim())
    .filter(Boolean);

  if (paragraphs.length === 0) {
    return (
      <div className="mt-8 max-w-3xl rounded-2xl border border-dashed border-heading/30 bg-page p-6 sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-heading">Content pending</p>
        <p className="mt-3 text-lg leading-relaxed">
          The KOVÉNZA team will supply the Our Story text. This section is editable from the admin dashboard.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-8 max-w-3xl space-y-5 text-lg leading-relaxed">
      {paragraphs.map((paragraph, index) => (
        <p key={index} className="whitespace-pre-line">
          {paragraph}
        </p>
      ))}
    </div>
  );
}