import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, MapPin, Store, Truck } from 'lucide-react';
import { BRANCHES } from '../../shared/branches';
import { PRODUCTS } from '../../shared/catalog';
import { formatDateLong } from '../../shared/orders';
import { isOrderingClosed } from '../../shared/settings';
import BouquetArt from '../components/BouquetArt';
import { Flourish, Monogram, Sprig } from '../components/Brand';
import Countdown from '../components/Countdown';
import ProductCard from '../components/ProductCard';
import { useReveal } from '../lib/reveal';
import { useShop } from '../lib/shop';

const HERO_COLORS = [
  '#B3122E', '#9e0f27', '#B3122E', '#c51f3a', '#B3122E', '#a3122b', '#B3122E', '#c51f3a', '#9e0f27',
  '#B3122E', '#c51f3a', '#B3122E', '#a3122b', '#B3122E', '#9e0f27', '#B3122E', '#c51f3a', '#B3122E',
];

function Petals() {
  const petals = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        left: (i * 73) % 100,
        delay: (i * 1.7) % 12,
        duration: 13 + ((i * 5) % 9),
        size: 10 + ((i * 7) % 12),
        hue: i % 3 === 0 ? '#f3d5d3' : i % 3 === 1 ? '#e8a5ad' : '#fbf6ee',
      })),
    [],
  );
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {petals.map((petal, index) => (
        <svg
          key={index}
          viewBox="0 0 20 20"
          className="absolute top-0"
          style={{
            left: `${petal.left}%`,
            width: petal.size,
            height: petal.size,
            animation: `drift ${petal.duration}s linear ${petal.delay}s infinite`,
            opacity: 0,
          }}
        >
          <path d="M10 1 C16 5 18 12 10 19 C2 12 4 5 10 1Z" fill={petal.hue} opacity="0.75" />
        </svg>
      ))}
    </div>
  );
}

function Hero() {
  const { availability } = useShop();
  const { settings } = availability;
  const closed = isOrderingClosed(settings);

  return (
    <section className="relative overflow-hidden bg-[radial-gradient(120%_80%_at_50%_0%,var(--pp-maroon-soft)_0%,var(--pp-maroon)_38%,var(--pp-maroon-deep)_100%)] text-cream">
      <Petals />
      <Sprig className="absolute -left-6 top-16 h-64 w-auto text-cream/15 sm:left-6 sm:h-80" />
      <Sprig className="absolute -right-6 bottom-10 h-64 w-auto -scale-x-100 text-cream/15 sm:right-6 sm:h-80" />

      <div className="relative mx-auto grid max-w-6xl items-center gap-6 px-6 pb-16 pt-12 sm:pt-16 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:px-8 lg:pb-24 lg:pt-20">
        <div className="text-center lg:text-left">
          <p className="eyebrow animate-rise text-gold">{settings.eventName}</p>
          <h1 className="animate-rise delay-1 mt-5 font-display text-[54px] font-normal leading-[0.95] tracking-[-0.01em] sm:text-[76px] lg:text-[92px]">
            Love,
            <br />
            <span className="italic text-[#f6dcd9]">in full bloom</span>
          </h1>
          <p className="animate-rise delay-2 mx-auto mt-6 max-w-md text-[15px] leading-7 text-cream/80 lg:mx-0 sm:text-[16px]">
            {settings.eventTagline} Hand-tied in Dagupan, San Carlos &amp; Urdaneta — picked up or delivered on the day that matters.
          </p>
          <div className="animate-rise delay-3 mt-9 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
            <a href="#collection" className="btn-cream w-full sm:w-auto">
              {closed ? 'View the collection' : 'Pre-order a bouquet'}
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
            </a>
            <a href="#how" className="btn-ghost-light w-full sm:w-auto">
              How it works
            </a>
          </div>
        </div>

        <div className="animate-fade delay-2 relative mx-auto w-full max-w-[330px] sm:max-w-[420px]">
          {/* Double oval frame, echoing the logo */}
          <div className="absolute inset-x-[6%] inset-y-0 rounded-[999px] border border-cream/35" />
          <div className="absolute inset-x-[9%] inset-y-[3%] rounded-[999px] border border-cream/20" />
          <div className="absolute inset-x-[9%] inset-y-[3%] rounded-[999px] bg-[radial-gradient(closest-side,rgba(251,246,238,0.16),transparent)]" />
          <div className="relative aspect-[4/5]">
            <BouquetArt art="rose" colors={HERO_COLORS} wrapper="#2A2325" className="animate-sway absolute inset-0 h-full w-full drop-shadow-[0_30px_40px_rgba(30,0,5,0.45)]" title="A bouquet of eighteen red roses" />
          </div>
        </div>
      </div>

      {!closed ? (
        <div className="relative border-t border-cream/15 bg-maroon-ink/25">
          <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-6 py-7 sm:flex-row sm:justify-between lg:px-8">
            <p className="eyebrow text-cream/70">Pre-orders close in</p>
            <Countdown to={settings.cutoffAt} />
          </div>
        </div>
      ) : null}
    </section>
  );
}

function Statement() {
  const ref = useReveal<HTMLDivElement>();
  return (
    <section className="bg-ivory px-6 py-20 sm:py-28">
      <div ref={ref} className="reveal mx-auto max-w-3xl text-center">
        <Monogram tone="maroon" className="mx-auto h-16 w-auto opacity-90" />
        <p className="mt-8 font-display text-[28px] leading-[1.3] text-ink sm:text-[38px]">
          Every bouquet is <em className="text-maroon">hand-tied</em> by our florists on the morning it leaves us — wrapped in paper, finished with ribbon, and made to be remembered.
        </p>
        <Flourish className="mx-auto mt-10 w-48 text-gold" />
      </div>
    </section>
  );
}

function Collection() {
  const { availability } = useShop();
  const ref = useReveal<HTMLDivElement>();
  return (
    <section id="collection" className="scroll-mt-24 bg-ivory px-4 pb-20 sm:px-6 sm:pb-28">
      <div className="mx-auto max-w-6xl">
        <div className="text-center">
          <p className="eyebrow text-gold">{availability.settings.eventName}</p>
          <h2 className="mt-4 font-display text-[40px] leading-none text-maroon sm:text-[56px]">
            The <em>Collection</em>
          </h2>
          <p className="mx-auto mt-4 max-w-md text-[14px] leading-6 text-muted">
            Choose a bouquet, then make it yours — stems, wrapper, colours and little extras.
          </p>
        </div>
        <div ref={ref} className="reveal mt-12 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-6 sm:gap-y-12 lg:grid-cols-4">
          {PRODUCTS.map((product, index) => (
            <ProductCard key={product.slug} product={product} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const { availability } = useShop();
  const { settings } = availability;
  const ref = useReveal<HTMLOListElement>();
  const steps = [
    {
      title: 'Choose your bouquet',
      body: 'Pick your flowers, stems, wrapper and extras, then tell us when and where. No payment yet.',
    },
    {
      title: 'We confirm it',
      body: `Your branch reviews your order within ${settings.confirmTargetHours} hours, adds any delivery fee, and emails you a private link.`,
    },
    {
      title: 'Secure it',
      body: `Pay a ${settings.downpaymentPercent}% downpayment by QR within ${settings.paymentWindowHours} hours and upload your screenshot on that page.`,
    },
    {
      title: 'Flowers, delivered',
      body: 'Once we verify it, your bouquet is reserved. Pick it up, or we deliver it on your chosen day.',
    },
  ];
  return (
    <section id="how" className="scroll-mt-24 bg-paper px-6 py-20 sm:py-28">
      <div className="mx-auto max-w-6xl">
        <div className="text-center">
          <p className="eyebrow text-gold">Pre-ordering</p>
          <h2 className="mt-4 font-display text-[40px] leading-none text-maroon sm:text-[56px]">
            How it <em>works</em>
          </h2>
        </div>
        <ol ref={ref} className="reveal mt-14 grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => (
            <li key={step.title} className="bg-paper px-2 py-8 text-center sm:px-6">
              <span className="font-display text-[44px] italic leading-none text-maroon/80">{['I', 'II', 'III', 'IV'][index]}</span>
              <h3 className="mt-4 text-[12px] font-bold uppercase tracking-[0.22em] text-ink">{step.title}</h3>
              <p className="mx-auto mt-3 max-w-[260px] text-[14px] leading-6 text-muted">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Branches() {
  const { availability, branchId, setBranchId } = useShop();
  const { settings } = availability;
  const ref = useReveal<HTMLDivElement>();
  const dates = settings.fulfillmentDates.map((date) => formatDateLong(date)).join(' · ');
  return (
    <section id="branches" className="scroll-mt-24 bg-ivory px-6 py-20 sm:py-28">
      <div ref={ref} className="reveal mx-auto max-w-6xl">
        <div className="text-center">
          <p className="eyebrow text-gold">Three branches across Pangasinan</p>
          <h2 className="mt-4 font-display text-[40px] leading-none text-maroon sm:text-[56px]">
            Pickup <em>&amp;</em> delivery
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-[14px] leading-6 text-muted">
            <Clock className="mr-1.5 inline h-4 w-4 -translate-y-px text-gold" strokeWidth={1.5} />
            {dates}
          </p>
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-2">
          <div className="relative overflow-hidden bg-maroon p-8 text-cream sm:p-10">
            <Monogram className="absolute -right-8 -top-6 h-48 w-auto opacity-10" />
            <Store className="h-7 w-7 text-gold" strokeWidth={1.2} />
            <h3 className="mt-5 font-display text-[32px] leading-tight">Pick up</h3>
            <p className="mt-3 max-w-sm text-[14px] leading-6 text-cream/80">{settings.pickupNote} No delivery fee.</p>
          </div>
          <div className="relative overflow-hidden border border-line bg-white p-8 sm:p-10">
            <Truck className="h-7 w-7 text-maroon" strokeWidth={1.2} />
            <h3 className="mt-5 font-display text-[32px] leading-tight text-ink">Delivery</h3>
            <p className="mt-3 max-w-sm text-[14px] leading-6 text-muted">
              Between {settings.deliveryWindow} on your chosen day — no fixed time. Drop a pin on the map; your branch sets the delivery fee when it confirms your order.
            </p>
          </div>
        </div>

        <p className="mt-14 text-center text-[11px] font-bold uppercase tracking-[0.24em] text-muted">Order from</p>
        <div className="mx-auto mt-5 grid max-w-3xl grid-cols-1 gap-3 sm:grid-cols-3">
          {BRANCHES.map((branch) => {
            const active = branch.id === branchId;
            return (
              <button
                key={branch.id}
                type="button"
                onClick={() => setBranchId(branch.id)}
                className={`flex items-center gap-3 border px-5 py-4 text-left transition ${
                  active ? 'border-maroon bg-maroon/5' : 'border-line bg-white hover:border-maroon/40'
                }`}
                aria-pressed={active}
              >
                <MapPin className={`h-5 w-5 shrink-0 ${active ? 'text-maroon' : 'text-gold'}`} strokeWidth={1.4} />
                <span>
                  <span className="block font-display text-[22px] leading-tight text-ink">{branch.name}</span>
                  <span className="block text-[12px] text-muted">{branch.area}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Quote() {
  return (
    <section className="relative overflow-hidden bg-tone-blush px-6 py-20 text-center sm:py-24">
      <Sprig className="absolute left-4 top-6 h-40 w-auto text-maroon/15" />
      <Sprig className="absolute bottom-6 right-4 h-40 w-auto -scale-x-100 text-maroon/15" />
      <p className="relative mx-auto max-w-2xl font-display text-[30px] italic leading-snug text-maroon sm:text-[42px]">
        “Say it with petals.
        <br />
        We’ll take care of the paper.”
      </p>
      <p className="eyebrow relative mt-6 text-maroon/60">Papers &amp; Petals</p>
    </section>
  );
}

function Faq() {
  const { availability } = useShop();
  const { settings } = availability;
  const items = [
    {
      q: 'Do I pay when I place my order?',
      a: `No. You place your order first. Your branch confirms it (within ${settings.confirmTargetHours} hours) and emails you a private link with the total, delivery fee and a QR code for your ${settings.downpaymentPercent}% downpayment.`,
    },
    {
      q: 'How long do I have to pay the downpayment?',
      a: `${settings.paymentWindowHours} hours after we confirm. If we don't receive it in time, the order expires and the slot goes to someone else — just message us if you need help.`,
    },
    {
      q: 'When is my bouquet reserved?',
      a: 'As soon as our staff verify your payment screenshot. You will get an email, and your order page will show “Paid & secured”.',
    },
    {
      q: 'What time will you deliver?',
      a: `Deliveries go out between ${settings.deliveryWindow}. Because of the volume on the day we cannot promise an exact time, but we will email you when your bouquet is on its way.`,
    },
    {
      q: 'How much is delivery?',
      a: 'Your branch sets the delivery fee based on your pin and address when confirming your order, so you will see the exact amount before paying anything.',
    },
    {
      q: 'Can I change my order?',
      a: 'Message your branch with your order reference (e.g. PP-7K2Q9M) and we will do our best before your bouquet is made.',
    },
  ];
  return (
    <section id="faq" className="scroll-mt-24 bg-ivory px-6 py-20 sm:py-28">
      <div className="mx-auto max-w-3xl">
        <div className="text-center">
          <p className="eyebrow text-gold">Good to know</p>
          <h2 className="mt-4 font-display text-[40px] leading-none text-maroon sm:text-[56px]">Questions</h2>
        </div>
        <div className="mt-12 border-t border-line">
          {items.map((item) => (
            <details key={item.q} className="group border-b border-line">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 [&::-webkit-details-marker]:hidden">
                <span className="font-display text-[21px] leading-snug text-ink sm:text-[23px]">{item.q}</span>
                <span className="relative h-4 w-4 shrink-0 text-maroon" aria-hidden="true">
                  <span className="absolute left-0 top-1/2 h-px w-4 bg-current" />
                  <span className="absolute left-1/2 top-0 h-4 w-px bg-current transition duration-300 group-open:rotate-90 group-open:opacity-0" />
                </span>
              </summary>
              <p className="pb-6 pr-10 text-[15px] leading-7 text-muted">{item.a}</p>
            </details>
          ))}
        </div>
        <div className="mt-14 text-center">
          <Link to="/#collection" className="btn-primary">
            Start your order
          </Link>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <Hero />
      <Statement />
      <Collection />
      <HowItWorks />
      <Branches />
      <Quote />
      <Faq />
    </>
  );
}
