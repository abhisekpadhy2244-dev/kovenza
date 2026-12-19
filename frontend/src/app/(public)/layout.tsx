import { Analytics } from '@/components/layout/Analytics';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { SiteBanner } from '@/components/layout/SiteBanner';
import { SplashScreen } from '@/components/layout/SplashScreen';
import { WhatsAppButton } from '@/components/layout/WhatsAppButton';
import { getSiteContact } from '@/lib/siteContent';

// Runs before the first paint: if the intro was already seen this session, hide it straight away.
const SEEN_SCRIPT =
  "try{if(sessionStorage.getItem('kv_splash_seen')==='1')document.documentElement.classList.add('kv-splash-seen')}catch(e){}";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const { contact } = await getSiteContact();

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: SEEN_SCRIPT }} />
      <noscript>
        <style>{'#kv-splash{display:none!important}'}</style>
      </noscript>
      <link rel="preload" as="image" href="/kovenza-mark-white.png" />
      <SplashScreen />

      {/* kv-public switches on the low-poly dark theme (see globals.css). Admin never uses it. */}
      <div className="kv-public">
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
      </div>
    </>
  );
}