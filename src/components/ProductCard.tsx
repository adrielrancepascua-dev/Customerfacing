import { Link } from 'react-router-dom';
import { PRODUCTS, WRAPPER_COLORS, type Product } from '../../shared/catalog';
import { formatPeso } from '../../shared/orders';
import { defaultSelections, startingPrice } from '../../shared/pricing';
import { artFor } from '../lib/art-model';
import { useShop } from '../lib/shop';
import { isProductSoldOut } from '../../shared/stock';
import BouquetArt from './BouquetArt';

export const TONE_CLASS: Record<Product['tone'], string> = {
  blush: 'bg-tone-blush',
  rose: 'bg-tone-rose',
  sand: 'bg-tone-sand',
  stone: 'bg-tone-stone',
  cream: 'bg-tone-cream',
  sage: 'bg-tone-sage',
};

/** Showcase colours for cards: a pleasing mix rather than one flat colour. */
const SHOWCASE_WRAPPERS = ['blush', 'ivory', 'noir', 'kraft', 'lilac', 'blush', 'ivory', 'maroon'];

function showcaseSelections(product: Product, index: number) {
  const selections = defaultSelections(product);
  const wrapper = product.options.find((option) => option.kind === 'swatches' && option.role === 'wrapper');
  if (wrapper) {
    const value = SHOWCASE_WRAPPERS[index % SHOWCASE_WRAPPERS.length];
    if (WRAPPER_COLORS.some((choice) => choice.value === value)) selections[wrapper.id] = value;
  }
  const quantities = product.options.find((option) => option.kind === 'quantities');
  if (quantities && quantities.kind === 'quantities') {
    const target = Number(selections[quantities.mustEqualOption]) || 12;
    const offset = index % quantities.choices.length;
    const rotated = [...quantities.choices.slice(offset), ...quantities.choices.slice(0, offset)];
    const picks = rotated.slice(0, Math.min(index % 2 === 0 ? 2 : 3, rotated.length));
    const map: Record<string, number> = {};
    picks.forEach((choice, index) => {
      map[choice.value] = Math.floor(target / picks.length) + (index < target % picks.length ? 1 : 0);
    });
    selections[quantities.id] = map;
  }
  return selections;
}

export default function ProductCard({ product, index = 0 }: { product: Product; index?: number }) {
  const model = artFor(product, showcaseSelections(product, index));
  const { availability } = useShop();
  const soldOut = isProductSoldOut(product.slug, availability.settings.stockLimits, availability.usage ?? {});
  return (
    <Link to={`/bouquet/${product.slug}`} className="group block" style={{ animationDelay: `${index * 70}ms` }}>
      <div className={`arch relative aspect-[3/4] overflow-hidden ${TONE_CLASS[product.tone]}`}>
        <div className="arch pointer-events-none absolute inset-[6px] z-10 border border-white/70" aria-hidden="true" />
        {product.photo ? (
          <img src={product.photo} alt={product.name} className="h-full w-full object-cover transition duration-[1.2s] group-hover:scale-[1.04]" loading="lazy" />
        ) : (
          <BouquetArt
            art={product.art}
            colors={model.colors}
            wrapper={model.wrapper}
            title={product.name}
            className="absolute inset-0 m-auto h-[92%] w-[92%] translate-y-[3%] transition duration-[1.2s] ease-out group-hover:scale-[1.05]"
          />
        )}
        {soldOut ? (
          <span className="absolute left-1/2 top-[9%] z-10 -translate-x-1/2 whitespace-nowrap bg-ink px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.24em] text-cream">
            Sold out
          </span>
        ) : product.badge ? (
          <span className="absolute left-1/2 top-[9%] z-10 -translate-x-1/2 whitespace-nowrap bg-maroon px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.24em] text-cream">
            {product.badge}
          </span>
        ) : null}
        <span className="absolute inset-x-3 bottom-3 z-10 translate-y-2 bg-ivory/95 py-2.5 text-center text-[10px] font-bold uppercase tracking-[0.24em] text-maroon opacity-0 transition duration-500 group-hover:translate-y-0 group-hover:opacity-100">
          Choose options
        </span>
      </div>
      <div className="px-1 pb-2 pt-4 text-center">
        <p className="mb-1 font-display text-[14px] italic text-gold">No. {String(PRODUCTS.findIndex((item) => item.slug === product.slug) + 1).padStart(2, '0')}</p>
        <h3 className="font-sans text-[11px] font-bold uppercase leading-5 tracking-[0.22em] text-maroon sm:text-[12px]">
          {product.name}
        </h3>
        <p className="mt-1 font-display text-[15px] italic text-muted sm:text-[16px]">{product.tagline}</p>
        <p className="mt-1.5 text-[11px] uppercase tracking-[0.2em] text-ink/80">From {formatPeso(startingPrice(product))}</p>
      </div>
    </Link>
  );
}
