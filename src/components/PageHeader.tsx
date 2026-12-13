import type { ReactNode } from 'react';
import { DeckleEdge, Sparkle, Sprig } from './Brand';

/**
 * Blush "letterhead" band that opens the inner pages (bag, checkout, order),
 * so they carry the same paper-and-petals feel as the home page.
 */
export default function PageHeader({
  eyebrow,
  title,
  children,
}: {
  eyebrow: ReactNode;
  title: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="relative overflow-hidden bg-tone-blush">
      <Sprig className="absolute -left-5 top-4 h-36 w-auto text-maroon/12 sm:left-6 sm:h-44" />
      <Sprig className="absolute -right-5 top-6 h-36 w-auto -scale-x-100 text-maroon/12 sm:right-6 sm:h-44" />
      <div className="relative mx-auto max-w-3xl px-6 pb-12 pt-10 text-center sm:pb-14 sm:pt-14">
        <p className="flex items-center justify-center gap-3 text-gold">
          <Sparkle className="h-2.5 w-2.5" />
          <span className="eyebrow">{eyebrow}</span>
          <Sparkle className="h-2.5 w-2.5" />
        </p>
        <h1 className="mt-4 font-display text-[46px] leading-none text-maroon sm:text-[60px]">{title}</h1>
        {children ? <div className="mx-auto mt-4 max-w-md text-[14px] leading-6 text-ink/70">{children}</div> : null}
      </div>
      <DeckleEdge className="-mb-px h-3 text-ivory sm:h-4" />
    </header>
  );
}
