import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Pencil, Trash2 } from 'lucide-react';
import { findProduct } from '../../shared/catalog';
import { formatPeso } from '../../shared/orders';
import { isOrderingClosed } from '../../shared/settings';
import BouquetArt from '../components/BouquetArt';
import { Monogram, WaxSeal } from '../components/Brand';
import PageHeader from '../components/PageHeader';
import { TONE_CLASS } from '../components/ProductCard';
import Stepper from '../components/Stepper';
import { artFor } from '../lib/art-model';
import { useBag, type PricedBagLine } from '../lib/bag';
import { useShop } from '../lib/shop';
import { useStickyBarSpace } from '../lib/sticky-bar';

export function LineThumb({ line, className = 'h-28 w-24' }: { line: Pick<PricedBagLine, 'productSlug' | 'selections'>; className?: string }) {
  const product = findProduct(line.productSlug);
  if (!product) return <div className={`${className} bg-paper`} />;
  const art = artFor(product, line.selections);
  return (
    <div className={`arch relative shrink-0 overflow-hidden ${TONE_CLASS[product.tone]} ${className}`}>
      {product.photo ? (
        <img src={product.photo} alt="" className="h-full w-full object-cover" />
      ) : (
        <BouquetArt art={product.art} colors={art.colors} wrapper={art.wrapper} className="absolute inset-0 h-full w-full" />
      )}
    </div>
  );
}

export default function BagPage() {
  const { lines, subtotal, update, remove, count } = useBag();
  const { availability } = useShop();
  const navigate = useNavigate();
  const closed = isOrderingClosed(availability.settings);
  const hasInvalid = lines.some((line) => !line.valid);
  useStickyBarSpace(lines.length > 0);

  if (lines.length === 0) {
    return (
      <section className="relative overflow-hidden bg-tone-blush px-6 py-24 text-center">
        <Monogram tone="maroon" className="mx-auto h-20 w-auto opacity-80" />
        <h1 className="mt-8 font-display text-[42px] leading-tight text-maroon">Your bag is empty</h1>
        <p className="mx-auto mt-3 max-w-sm text-[15px] leading-7 text-muted">Every great love story starts with a single bloom.</p>
        <Link to="/#collection" className="btn-primary mt-10">
          Explore the collection
        </Link>
      </section>
    );
  }

  return (
    <>
    <PageHeader eyebrow={`${count} bouquet${count === 1 ? '' : 's'}`} title={<>Your <em>bag</em></>} />
    <section className="mx-auto max-w-5xl px-5 pb-16 pt-6 sm:px-8 sm:pt-8">

      <div className="mt-10 lg:grid lg:grid-cols-[1fr_340px] lg:gap-12">
        <ul className="divide-y divide-line border-y border-line">
          {lines.map((line) => (
            <li key={line.id} className="flex gap-4 py-5">
              <Link to={`/bouquet/${line.productSlug}?edit=${line.id}`} aria-label={`Edit ${line.name}`}>
                <LineThumb line={line} />
              </Link>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-sans text-[12px] font-bold uppercase leading-5 tracking-[0.18em] text-maroon">{line.name}</h2>
                  <p className="shrink-0 font-display text-[20px] leading-none tabular-nums text-ink">{formatPeso(line.unitPrice * line.quantity)}</p>
                </div>
                <dl className="mt-2 space-y-0.5 text-[13px] leading-5 text-muted">
                  {line.details.map((detail) => (
                    <div key={detail.label} className="flex gap-1.5">
                      <dt className="shrink-0">{detail.label}:</dt>
                      <dd className="text-ink/80">{detail.value}</dd>
                    </div>
                  ))}
                </dl>
                {!line.valid ? <p className="mt-2 text-[13px] text-danger">Please review this bouquet's options.</p> : null}
                <div className="mt-4 flex items-center justify-between gap-2">
                  <Stepper size="sm" label={`${line.name} quantity`} value={line.quantity} min={1} max={10} onChange={(quantity) => update(line.id, { quantity })} />
                  <div className="flex items-center">
                    <Link to={`/bouquet/${line.productSlug}?edit=${line.id}`} className="flex h-10 w-10 items-center justify-center text-muted hover:text-maroon" aria-label="Edit">
                      <Pencil className="h-4 w-4" strokeWidth={1.5} />
                    </Link>
                    <button type="button" onClick={() => remove(line.id)} className="flex h-10 w-10 items-center justify-center text-muted hover:text-danger" aria-label="Remove">
                      <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                    </button>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <aside className="mt-8 lg:mt-0">
          <div className="laid-paper relative mt-6 border border-line p-6 pt-10 shadow-[0_20px_40px_-28px_rgba(61,10,15,0.45)] lg:mt-6">
            <WaxSeal className="absolute -top-7 left-1/2 h-14 w-14 -translate-x-1/2" />
            <h2 className="text-center font-display text-[24px] italic leading-none text-maroon">Summary</h2>
            <div className="mt-5 flex justify-between text-[14px]">
              <span className="text-muted">Subtotal</span>
              <span className="tabular-nums">{formatPeso(subtotal)}</span>
            </div>
            <div className="mt-2 flex justify-between gap-4 text-[14px]">
              <span className="text-muted">Delivery</span>
              <span className="text-right text-muted">Set by your branch</span>
            </div>
            <div className="my-5 h-px bg-line" />
            <p className="text-[13px] leading-6 text-muted">
              <strong className="text-ink">Nothing to pay today.</strong> We confirm your order first, then you secure it with a {availability.settings.downpaymentPercent}% downpayment or full payment.
            </p>
            <button
              type="button"
              disabled={closed || hasInvalid}
              onClick={() => navigate('/checkout')}
              className="btn-primary mt-6 hidden w-full lg:flex"
            >
              Continue <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
            </button>
            {closed ? <p className="mt-3 text-[13px] text-danger">Pre-orders are closed for this season.</p> : null}
          </div>
          <Link to="/#collection" className="mt-5 block text-center text-[11px] font-bold uppercase tracking-[0.22em] text-maroon underline-offset-4 hover:underline">
            Add another bouquet
          </Link>
        </aside>
      </div>

      <div className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ivory/95 px-4 pt-3 backdrop-blur-md lg:hidden">
        <button type="button" disabled={closed || hasInvalid} onClick={() => navigate('/checkout')} className="btn-primary w-full">
          Continue · {formatPeso(subtotal)}
        </button>
      </div>
    </section>
    </>
  );
}
