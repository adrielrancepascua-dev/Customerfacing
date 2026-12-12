import { Link } from 'react-router-dom';

export function Monogram({ tone = 'cream', className = '' }: { tone?: 'cream' | 'maroon'; className?: string }) {
  return (
    <img
      src={tone === 'cream' ? '/brand/monogram-cream.png' : '/brand/monogram-maroon.png'}
      alt=""
      aria-hidden="true"
      className={`select-none ${className}`}
      draggable={false}
    />
  );
}

export function Wordmark({ tone = 'cream', compact = false }: { tone?: 'cream' | 'maroon'; compact?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2.5" aria-label="Papers & Petals — home">
      <Monogram tone={tone} className={compact ? 'h-9 w-auto' : 'h-11 w-auto'} />
      <span
        className={`font-display leading-none tracking-[0.16em] ${tone === 'cream' ? 'text-cream' : 'text-maroon'} ${
          compact ? 'text-[17px]' : 'text-[19px] sm:text-[22px]'
        }`}
      >
        PAPERS <span className="italic tracking-normal">&amp;</span> PETALS
      </span>
    </Link>
  );
}

/** Fine botanical flourish used as a section divider. */
export function Flourish({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1">
      <path d="M0 12 H86" />
      <path d="M134 12 H220" />
      <path d="M110 4 C104 9 104 15 110 20 C116 15 116 9 110 4Z" />
      <path d="M96 12 C100 7 104 7 106 10 M124 12 C120 7 116 7 114 10" />
      <path d="M96 12 C100 17 104 17 106 14 M124 12 C120 17 116 17 114 14" />
      <circle cx="90" cy="12" r="1.5" fill="currentColor" />
      <circle cx="130" cy="12" r="1.5" fill="currentColor" />
    </svg>
  );
}

/** Thin line-art sprig in the spirit of the logo, for decorative corners. */
export function Sprig({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 200" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
      <path d="M60 198 C58 150 62 110 70 60 C74 36 80 22 88 10" />
      <path d="M88 10 C80 14 74 24 76 34 C84 30 90 20 88 10Z" />
      <path d="M66 86 C52 80 40 68 36 52 C48 54 60 66 66 86Z" />
      <path d="M64 120 C78 112 90 98 92 82 C80 86 68 100 64 120Z" />
      <path d="M61 150 C48 146 36 136 30 122 C44 124 56 134 61 150Z" />
      <path d="M71 52 C64 40 64 28 70 18" />
      <circle cx="70" cy="16" r="5" />
      <path d="M62 170 C72 166 82 156 84 146" />
    </svg>
  );
}

export function FacebookIcon({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.4H8v3h2.6V21h2.9z" />
    </svg>
  );
}

export function InstagramIcon({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6">
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.2" cy="6.8" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}
