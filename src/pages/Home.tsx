import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, MapPin, Store, Truck } from 'lucide-react';
import { BRANCHES } from '../../shared/branches';
import { PRODUCTS } from '../../shared/catalog';
import { formatDateLong } from '../../shared/orders';
import { isOrderingClosed } from '../../shared/settings';
import BouquetArt from '../components/BouquetArt';
import { DeckleEdge, Monogram, RingText, Sparkle, Sprig, WaxSeal } from '../components/Brand';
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
      <div className="wrap-paper pointer-events-none absolute inset-0" aria-hidden="true" />
      <Petals />
      <Sprig className="absolute -left-8 top-24 hidden h-80 w-auto text-cream/10 sm:block lg:left-4" />
      <Sprig className="absolute -right-8 bottom-24 hidden h-80 w-auto -scale-x-100 text-cream/10 sm:block lg:right-4" />

      <div className="relative mx-auto grid max-w-6xl items-center gap-2 px-6 pb-14 pt-8 sm:pt-12 lg:grid-cols-[1.05fr_1fr] lg:gap-12 lg:px-8 lg:pb-24 lg:pt-16">
        <div className="order-2 text-center lg:order-1 lg:text-left">
          <p className="animate-rise hidden items-center gap-3 text-gold lg:flex">
            <span className="h-px w-10 bg-current opacity-60" />
            <span className="eyebrow">{settings.eventName}</span>
          </p>
          <h1 className="animate-rise delay-1 relative -mt-16 font-display text-[60px] font-normal leading-[0.9] tracking-[-0.015em] sm:-mt-20 sm:text-[84px] lg:mt-6 lg:text-[104px]">
            Love,
            <br />
            <span className="foil italic">in full bloom</span>
          </h1>
          <p className="animate-rise delay-2 mx-auto mt-6 hidden max-w-md text-[16px] leading-7 text-cream/80 lg:mx-0 lg:block">
            {settings.eventTagline} Hand-tied in Dagupan, San Carlos &amp; Urdaneta — picked up or delivered on the day that matters.
          </p>
          <div className="animate-rise delay-3 mt-7 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:mt-9 lg:justify-start">
            <a href="#collection" className="btn-cream w-full sm:w-auto">
              {closed ? 'View the collection' : 'Pre-order a bouquet'}
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
            </a>
            <a href="#how" className="btn-ghost-light w-full sm:w-auto">
              How it works
            </a>
          </div>
          <p className="animate-rise delay-4 mx-auto mt-7 max-w-md text-[15px] leading-7 text-cream/80 sm:text-[16px] lg:hidden">
            {settings.eventTagline} Hand-tied in Dagupan, San Carlos &amp; Urdaneta — picked up or delivered on the day that matters.
          </p>
        </div>

        <div className="animate-fade order-1 relative mx-auto w-[68%] max-w-[340px] sm:w-[80%] lg:order-2 lg:w-full lg:max-w-[440px]">
          <p className="-mx-12 mb-5 flex items-center justify-center gap-3 whitespace-nowrap text-gold lg:hidden">
            <Sparkle className="h-2.5 w-2.5" />
            <span className="eyebrow">{settings.eventName}</span>
            <Sparkle className="h-2.5 w-2.5" />
          </p>
          <div className="bloom-glow pointer-events-none absolute -inset-x-[20%] top-[5%] aspect-square" aria-hidden="true" />
          {/* Arched window echoing the logo's oval */}
          <div className="arch relative aspect-[3/4] overflow-hidden border border-gold/60 bg-[radial-gradient(70%_55%_at_50%_45%,rgba(251,246,238,0.18),transparent_70%)] [-webkit-mask-image:linear-gradient(to_bottom,#000_62%,transparent_96%)] [mask-image:linear-gradient(to_bottom,#000_62%,transparent_96%)] lg:[-webkit-mask-image:none] lg:[mask-image:none]">
            <div className="arch absolute inset-[7px] border border-cream/20" />
            <BouquetArt
              art="rose"
              colors={HERO_COLORS}
              wrapper="#2A2325"
              className="animate-sway absolute inset-x-0 bottom-[-4%] mx-auto h-[94%] w-[94%] drop-shadow-[0_30px_40px_rgba(30,0,5,0.45)]"
              title="A bouquet of eighteen red roses"
            />
          </div>
          {/* Turning ring around the plain logo */}
          <div className="absolute -right-6 top-[10%] h-[132px] w-[132px] sm:-right-12 sm:h-40 sm:w-40">
            <RingText
              text="HAND-TIED ✦ PRE-ORDER ✦ PAPERS & PETALS ✦ "
              className="animate-spin-slow absolute inset-0 h-full w-full text-gold"
            />
            <span className="absolute inset-[19%] rounded-full border border-gold/70 bg-maroon shadow-[0_0_0_4px_rgba(141,26,33,0.9)]" aria-hidden="true" />
            <Monogram className="absolute inset-0 m-auto h-[50%] w-auto -translate-x-[10%]" />
          </div>
        </div>
      </div>

      {!closed ? (
        <div className="relative border-t border-cream/15 bg-maroon-ink/30">
          <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-6 py-7 sm:flex-row sm:justify-between lg:px-8">
            <p className="eyebrow text-cream/70">Pre-orders close in</p>
            <Countdown to={settings.cutoffAt} />
          </div>
        </div>
      ) : null}
    </section>
  );
}

function Ribbon() {
  const words = ['Hand-tied', 'Wrapped in paper', 'Finished with ribbon', 'Dagupan', 'San Carlos', 'Urdaneta', 'Made to be remembered'];
  const row = (hidden: boolean) => (
    <div className="flex shrink-0 items-center" aria-hidden={hidden}>
      {words.map((word) => (
        <span key={word} className="flex items-center">
          <span className="whitespace-nowrap px-5 font-display text-[22px] italic text-cream/90 sm:text-[26px]">{word}</span>
          <Sparkle className="h-3 w-3 shrink-0 text-gold" />
        </span>
      ))}
    </div>
  );
  return (
    <div className="relative bg-maroon-ink">
      <div className="overflow-hidden py-4">
        <div className="animate-marquee flex w-max">
          {row(false)}
          {row(true)}
        </div>
      </div>
      <DeckleEdge className="-mb-px h-3 text-tone-blush sm:h-4" />
    </div>
  );
}

function Statement() {
  const ref = useReveal<HTMLDivElement>();
  return (
    <section className="relative overflow-hidden bg-tone-blush px-5 pb-24 pt-16 sm:pb-32 sm:pt-24">
      <Sprig className="absolute -left-6 top-10 h-48 w-auto text-maroon/10" />
      <Sprig className="absolute -right-6 bottom-6 h-48 w-auto -scale-x-100 text-maroon/10" />
      <div ref={ref} className="reveal relative mx-auto max-w-[520px]">
        {/* Envelope behind the letter */}
        <div className="flap absolute inset-x-0 top-0 h-28 bg-maroon-deep sm:h-36" aria-hidden="true" />
        <div className="absolute inset-x-0 bottom-0 top-28 bg-maroon shadow-[0_30px_60px_-30px_rgba(61,10,15,0.6)] sm:top-36" aria-hidden="true" />
        <article className="laid-paper relative mx-4 mb-8 mt-24 -rotate-[1.2deg] px-7 pb-10 pt-14 shadow-[0_20px_40px_-20px_rgba(61,10,15,0.45)] sm:mx-8 sm:px-12">
          <WaxSeal className="absolute -top-8 left-1/2 h-16 w-16 -translate-x-1/2 rotate-[1.2deg]" />
          <p className="eyebrow text-center text-gold">A note from our florists</p>
          <p className="mt-6 font-display text-[26px] italic leading-none text-maroon">Dear you,</p>
          <p className="mt-4 font-display text-[22px] leading-[1.45] text-ink sm:text-[26px]">
            Every bouquet is <em className="text-maroon">hand-tied</em> by our florists on the morning it leaves us — wrapped in paper, finished with ribbon, and made to be remembered.
          </p>
          <p className="mt-8 text-right font-display text-[20px] italic leading-tight text-maroon">
            With love,
            <br />
            <span className="text-[26px]">Papers &amp; Petals</span>
          </p>
        </article>
      </div>
    </section>
  );
}

function Collection() {
  const { availability } = useShop();
  const ref = useReveal<HTMLDivElement>();
  return (
    <section id="collection" className="relative scroll-mt-24 bg-ivory px-4 pb-24 pt-20 sm:px-6 sm:pb-32 sm:pt-28">
      <div className="mx-auto max-w-6xl">
        <div className="text-center">
          <p className="eyebrow text-gold">{availability.settings.eventName} · {String(PRODUCTS.length).padStart(2, '0')} bouquets</p>
          <h2 className="mt-4 font-display text-[48px] leading-[0.95] text-maroon sm:text-[68px]">
            The <em>Collection</em>
          </h2>
          <p className="mx-auto mt-4 max-w-md text-[14px] leading-6 text-muted">
            Choose a bouquet, then make it yours — stems, wrapper, colours and little extras.
          </p>
        </div>
        <div ref={ref} className="reveal mt-12 grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-4 [&>*:nth-child(even)]:mt-12 lg:[&>*:nth-child(even)]:mt-16">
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
    <section id="how" className="scroll-mt-24 overflow-hidden bg-paper py-20 sm:py-28">
      <div className="mx-auto max-w-6xl">
        <div className="px-6 text-center">
          <p className="eyebrow text-gold">Pre-ordering</p>
          <h2 className="mt-4 font-display text-[44px] leading-none text-maroon sm:text-[60px]">
            How it <em>works</em>
          </h2>
          <p className="mt-4 text-[12px] uppercase tracking-[0.24em] text-muted lg:hidden">Swipe through the four steps →</p>
        </div>
        <ol
          ref={ref}
          className="reveal no-scrollbar mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-6 pt-2 lg:mt-14 lg:grid lg:grid-cols-4 lg:gap-6 lg:overflow-visible lg:px-8"
        >
          {steps.map((step, index) => (
            <li
              key={step.title}
              className={`stamp w-[76%] max-w-[300px] shrink-0 snap-center drop-shadow-[0_10px_18px_rgba(61,10,15,0.12)] sm:w-[46%] lg:w-auto lg:max-w-none ${
                index % 2 === 0 ? 'rotate-[-1deg]' : 'rotate-[1deg]'
              }`}
            >
              <div className="stamp-inner relative flex h-full flex-col px-6 pb-8 pt-7">
                <div className="flex items-start justify-between">
                  <span className="font-display text-[56px] italic leading-none text-maroon">{['I', 'II', 'III', 'IV'][index]}</span>
                  <span className="mt-1 flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-maroon/35 text-center text-[8px] font-bold uppercase leading-3 tracking-[0.18em] text-maroon/60">
                    Step
                    <br />
                    {index + 1} / 4
                  </span>
                </div>
                <h3 className="mt-6 font-display text-[26px] leading-tight text-ink">{step.title}</h3>
                <p className="mt-3 text-[14px] leading-6 text-muted">{step.body}</p>
              </div>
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
    <section className="relative overflow-hidden bg-maroon px-6 py-24 text-center text-cream sm:py-32">
      <span
        className="foil pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 select-none font-display text-[360px] italic leading-none opacity-25 sm:text-[520px]"
        aria-hidden="true"
      >
        &amp;
      </span>
      <p className="relative mx-auto max-w-2xl font-display text-[34px] italic leading-[1.2] sm:text-[52px]">
        “Say it with petals.
        <br />
        We’ll take care of the paper.”
      </p>
      <p className="eyebrow relative mt-8 text-gold">Papers &amp; Petals</p>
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
      q: 'How do I reach you?',
      a: 'Message us on our Facebook page or on Instagram (@papersandpetalsph). Our order emails are automated, so replies to them are not read.',
    },
    {
      q: 'Can I change my order?',
      a: 'Message us on our Facebook page or Instagram (@papersandpetalsph) with your order reference (e.g. PP-7K2Q9M) and we will do our best before your bouquet is made.',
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
      <Ribbon />
      <Statement />
      <Collection />
      <HowItWorks />
      <Branches />
      <Quote />
      <Faq />
    </>
  );
}
