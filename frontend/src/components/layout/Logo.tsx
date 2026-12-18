import Image from 'next/image';
import Link from 'next/link';
import { cn } from '@/lib/utils';

export function Logo({ className, onDark = false }: { className?: string; onDark?: boolean }) {
  return (
    <Link href="/" aria-label="KOVÉNZA home" className={cn('inline-flex items-center gap-3', className)}>
      <Image
        src={onDark ? '/kovenza-mark-white.png' : '/kovenza-mark.png'}
        alt=""
        width={1360}
        height={1130}
        priority
        className="h-8 w-auto sm:h-9"
      />
      <span
        className={cn(
          'font-serif text-xl font-semibold tracking-[0.14em] sm:text-2xl',
          onDark ? 'text-dark-text' : 'text-logo',
        )}
      >
        KOVÉNZA
      </span>
    </Link>
  );
}