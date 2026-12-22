import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AlertCircle, Check, ChevronDown, X } from 'lucide-react';
import {
  findAddon,
  findFlowerAddon,
  findProduct,
  flowerAddonKey,
  parseFlowerAddonKey,
  PRODUCTS,
  type OptionDef,
  type Product,
} from '../../shared/catalog';
import { formatPeso } from '../../shared/orders';
import TermsContent from '../components/TermsContent';
import {
  defaultSelections,
  priceConfiguration,
  quantityTarget,
  quantityTotal,
  type LineDetail,
  type QuantityMap,
  type Selections,
} from '../../shared/pricing';
import AddonArt from '../components/AddonArt';
import BouquetArt, { BloomIcon, type ExtraBloom } from '../components/BouquetArt';
import { Sparkle } from '../components/Brand';
import ProductCard, { TONE_CLASS } from '../components/ProductCard';
import Stepper from '../components/Stepper';
import { artFor, photoFor } from '../lib/art-model';
import { useBag } from '../lib/bag';
import { useShop } from '../lib/shop';
import {
  addonStockKey,
  checkStock,
  choiceStockKey,
  flowerStockKey,
  mergeUsage,
  productStockKey,
  remainingStock,
  usageOfLines,
} from '../../shared/stock';
import { useStickyBarSpace } from '../lib/sticky-bar';
import NotFound from './NotFound';

type QuantitiesOption = Extract<OptionDef, { kind: 'quantities' }>;

/** How many are left for a stock key, or null when there is no limit. */
type LeftFn = (key: string) => number | null;
const noLimit: LeftFn = () => null;
/** Show "Only N left" once stock gets this low. */
const LOW_STOCK_NOTE = 5;

function stockNote(left: number | null): string | null {
  if (left === null) return null;
  if (left === 0) return 'Sold out';
  return left <= LOW_STOCK_NOTE ? `Only ${left} left` : null;
}

function OptionHeading({ label, value, help }: { label: string; value?: string; help?: string }) {
  return (
    <div className="mb-4">
      <div className="flex items-baseline justify-between gap-4">
        <h3 className="opt-step text-[11px] font-bold uppercase tracking-[0.24em] text-ink">{label}</h3>
        {value ? <span className="font-display text-[17px] italic text-maroon">{value}</span> : null}
      </div>
      {help ? <p className="mt-1.5 text-[13px] leading-5 text-muted">{help}</p> : null}
    </div>
  );
}

/** Fixed florist arrangements: picture cards (real photo when supplied, else the drawing). */
function ArrangementOption({
  option,
  value,
  onChange,
  art,
  wrapper,
  slug,
  left = noLimit,
}: {
  option: Extract<OptionDef, { kind: 'pills' }>;
  value: string;
  onChange: (value: string) => void;
  art: Product['art'];
  wrapper?: string;
  slug: string;
  left?: LeftFn;
}) {
  const selected = option.choices.find((choice) => choice.value === value);
  return (
    <div>
      <OptionHeading label={option.label} value={selected?.label} help={option.help} />
      <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label={option.label}>
        {option.choices.map((choice) => {
          const active = choice.value === value;
          const remaining = left(choiceStockKey(slug, option.id, choice.value));
          const soldOut = remaining === 0;
          const note = stockNote(remaining);
          return (
            <button
              key={choice.value}
              type="button"
              role="radio"
              aria-checked={active}
              aria-disabled={soldOut}
              disabled={soldOut && !active}
              onClick={() => onChange(choice.value)}
              className={`flex flex-col border bg-white text-left transition duration-300 ${
                soldOut ? 'cursor-not-allowed opacity-50' : ''
              } ${
                active ? 'border-maroon shadow-[0_10px_24px_-14px_rgba(95,15,22,0.9)] ring-1 ring-maroon' : 'border-line hover:border-maroon/50'
              }`}
            >
              <span className="relative block aspect-square overflow-hidden bg-tone-sage">
                {choice.photo ? (
                  <img src={choice.photo} alt={choice.label} className="h-full w-full object-cover" loading="lazy" />
                ) : (
                  <BouquetArt art={art} colors={choice.artColors ?? []} wrapper={wrapper} className="absolute inset-0 m-auto h-[92%] w-[92%]" />
                )}
                {active ? (
                  <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-maroon text-cream">
                    <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                  </span>
                ) : null}
              </span>
              <span className="px-3 py-2.5">
                <span className={`block text-[12px] font-bold uppercase tracking-[0.14em] ${active ? 'text-maroon' : 'text-ink'}`}>{choice.label}</span>
                {choice.note ? <span className="mt-0.5 block text-[12px] text-muted">{choice.note}</span> : null}
                {choice.price ? <span className="mt-1 block text-[12px] tabular-nums text-muted">{formatPeso(choice.price)}</span> : null}
                {note ? (
                  <span className={`mt-1 block text-[10px] font-bold uppercase tracking-[0.16em] ${soldOut ? 'text-danger' : 'text-gold'}`}>
                    {note}
                  </span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function PillsOption({
  option,
  value,
  onChange,
  art,
  wrapper,
  slug,
  left = noLimit,
}: {
  option: Extract<OptionDef, { kind: 'pills' }>;
  value: string;
  onChange: (value: string) => void;
  art: Product['art'];
  wrapper?: string;
  slug: string;
  left?: LeftFn;
}) {
  const isStems = option.role === 'stems';
  const selected = option.choices.find((choice) => choice.value === value);
  if (option.role === 'arrangement') {
    return <ArrangementOption option={option} art={art} wrapper={wrapper} value={value} onChange={onChange} slug={slug} left={left} />;
  }
  return (
    <div>
      <OptionHeading label={option.label} value={selected?.label} help={option.help} />
      <div className={`grid gap-2 ${isStems ? 'grid-cols-4' : option.choices.length > 3 ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-3'}`} role="radiogroup" aria-label={option.label}>
        {option.choices.map((choice) => {
          const active = choice.value === value;
          const remaining = left(choiceStockKey(slug, option.id, choice.value));
          const soldOut = remaining === 0;
          const note = stockNote(remaining);
          return (
            <button
              key={choice.value}
              type="button"
              role="radio"
              aria-checked={active}
              aria-disabled={soldOut}
              disabled={soldOut && !active}
              onClick={() => onChange(choice.value)}
              className={`relative flex min-h-[64px] flex-col items-center justify-center border px-2 py-3 text-center transition duration-300 ${
                soldOut ? 'cursor-not-allowed opacity-50' : ''
              } ${
                active ? 'border-maroon bg-maroon text-cream shadow-[0_10px_24px_-14px_rgba(95,15,22,0.9)]' : 'border-line bg-white text-ink hover:border-maroon/50'
              }`}
            >
              {isStems ? (
                <>
                  <span className="font-display text-[28px] leading-none">{choice.value}</span>
                  <span className={`mt-1 text-[9px] font-bold uppercase tracking-[0.2em] ${active ? 'text-cream/75' : 'text-muted'}`}>stems</span>
                </>
              ) : (
                <>
                  <span className="text-[12px] font-bold uppercase tracking-[0.14em]">{choice.label}</span>
                  {option.role === 'theme' && choice.artColors ? (
                    <span className="mt-2 flex justify-center gap-1" aria-hidden="true">
                      {choice.artColors.map((hex, index) => (
                        <span key={`${hex}-${index}`} className="h-3.5 w-3.5 rounded-full ring-1 ring-black/10" style={{ background: hex }} />
                      ))}
                    </span>
                  ) : null}
                  {choice.note ? <span className={`mt-1 text-[11px] ${active ? 'text-cream/75' : 'text-muted'}`}>{choice.note}</span> : null}
                </>
              )}
              {choice.price ? (
                <span className={`mt-1.5 text-[11px] tabular-nums ${active ? 'text-cream/85' : 'text-muted'}`}>{formatPeso(choice.price)}</span>
              ) : null}
              {note ? (
                <span
                  className={`mt-1 text-[9px] font-bold uppercase tracking-[0.12em] ${
                    active ? 'text-cream' : soldOut ? 'text-danger' : 'text-gold'
                  }`}
                >
                  {note}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function SwatchesOption({
  option,
  value,
  onChange,
}: {
  option: Extract<OptionDef, { kind: 'swatches' }>;
  value: string;
  onChange: (value: string) => void;
}) {
  const selected = option.choices.find((choice) => choice.value === value);
  return (
    <div>
      <OptionHeading label={option.label} value={selected?.label} help={option.help} />
      <div className="-mx-1 flex flex-wrap gap-x-2 gap-y-3" role="radiogroup" aria-label={option.label}>
        {option.choices.map((choice) => {
          const active = choice.value === value;
          return (
            <button
              key={choice.value}
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={choice.label}
              onClick={() => onChange(choice.value)}
              className="group flex w-[58px] flex-col items-center gap-1.5 px-1"
            >
              <span
                className={`relative flex h-11 w-11 items-center justify-center overflow-hidden rounded-full transition duration-300 ${
                  active ? 'ring-2 ring-maroon ring-offset-[3px] ring-offset-ivory' : 'ring-1 ring-line group-hover:ring-maroon/40'
                }`}
                style={{ background: choice.hex }}
              >
                {choice.photo ? <img src={choice.photo} alt="" className="absolute inset-0 h-full w-full object-cover" loading="lazy" /> : null}
                {active ? (
                  choice.photo ? (
                    <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-white/85">
                      <Check className="h-3.5 w-3.5 text-maroon" strokeWidth={2.6} />
                    </span>
                  ) : (
                    <Check className="h-4 w-4" style={{ color: ['noir', 'maroon', 'charcoal'].includes(choice.value) ? '#fbf6ee' : '#8d1a21' }} strokeWidth={2.4} />
                  )
                ) : null}
              </span>
              <span className={`text-[10px] uppercase tracking-[0.12em] ${active ? 'font-bold text-maroon' : 'text-muted'}`}>{choice.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function QuantitiesOptionView({
  option,
  selections,
  onChange,
  error,
}: {
  option: QuantitiesOption;
  selections: Selections;
  onChange: (value: QuantityMap) => void;
  error?: string;
}) {
  const map = (selections[option.id] ?? {}) as QuantityMap;
  const target = quantityTarget(option, selections);
  const total = quantityTotal(map);
  const complete = total === target;
  const over = total > target;
  const percent = target > 0 ? Math.min(100, (total / target) * 100) : 0;

  return (
    <div>
      <OptionHeading label={option.label} help={option.help} />
      <div className="mb-3 flex items-center gap-3">
        <div className="h-[3px] flex-1 overflow-hidden bg-line">
          <div
            className={`h-full transition-all duration-500 ${over ? 'bg-danger' : complete ? 'bg-success' : 'bg-maroon'}`}
            style={{ width: `${percent}%` }}
          />
        </div>
        <span className={`shrink-0 font-display text-[18px] tabular-nums ${over ? 'text-danger' : complete ? 'text-success' : 'text-ink'}`}>
          {total} <span className="text-muted">/ {target}</span>
        </span>
      </div>
      <ul className="divide-y divide-line border-y border-line">
        {option.choices.map((choice) => {
          const qty = map[choice.value] ?? 0;
          return (
            <li key={choice.value} className="flex items-center justify-between gap-3 py-2.5">
              <span className="flex items-center gap-3">
                <span className="h-7 w-7 rounded-full ring-1 ring-black/10" style={{ background: choice.hex }} />
                <span className="text-[14px] text-ink">{choice.label}</span>
              </span>
              <Stepper
                size="sm"
                label={`${choice.label} stems`}
                value={qty}
                max={target}
                disableIncrement={total >= target}
                onChange={(next) => onChange({ ...map, [choice.value]: next })}
              />
            </li>
          );
        })}
      </ul>
      {error ? (
        <p className="field-error" role="alert">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.8} />
          {error}
        </p>
      ) : complete ? (
        <p className="mt-2 flex items-center gap-1.5 text-[13px] text-success">
          <Check className="h-4 w-4" strokeWidth={2} /> Perfect — all {target} stems chosen.
        </p>
      ) : null}
    </div>
  );
}

/** "Add more flowers": extra stems, one colour per flower type, each with its own stem limit. */
function FlowersOption({
  option,
  value,
  error,
  onChange,
  left = noLimit,
}: {
  option: Extract<OptionDef, { kind: 'flowers' }>;
  value: QuantityMap;
  error?: string;
  onChange: (value: QuantityMap) => void;
  left?: LeftFn;
}) {
  // Current stems and colour per flower type, read from the stored "flower:colour" keys.
  const current = (flowerId: string) => {
    for (const [key, qty] of Object.entries(value)) {
      const parsed = parseFlowerAddonKey(key);
      if (parsed.flowerId === flowerId && qty > 0) return { color: parsed.color, qty };
    }
    return undefined;
  };
  const [picked, setPicked] = useState<Record<string, string>>({});

  function write(flowerId: string, color: string, qty: number) {
    const next: QuantityMap = {};
    for (const [key, stems] of Object.entries(value)) {
      if (parseFlowerAddonKey(key).flowerId !== flowerId) next[key] = stems;
    }
    if (qty > 0) next[flowerAddonKey(flowerId, color)] = qty;
    onChange(next);
  }

  const added = option.flowerIds.reduce((sum, id) => sum + (current(id)?.qty ?? 0), 0);

  return (
    <div>
      <OptionHeading label={option.label} value={added > 0 ? `${added} added` : 'Optional'} help={option.help} />
      <div className="space-y-3">
        {option.flowerIds.map((flowerId) => {
          const flower = findFlowerAddon(flowerId);
          if (!flower) return null;
          const now = current(flowerId);
          const color = now?.color ?? picked[flowerId] ?? flower.colors[0]?.value ?? '';
          const choice = flower.colors.find((entry) => entry.value === color);
          const qty = now?.qty ?? 0;
          const remaining = left(flowerStockKey(flowerId));
          const max = remaining === null ? flower.maxStems : Math.min(flower.maxStems, remaining);
          const note = remaining === null ? null : stockNote(remaining);
          return (
            <div key={flowerId} className={`border bg-white p-3.5 transition ${qty > 0 ? 'border-maroon' : 'border-line'} ${max === 0 ? 'opacity-60' : ''}`}>
              <div className="flex items-center gap-3">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-paper">
                  {flower.photo ? (
                    <img src={flower.photo} alt="" className="h-full w-full object-cover" loading="lazy" />
                  ) : (
                    <BloomIcon kind={flower.bloom} color={choice?.hex ?? flower.naturalHex ?? '#E9DFD4'} color2={choice?.hex2} className="h-12 w-12" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-[20px] leading-tight text-ink">{flower.name}</p>
                  <p className="text-[12px] text-muted">
                    +{formatPeso(flower.pricePerStem)} / stem · up to {flower.maxStems}
                  </p>
                  {note ? (
                    <p className={`mt-0.5 text-[10px] font-bold uppercase tracking-[0.14em] ${max === 0 ? 'text-danger' : 'text-gold'}`}>{note}</p>
                  ) : null}
                </div>
                <Stepper size="sm" label={flower.name} value={qty} max={max} onChange={(next) => write(flowerId, color, next)} />
              </div>
              {flower.colors.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-1.5" role="radiogroup" aria-label={`${flower.name} colour`}>
                  {flower.colors.map((entry) => {
                    const active = entry.value === color;
                    return (
                      <button
                        key={entry.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => {
                          setPicked((prev) => ({ ...prev, [flowerId]: entry.value }));
                          if (qty > 0) write(flowerId, entry.value, qty);
                        }}
                        className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] transition ${
                          active ? 'border-maroon bg-maroon/5 font-bold text-maroon' : 'border-line text-ink/80 hover:border-maroon/40'
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full ring-1 ring-black/10"
                          style={{ background: entry.hex2 ? `linear-gradient(135deg, ${entry.hex} 50%, ${entry.hex2} 50%)` : entry.hex }}
                        />
                        {entry.label}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
      {error ? (
        <p className="field-error" role="alert">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.8} />
          {error}
        </p>
      ) : null}
    </div>
  );
}

function AddonsOption({
  option,
  value,
  onChange,
  error,
  left = noLimit,
}: {
  option: Extract<OptionDef, { kind: 'addons' }>;
  value: QuantityMap;
  onChange: (value: QuantityMap) => void;
  error?: string;
  left?: LeftFn;
}) {
  const chosen = Object.values(value).reduce((sum, qty) => sum + qty, 0);
  return (
    <div>
      <OptionHeading label={option.label} value={chosen ? `${chosen} added` : undefined} help={option.help} />
      <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0">
        {option.addonIds.map((id) => {
          const addon = findAddon(id);
          if (!addon) return null;
          const qty = value[id] ?? 0;
          const remaining = left(addonStockKey(id));
          const max = remaining === null ? addon.maxQty : Math.min(addon.maxQty, remaining);
          const note = remaining === null ? null : stockNote(remaining);
          return (
            <div
              key={id}
              className={`flex w-[210px] shrink-0 snap-start flex-col border bg-white transition sm:w-auto ${qty > 0 ? 'border-maroon' : 'border-line'}`}
            >
              <div className="relative flex aspect-[4/3] items-center justify-center bg-paper">
                {addon.photo ? (
                  <img src={addon.photo} alt={addon.name} className="h-full w-full object-cover" loading="lazy" />
                ) : (
                  <AddonArt art={addon.art} className="h-[70%] w-[70%]" />
                )}
                {qty > 0 ? (
                  <span className="absolute right-2 top-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-maroon px-1.5 text-[11px] font-bold text-cream">{qty}</span>
                ) : null}
              </div>
              <div className="flex flex-1 flex-col p-3.5">
                <p className="font-display text-[19px] leading-tight text-ink">{addon.name}</p>
                {note ? (
                  <p className={`mt-0.5 text-[10px] font-bold uppercase tracking-[0.14em] ${max === 0 ? 'text-danger' : 'text-gold'}`}>{note}</p>
                ) : null}
                <p className="mt-1 flex-1 text-[12px] leading-5 text-muted">{addon.description}</p>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-[13px] font-bold tabular-nums text-maroon">+{formatPeso(addon.price)}</span>
                  <Stepper size="sm" label={addon.name} value={qty} max={max} onChange={(next) => onChange({ ...value, [id]: next })} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {error ? (
        <p className="field-error" role="alert">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.8} />
          {error}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Phones only: once the big preview scrolls away, a small arched preview
 * slides into the "Add to bag" bar and redraws with every choice. Tapping it
 * opens a larger view with a summary of the choices so far.
 */
function FloatingPreview({
  product,
  colors,
  wrapper,
  extras,
  visible,
  details,
  price,
}: {
  product: Product;
  colors: string[];
  wrapper?: string;
  extras?: ExtraBloom[];
  visible: boolean;
  details: LineDetail[];
  price: number;
}) {
  const [open, setOpen] = useState(false);
  const [bump, setBump] = useState(false);
  const signature = `${colors.join(',')}|${wrapper ?? ''}|${(extras ?? []).map((extra) => extra.kind + extra.color).join(',')}`;
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setBump(true);
    const timer = setTimeout(() => setBump(false), 450);
    return () => clearTimeout(timer);
  }, [signature]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const art = (className: string) => <BouquetArt art={product.art} colors={colors} wrapper={wrapper} extras={extras} className={className} />;

  return (
    <>
      {/* Docked in the "Add to bag" bar so it never covers the options */}
      <div
        className={`relative shrink-0 self-end transition-[width,margin,opacity] duration-500 ease-[cubic-bezier(0.2,0.7,0.2,1)] ${
          visible ? 'mr-3 w-[60px] opacity-100' : 'mr-0 w-0 opacity-0'
        }`}
      >
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="See your bouquet preview"
          tabIndex={visible ? 0 : -1}
          className="absolute bottom-0 left-0 block w-[60px]"
        >
          <span
            className={`arch relative block h-[86px] w-[60px] overflow-hidden border-2 border-white shadow-[0_10px_24px_-10px_rgba(61,10,15,0.55)] ring-1 ring-gold/60 ${TONE_CLASS[product.tone]} ${
              bump ? 'animate-pop' : ''
            }`}
          >
            {visible ? art('absolute inset-0 m-auto h-[100%] w-[100%] translate-y-[4%]') : null}
          </span>
          <span className="absolute -top-2 left-1/2 -translate-x-1/2 whitespace-nowrap bg-maroon px-1.5 py-0.5 text-[7px] font-bold uppercase tracking-[0.18em] text-cream">
            Preview
          </span>
        </button>
      </div>

      {/* Enlarged view (portalled: the bar's blur would otherwise trap it) */}
      {createPortal(
      <div className={`fixed inset-0 z-[70] lg:hidden ${open ? '' : 'pointer-events-none'}`} aria-hidden={!open}>
        <div
          className={`absolute inset-0 bg-maroon-ink/60 transition-opacity duration-300 ${open ? 'opacity-100' : 'opacity-0'}`}
          onClick={() => setOpen(false)}
        />
        <div
          role="dialog"
          aria-label="Your bouquet preview"
          className={`safe-bottom absolute inset-x-0 bottom-0 max-h-[88vh] overflow-y-auto bg-ivory px-6 pt-5 transition-transform duration-400 ease-[cubic-bezier(0.2,0.7,0.2,1)] ${
            open ? 'translate-y-0' : 'translate-y-full'
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="eyebrow text-gold">Your bouquet so far</p>
            <button type="button" onClick={() => setOpen(false)} className="-mr-2 flex h-11 w-11 items-center justify-center text-maroon" aria-label="Close preview">
              <X className="h-5 w-5" strokeWidth={1.5} />
            </button>
          </div>
          <div className={`arch relative mx-auto mt-2 aspect-[4/5] w-[70%] max-w-[300px] overflow-hidden border border-white ${TONE_CLASS[product.tone]}`}>
            <div className="arch pointer-events-none absolute inset-[6px] z-10 border border-white/60" />
            {open ? art('absolute inset-0 m-auto h-[94%] w-[94%] translate-y-[4%]') : null}
          </div>
          <p className="mt-5 text-center font-display text-[28px] leading-none text-maroon">{product.name}</p>
          <p className="mt-2 text-center font-display text-[24px] tabular-nums text-ink">{formatPeso(price)}</p>
          {details.length ? (
            <dl className="mx-auto mt-5 max-w-sm divide-y divide-line border-y border-line text-[13px]">
              {details.map((detail) => (
                <div key={detail.label} className="flex justify-between gap-4 py-2.5">
                  <dt className="shrink-0 text-muted">{detail.label}</dt>
                  <dd className="text-right text-ink">{detail.value}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          <button type="button" onClick={() => setOpen(false)} className="btn-outline mb-4 mt-6 w-full">
            Keep choosing
          </button>
        </div>
      </div>,
        document.body,
      )}
    </>
  );
}

function ProductView({ product }: { product: Product }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const editId = params.get('edit');
  const { lines, add, update } = useBag();
  const editing = editId ? lines.find((line) => line.id === editId && line.productSlug === product.slug) : undefined;
  const { availability } = useShop();
  const stockLimits = availability.settings.stockLimits;
  // Stock taken by placed orders plus the other bouquets already in this bag.
  const takenElsewhere = useMemo(
    () =>
      mergeUsage(
        availability.usage ?? {},
        usageOfLines(
          lines
            .filter((line) => line.id !== editing?.id)
            .map((line) => ({ product_slug: line.productSlug, quantity: line.quantity, selections: line.selections })),
        ),
      ),
    [availability.usage, lines, editing?.id],
  );

  const [selections, setSelections] = useState<Selections>(() => editing?.selections ?? defaultSelections(product));
  // One bouquet per line (the client asked to drop the "how many" counter); edits keep the old count.
  const quantity = editing?.quantity ?? 1;
  const [showErrors, setShowErrors] = useState(false);
  const [full, setFull] = useState(false);
  const optionRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const visualRef = useRef<HTMLDivElement | null>(null);
  const [previewOffscreen, setPreviewOffscreen] = useState(false);
  useStickyBarSpace();

  useEffect(() => {
    const node = visualRef.current;
    if (!node || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(
      ([entry]) => setPreviewOffscreen(!entry.isIntersecting),
      { rootMargin: '-80px 0px 0px 0px', threshold: 0.15 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const priced = useMemo(() => priceConfiguration(product, selections), [product, selections]);
  const thisLine = useMemo(
    () => [{ product_slug: product.slug, quantity, selections }],
    [product.slug, quantity, selections],
  );
  // What is still available to this bouquet (placed orders and the rest of the bag already counted).
  const left: LeftFn = (key) => remainingStock(stockLimits, takenElsewhere, key);
  const stockError = checkStock(thisLine, stockLimits, takenElsewhere);
  const productSoldOut = remainingStock(stockLimits, takenElsewhere, productStockKey(product.slug)) === 0;

  // If the selected size or arrangement is sold out (e.g. the default), move to the first one still available.
  useEffect(() => {
    if (editing) return;
    setSelections((current) => {
      let next = current;
      for (const option of product.options) {
        if (option.kind !== 'pills') continue;
        const isOut = (value: string) =>
          remainingStock(stockLimits, takenElsewhere, choiceStockKey(product.slug, option.id, value)) === 0;
        const value = String(current[option.id] ?? '');
        if (!isOut(value)) continue;
        const open = option.choices.find((choice) => !isOut(choice.value));
        if (open) next = { ...next, [option.id]: open.value };
      }
      return next;
    });
  }, [editing, product, stockLimits, takenElsewhere]);
  const art = useMemo(() => artFor(product, selections), [product, selections]);
  const photo = photoFor(product, selections);
  const [showPhoto, setShowPhoto] = useState(false);
  const errorFor = (id: string) => (showErrors ? priced.errors.find((error) => error.optionId === id)?.message : undefined);

  useEffect(() => {
    document.title = `${product.name} — Papers & Petals`;
  }, [product.name]);

  function setValue(id: string, value: Selections[string]) {
    setSelections((current) => {
      const next = { ...current, [id]: value };
      // When the stem count changes and only one colour is in use, keep it in step.
      for (const option of product.options) {
        if (option.kind === 'quantities' && option.mustEqualOption === id) {
          const map = (current[option.id] ?? {}) as QuantityMap;
          const used = Object.entries(map).filter(([, qty]) => qty > 0);
          if (used.length === 1) next[option.id] = { [used[0][0]]: Number(value) || 0 };
        }
      }
      return next;
    });
  }

  function submit() {
    if (stockError) {
      setShowErrors(true);
      return;
    }
    if (!priced.ok) {
      setShowErrors(true);
      const first = priced.errors[0];
      optionRefs.current[first.optionId]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (editing) {
      update(editing.id, { selections, quantity });
      navigate('/bag');
      return;
    }
    const ok = add({ productSlug: product.slug, quantity, selections });
    if (!ok) setFull(true);
  }

  const related = PRODUCTS.filter((item) => item.slug !== product.slug).slice(0, 4);
  const lineTotal = priced.unitPrice * quantity;

  return (
    <>
      <div className="mx-auto max-w-6xl lg:grid lg:grid-cols-[1.1fr_1fr] lg:gap-14 lg:px-8 lg:py-12">
        {/* Visual */}
        <div ref={visualRef} className="lg:sticky lg:top-28 lg:self-start">
          <div className={`relative overflow-hidden px-10 pb-12 pt-8 sm:px-24 lg:px-12 lg:pb-14 lg:pt-12 ${TONE_CLASS[product.tone]}`}>
            <div className="wrap-paper pointer-events-none absolute inset-0 opacity-30" aria-hidden="true" />
            <div className="arch relative mx-auto aspect-[4/5] max-w-[360px] overflow-hidden border border-white/80 bg-white/20 lg:max-w-[420px]">
              <div className="arch pointer-events-none absolute inset-[6px] z-10 border border-white/60" aria-hidden="true" />
              {photo && showPhoto ? (
                <img src={photo} alt={`${product.name} — actual bouquet`} className="h-full w-full object-cover" />
              ) : (
                <BouquetArt
                  art={product.art}
                  colors={art.colors}
                  wrapper={art.wrapper}
                  extras={art.extras}
                  title={`${product.name} preview`}
                  className="absolute inset-0 m-auto h-[94%] w-[94%] translate-y-[4%]"
                />
              )}
              {product.badge ? (
                <span className="absolute left-1/2 top-[9%] z-10 -translate-x-1/2 whitespace-nowrap bg-maroon px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.24em] text-cream">
                  {product.badge}
                </span>
              ) : null}
            </div>
            {photo ? (
              <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 border border-maroon/30 bg-white/80 p-0.5 backdrop-blur-sm" role="tablist" aria-label="Bouquet view">
                {[
                  { id: false, label: 'Live preview' },
                  { id: true, label: 'Actual photo' },
                ].map((tab) => (
                  <button
                    key={tab.label}
                    type="button"
                    role="tab"
                    aria-selected={showPhoto === tab.id}
                    onClick={() => setShowPhoto(tab.id)}
                    className={`whitespace-nowrap px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.22em] transition ${
                      showPhoto === tab.id ? 'bg-maroon text-cream' : 'text-maroon/80'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            ) : (
              <span className="absolute bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap text-[9px] font-bold uppercase tracking-[0.28em] text-maroon/70">
                ✦ Live preview — changes as you choose ✦
              </span>
            )}
          </div>
        </div>

        {/* Details + form */}
        <div className="px-5 pb-16 pt-8 sm:px-8 lg:px-0 lg:pb-10 lg:pt-0">
          <nav className="text-[10px] uppercase tracking-[0.24em] text-muted" aria-label="Breadcrumb">
            <Link to="/#collection" className="hover:text-maroon">Collection</Link>
            <span className="mx-2 text-line">/</span>
            <span className="text-ink">{product.name}</span>
          </nav>
          <p className="mt-6 text-center font-display text-[16px] italic text-gold lg:text-left">
            No. {String(PRODUCTS.findIndex((item) => item.slug === product.slug) + 1).padStart(2, '0')}
          </p>
          <h1 className="mt-1 text-center font-display text-[42px] leading-[1] text-maroon lg:text-left lg:text-[52px]">
            {product.name}
          </h1>
          <p className="mt-3 text-center font-display text-[19px] italic text-muted lg:text-left">{product.tagline}</p>
          <p className="mt-4 text-center font-display text-[30px] leading-none tabular-nums text-ink lg:text-left">{formatPeso(priced.unitPrice)}</p>
          <div className="mt-6 flex items-center justify-center gap-3 text-gold lg:justify-start">
            <span className="h-px w-10 bg-current opacity-50" />
            <Sparkle className="h-2.5 w-2.5" />
            <span className="h-px w-10 bg-current opacity-50" />
          </div>
          <p className="mt-6 text-[15px] leading-7 text-ink/85">{product.description}</p>

          <div className="opt-steps mt-10 space-y-10">
            {product.options.map((option) => (
              <div key={option.id} ref={(node) => { optionRefs.current[option.id] = node; }} className="scroll-mt-28">
                {option.kind === 'pills' ? (
                  <PillsOption
                    option={option}
                    slug={product.slug}
                    left={left}
                    art={product.art}
                    wrapper={art.wrapper}
                    value={String(selections[option.id] ?? '')}
                    onChange={(value) => setValue(option.id, value)}
                  />
                ) : option.kind === 'swatches' ? (
                  <SwatchesOption option={option} value={String(selections[option.id] ?? '')} onChange={(value) => setValue(option.id, value)} />
                ) : option.kind === 'quantities' ? (
                  <QuantitiesOptionView option={option} selections={selections} error={errorFor(option.id)} onChange={(value) => setValue(option.id, value)} />
                ) : option.kind === 'flowers' ? (
                  <FlowersOption
                    option={option}
                    left={left}
                    value={(selections[option.id] ?? {}) as QuantityMap}
                    error={errorFor(option.id)}
                    onChange={(value) => setValue(option.id, value)}
                  />
                ) : (
                  <AddonsOption
                    option={option}
                    left={left}
                    value={(selections[option.id] ?? {}) as QuantityMap}
                    error={errorFor(option.id)}
                    onChange={(value) => setValue(option.id, value)}
                  />
                )}
              </div>
            ))}

          </div>

          <p className="mt-10 text-[11px] uppercase leading-5 tracking-[0.18em] text-maroon/80">
            * Flowers are seasonal and hand-arranged. Shades and blooms may vary slightly from the preview.
          </p>

          <details className="group mt-8 border-y border-line">
            <summary className="flex cursor-pointer list-none items-center justify-between py-4 text-[11px] font-bold uppercase tracking-[0.24em] text-ink [&::-webkit-details-marker]:hidden">
              Terms &amp; conditions
              <ChevronDown className="h-4 w-4 text-maroon transition group-open:rotate-180" strokeWidth={1.5} />
            </summary>
            <TermsContent className="pb-5" />
          </details>

          {/* Desktop add button */}
          <div className="mt-10 hidden lg:block">
            <AddButton
              onClick={submit}
              total={lineTotal}
              editing={Boolean(editing)}
              invalid={(showErrors && !priced.ok) || Boolean(stockError)}
              soldOut={productSoldOut}
            />
            {stockError && !productSoldOut ? <p className="field-error">{stockError}</p> : null}
            {full ? <p className="field-error">Your bag is full (8 bouquets). Check out first, then place a second order.</p> : null}
          </div>
        </div>
      </div>

      {/* Mobile sticky bar */}
      <div className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ivory/95 px-4 pt-3 backdrop-blur-md lg:hidden">
        {full ? <p className="mb-2 text-center text-[12px] text-danger">Your bag is full. Check out first, then place another order.</p> : null}
        {stockError && !productSoldOut ? <p className="mb-2 text-center text-[12px] text-danger">{stockError}</p> : null}
        {!stockError && showErrors && !priced.ok ? <p className="mb-2 text-center text-[12px] text-danger">{priced.errors[0].message}</p> : null}
        <div className="flex items-end">
          <FloatingPreview
            product={product}
            colors={art.colors}
            wrapper={art.wrapper}
            extras={art.extras}
            visible={previewOffscreen}
            details={priced.details}
            price={lineTotal}
          />
          <div className="min-w-0 flex-1">
            <AddButton
              onClick={submit}
              total={lineTotal}
              editing={Boolean(editing)}
              invalid={(showErrors && !priced.ok) || Boolean(stockError)}
              soldOut={productSoldOut}
            />
          </div>
        </div>
      </div>

      <section className="border-t border-line bg-paper px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <p className="eyebrow text-center text-gold">More from the collection</p>
          <h2 className="mt-3 text-center font-display text-[38px] leading-none text-maroon sm:text-[48px]">
            You may also <em>love</em>
          </h2>
          <div className="no-scrollbar -mx-4 mt-10 flex snap-x gap-4 overflow-x-auto px-4 lg:mx-0 lg:grid lg:grid-cols-4 lg:px-0">
            {related.map((item, index) => (
              <div key={item.slug} className="w-[62%] shrink-0 snap-start sm:w-[40%] lg:w-auto">
                <ProductCard product={item} index={index + 2} />
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

function AddButton({
  onClick,
  total,
  editing,
  invalid,
  soldOut,
}: {
  onClick: () => void;
  total: number;
  editing: boolean;
  invalid: boolean;
  soldOut?: boolean;
}) {
  if (soldOut) {
    return (
      <button type="button" disabled className="btn-primary w-full cursor-not-allowed opacity-60">
        Sold out
      </button>
    );
  }
  return (
    <button type="button" onClick={onClick} className={`btn-primary w-full ${invalid ? 'opacity-70' : ''}`}>
      {editing ? 'Update bouquet' : 'Add to bag'}
      <span className="opacity-60">·</span>
      <span className="tabular-nums">{formatPeso(total)}</span>
    </button>
  );
}

export default function ProductPage() {
  const { slug } = useParams();
  const product = findProduct(slug);
  if (!product) return <NotFound title="Bouquet not found" body="This bouquet may no longer be available this season." />;
  // key resets the form when moving between products
  return <ProductView key={product.slug} product={product} />;
}
