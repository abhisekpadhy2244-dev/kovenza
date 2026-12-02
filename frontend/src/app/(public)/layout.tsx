import { Analytics } from '@/components/layout/Analytics';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { SiteBanner } from '@/components/layout/SiteBanner';
import { WhatsAppButton } from '@/components/layout/WhatsAppButton';
import { getSiteContact } from '@/lib/siteContent';

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const { contact } = await getSiteContact();

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-button focus:px-5 focus:py-3 focus:text-button-text"
      >
        Skip to content
      </a>
      <SiteBanner />
      <Header />
      <main id="main">{children}</main>
      <Footer />
      <WhatsAppButton number={contact.whatsappNumber} />
      <Analytics />
    </>
  );
}