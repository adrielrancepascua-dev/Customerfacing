import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Check, Menu, ShoppingBag, X } from 'lucide-react';
import { BRANCHES } from '../../shared/branches';
import { formatDateLong, formatPeso } from '../../shared/orders';
import { isOrderingClosed } from '../../shared/settings';
import { IS_DEMO } from '../lib/api';
import { useBag } from '../lib/bag';
import { useShop } from '../lib/shop';
import { FacebookIcon, InstagramIcon, Monogram, Wordmark } from './Brand';

const NAV = [
  { label: 'The Collection', to: '/#collection' },
  { label: 'How it works', to: '/#how' },
  { label: 'Pickup & delivery', to: '/#branches' },
  { label: 'Questions', to: '/#faq' },
];

function AnnouncementBar() {
  const { availability } = useShop();
  const { settings } = availability;
  const closed = isOrderingClosed(settings);
  const cutoff = new Date(settings.cutoffAt).toLocaleDateString('en-PH', {
    month: 'long',
    day: 'numeric',
    timeZone: 'Asia/Manila',
  });
  return (
    <div className="bg-maroon-ink text-cream/90">
      <p className="mx-auto max-w-6xl px-4 py-2.5 text-center text-[10px] font-bold uppercase tracking-[0.28em] sm:text-[11px]">
        {closed ? (
          <>Pre-orders for {settings.eventName} are now closed · Thank you</>
        ) : (
          <>
            {settings.eventName} pre-orders <span className="mx-1.5 text-gold">✦</span> order by {cutoff}
          </>
        )}
      </p>
    </div>
  );
}

function AddedToast() {
  const { lastAddedAt, lines, subtotal } = useBag();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!lastAddedAt) return;
    setVisible(true);
    const timer = setTimeout(() => setVisible(false), 4200);
    return () => clearTimeout(timer);
  }, [lastAddedAt]);
  const last = lines[lines.length - 1];
  return (
    <div
      className={`pointer-events-none fixed inset-x-0 top-[72px] z-40 flex justify-center px-3 transition-all duration-500 sm:top-[84px] ${
        visible ? 'translate-y-0 opacity-100' : '-translate-y-4 opacity-0'
      }`}
      aria-live="polite"
    >
      {visible && last ? (
        <div className="pointer-events-auto flex w-full max-w-md items-center gap-3 border border-line bg-white p-3 pl-4 shadow-[0_24px_60px_-20px_rgba(61,10,15,0.35)]">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-maroon text-cream">
            <Check className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-[18px] leading-tight text-ink">{last.name}</p>
            <p className="text-[12px] text-muted">Added to your bag · Subtotal {formatPeso(subtotal)}</p>
          </div>
          <Link to="/bag" className="shrink-0 px-2 text-[11px] font-bold uppercase tracking-[0.2em] text-maroon underline-offset-4 hover:underline">
            View bag
          </Link>
        </div>
      ) : null}
    </div>
  );
}

function Header() {
  const [open, setOpen] = useState(false);
  const { count, lastAddedAt } = useBag();
  const location = useLocation();
  const [bump, setBump] = useState(false);

  useEffect(() => setOpen(false), [location.pathname, location.hash]);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
  }, [open]);
  useEffect(() => {
    if (!lastAddedAt) return;
    setBump(true);
    const timer = setTimeout(() => setBump(false), 400);
    return () => clearTimeout(timer);
  }, [lastAddedAt]);

  return (
    <>
      <header className="sticky top-0 z-50 bg-maroon text-cream shadow-[0_1px_0_rgba(255,255,255,0.06)]">
        <div className="mx-auto grid h-[64px] max-w-6xl grid-cols-[48px_1fr_48px] items-center px-2 sm:h-[76px] sm:px-6 lg:grid-cols-[1fr_auto_1fr]">
          <div className="flex items-center">
            <button
              type="button"
              className="flex h-12 w-12 items-center justify-center lg:hidden"
              onClick={() => setOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-[22px] w-[22px]" strokeWidth={1.4} />
            </button>
            <nav className="hidden items-center gap-7 lg:flex" aria-label="Main">
              {NAV.slice(0, 2).map((item) => (
                <a key={item.to} href={item.to} className="text-[11px] font-bold uppercase tracking-[0.24em] text-cream/80 transition hover:text-cream">
                  {item.label}
                </a>
              ))}
            </nav>
          </div>
          <div className="flex justify-center">
            <Wordmark compact />
          </div>
          <div className="flex items-center justify-end gap-7">
            <nav className="hidden items-center gap-7 lg:flex" aria-label="Secondary">
              {NAV.slice(2).map((item) => (
                <a key={item.to} href={item.to} className="text-[11px] font-bold uppercase tracking-[0.24em] text-cream/80 transition hover:text-cream">
                  {item.label}
                </a>
              ))}
            </nav>
            <NavLink to="/bag" className="relative flex h-12 w-12 items-center justify-center" aria-label={`Bag, ${count} item${count === 1 ? '' : 's'}`}>
              <ShoppingBag className="h-[21px] w-[21px]" strokeWidth={1.4} />
              {count > 0 ? (
                <span
                  className={`absolute right-1.5 top-2 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-cream px-1 text-[10px] font-bold text-maroon ${
                    bump ? 'animate-pop' : ''
                  }`}
                >
                  {count}
                </span>
              ) : null}
            </NavLink>
          </div>
        </div>
      </header>

      {/* Mobile drawer */}
      <div className={`fixed inset-0 z-[60] lg:hidden ${open ? '' : 'pointer-events-none'}`} aria-hidden={!open}>
        <div
          className={`absolute inset-0 bg-maroon-ink/50 backdrop-blur-[2px] transition-opacity duration-500 ${open ? 'opacity-100' : 'opacity-0'}`}
          onClick={() => setOpen(false)}
        />
        <aside
          className={`absolute inset-y-0 left-0 flex w-[86%] max-w-[360px] flex-col bg-maroon text-cream transition-transform duration-500 ease-[cubic-bezier(0.2,0.7,0.2,1)] ${
            open ? 'translate-x-0' : '-translate-x-full'
          }`}
          role="dialog"
          aria-label="Menu"
        >
          <div className="flex items-center justify-between px-5 pt-5">
            <Monogram className="h-14 w-auto" />
            <button type="button" className="flex h-12 w-12 items-center justify-center" onClick={() => setOpen(false)} aria-label="Close menu">
              <X className="h-6 w-6" strokeWidth={1.3} />
            </button>
          </div>
          <nav className="mt-8 flex flex-col px-7" aria-label="Mobile">
            <Link to="/" className="border-b border-cream/15 py-4 font-display text-[28px] italic">
              Home
            </Link>
            {NAV.map((item) => (
              <a key={item.to} href={item.to} onClick={() => setOpen(false)} className="border-b border-cream/15 py-4 font-display text-[28px] italic">
                {item.label}
              </a>
            ))}
            <Link to="/bag" className="border-b border-cream/15 py-4 font-display text-[28px] italic">
              Your bag {count > 0 ? <span className="not-italic text-cream/60">({count})</span> : null}
            </Link>
          </nav>
          <p className="mt-auto px-7 pb-10 text-[11px] uppercase leading-6 tracking-[0.24em] text-cream/60">
            Dagupan · San Carlos · Urdaneta
          </p>
        </aside>
      </div>
    </>
  );
}

function Footer() {
  const { availability } = useShop();
  const { settings } = availability;
  return (
    <footer className="relative overflow-hidden bg-maroon text-cream">
      <Monogram className="pointer-events-none absolute -right-16 -top-10 h-[420px] w-auto opacity-[0.06]" />
      <div className="relative mx-auto grid max-w-6xl gap-12 px-6 py-16 sm:grid-cols-2 lg:grid-cols-4 lg:px-8">
        <div className="sm:col-span-2 lg:col-span-1">
          <Monogram className="h-20 w-auto" />
          <p className="mt-5 max-w-xs font-display text-[22px] italic leading-snug text-cream/90">
            Flowers for the days you'll want to remember.
          </p>
        </div>
        <div>
          <p className="eyebrow text-cream/60">Shop</p>
          <ul className="mt-5 space-y-3 text-[14px] text-cream/90">
            <li><a href="/#collection" className="hover:underline">The collection</a></li>
            <li><a href="/#how" className="hover:underline">How pre-orders work</a></li>
            <li><Link to="/bag" className="hover:underline">Your bag</Link></li>
          </ul>
        </div>
        <div>
          <p className="eyebrow text-cream/60">Our branches</p>
          <ul className="mt-5 space-y-3 text-[14px] text-cream/90">
            {BRANCHES.map((branch) => (
              <li key={branch.id}>{branch.area}</li>
            ))}
          </ul>
        </div>
        <div>
          <p className="eyebrow text-cream/60">Help</p>
          <ul className="mt-5 space-y-3 text-[14px] text-cream/90">
            <li><a href="/#faq" className="hover:underline">Questions</a></li>
            <li><a href={settings.facebookUrl} target="_blank" rel="noreferrer" className="hover:underline">Message us on Facebook</a></li>
            <li><a href={settings.instagramUrl} target="_blank" rel="noreferrer" className="hover:underline">Instagram @papersandpetalsph</a></li>
            {settings.contactEmail ? (
              <li><a href={`mailto:${settings.contactEmail}`} className="hover:underline">{settings.contactEmail}</a></li>
            ) : null}
          </ul>
          <div className="mt-6 flex gap-3">
            <a href={settings.facebookUrl} target="_blank" rel="noreferrer" aria-label="Facebook" className="flex h-10 w-10 items-center justify-center rounded-full border border-cream/30 transition hover:bg-cream/10">
              <FacebookIcon className="h-4 w-4" />
            </a>
            <a href={settings.instagramUrl} target="_blank" rel="noreferrer" aria-label="Instagram" className="flex h-10 w-10 items-center justify-center rounded-full border border-cream/30 transition hover:bg-cream/10">
              <InstagramIcon className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
      <div className="relative border-t border-cream/15">
        <p className="mx-auto max-w-6xl px-6 py-6 text-[11px] uppercase tracking-[0.24em] text-cream/55 lg:px-8">
          © {new Date().getFullYear()} Papers &amp; Petals · Fulfilment dates: {settings.fulfillmentDates.map((d) => formatDateLong(d).split(',')[1]?.trim() ?? d).join(', ')}
        </p>
      </div>
    </footer>
  );
}

function DemoBanner() {
  if (!IS_DEMO) return null;
  return (
    <div className="bg-gold/15 px-4 py-2 text-center text-[12px] text-ink">
      <strong className="font-bold">Preview mode</strong> — orders are saved on this device only. Nothing is sent to the shop.
    </div>
  );
}

export default function Layout() {
  const location = useLocation();
  useEffect(() => {
    if (location.hash) {
      const target = document.getElementById(location.hash.slice(1));
      if (target) {
        setTimeout(() => target.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
        return;
      }
    }
    window.scrollTo({ top: 0 });
  }, [location.pathname, location.hash]);

  return (
    <div className="flex min-h-screen flex-col">
      <DemoBanner />
      <AnnouncementBar />
      <Header />
      <AddedToast />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
