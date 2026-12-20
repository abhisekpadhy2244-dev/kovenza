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
        className="h-8 w-auto shrink-0 sm:h-9"
      />
      <Image
        src={onDark ? '/kovenza-wordmark-white.png' : '/kovenza-wordmark.png'}
        alt=""
        width={1400}
        height={330}
        priority
        className="h-5 w-auto shrink-0 sm:h-6"
      />
    </Link>
  );
}