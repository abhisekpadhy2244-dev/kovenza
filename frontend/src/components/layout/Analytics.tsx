'use client';

import Script from 'next/script';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';

const GA_ID = process.env.NEXT_PUBLIC_GA_ID || '';
const KEY = 'kv_analytics_consent';

type Choice = 'granted' | 'denied' | null | 'loading';

/** Google Analytics loads only after a visitor accepts. Without NEXT_PUBLIC_GA_ID nothing is shown or loaded. */
export function Analytics() {
  const [choice, setChoice] = useState<Choice>('loading');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      setChoice(saved === 'granted' || saved === 'denied' ? saved : null);
    } catch {
      setChoice(null);
    }
  }, []);

  if (!/^G-[A-Z0-9]+$/.test(GA_ID) || choice === 'loading') return null;

  const decide = (value: 'granted' | 'denied') => {
    try {
      localStorage.setItem(KEY, value);
    } catch {
      // The choice still applies for this visit.
    }
    setChoice(value);
  };

  return (
    <>
      {choice === 'granted' ? (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
          <Script id="ga-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_ID}');`}
          </Script>
        </>
      ) : null}

      {choice === null ? (
        <div
          role="dialog"
          aria-label="Analytics cookies"
          className="fixed inset-x-4 bottom-4 z-50 rounded-2xl border border-[color:var(--line)] bg-page p-5 shadow-[0_10px_30px_-8px_rgba(16,21,43,0.4)] sm:right-auto sm:max-w-md"
        >
          <p className="text-sm leading-relaxed text-heading">
            We would like to use analytics cookies to understand how the site is used. See our{' '}
            <Link href="/legal/cookie-policy" className="font-semibold underline underline-offset-4 hover:text-highlight">
              Cookie Policy
            </Link>
            .
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button onClick={() => decide('granted')}>Accept</Button>
            <Button variant="secondary" onClick={() => decide('denied')}>
              Decline
            </Button>
          </div>
        </div>
      ) : null}
    </>
  );
}