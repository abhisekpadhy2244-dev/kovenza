'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

const KEY = 'kv_splash_seen';
const HOLD_MS = 1800; // entrance (about 1s) plus a short hold before the exit starts
const REDUCED_HOLD_MS = 900;
const EXIT_MS = 650;
const MAX_WAIT_MS = 2600; // never keep visitors waiting longer than this

type Phase = 'running' | 'exiting' | 'done';

export function SplashScreen() {
  const [phase, setPhase] = useState<Phase>('running');
  const phaseRef = useRef<Phase>('running');
  const timers = useRef<number[]>([]);

  const exit = useCallback(() => {
    if (phaseRef.current !== 'running') return;
    phaseRef.current = 'exiting';
    setPhase('exiting');
    try {
      sessionStorage.setItem(KEY, '1');
    } catch {
      // Private mode: the intro may replay, which is harmless.
    }
    timers.current.push(
      window.setTimeout(() => {
        phaseRef.current = 'done';
        setPhase('done');
      }, EXIT_MS),
    );
  }, []);

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(KEY) === '1';
    } catch {
      seen = false;
    }
    if (seen) {
      phaseRef.current = 'done';
      setPhase('done');
      return;
    }

    const root = document.documentElement;
    root.style.overflow = 'hidden';

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // The page is "ready" once everything has loaded and the fonts are in place.
    let onLoad: (() => void) | null = null;
    const pageReady = new Promise<void>((resolve) => {
      const fontsReady = () => {
        const fonts = document.fonts?.ready ?? Promise.resolve();
        void fonts.then(() => resolve());
      };
      if (document.readyState === 'complete') fontsReady();
      else {
        onLoad = fontsReady;
        window.addEventListener('load', onLoad, { once: true });
      }
    });

    const minHold = new Promise<void>((resolve) => {
      timers.current.push(window.setTimeout(resolve, reduce ? REDUCED_HOLD_MS : HOLD_MS));
    });
    const cap = new Promise<void>((resolve) => {
      timers.current.push(window.setTimeout(resolve, MAX_WAIT_MS));
    });

    void Promise.race([Promise.all([minHold, pageReady]), cap]).then(exit);

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') exit();
    };
    window.addEventListener('keydown', onKey);

    return () => {
      window.removeEventListener('keydown', onKey);
      if (onLoad) window.removeEventListener('load', onLoad);
      timers.current.forEach((id) => window.clearTimeout(id));
      timers.current = [];
      root.style.overflow = '';
    };
  }, [exit]);

  useEffect(() => {
    if (phase === 'done') document.documentElement.style.overflow = '';
  }, [phase]);

  if (phase === 'done') return null;

  return (
    <div id="kv-splash" className={phase === 'exiting' ? 'kv-exit' : undefined} onClick={exit} aria-hidden="true">
      <div className="kv-splash-wrap">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="kv-splash-logo"
          src="/kovenza-mark-white.png"
          alt=""
          width={1360}
          height={1130}
          decoding="async"
          fetchPriority="high"
        />
      </div>
      <span className="kv-splash-hint">Click to skip</span>
    </div>
  );
}