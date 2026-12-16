import { findAddon, findFlowerAddon, findProduct, parseFlowerAddonKey, type OptionDef, type Product } from './catalog.js';

export type QuantityMap = Record<string, number>;
export type SelectionValue = string | QuantityMap;
export type Selections = Record<string, SelectionValue>;

export interface ConfigError {
  optionId: string;
  message: string;
}

export interface LineDetail {
  label: string;
  value: string;
}

export interface PricedConfiguration {
  ok: boolean;
  errors: ConfigError[];
  unitPrice: number;
  details: LineDetail[];
}

export const MAX_BOUQUETS_PER_LINE = 10;
export const MAX_LINES_PER_ORDER = 8;

function asQuantityMap(value: SelectionValue | undefined): QuantityMap {
  if (!value || typeof value !== 'object') return {};
  const out: QuantityMap = {};
  for (const [key, raw] of Object.entries(value)) {
    const qty = Number(raw);
    if (Number.isInteger(qty) && qty > 0) out[key] = qty;
  }
  return out;
}

function sumQuantities(map: QuantityMap): number {
  return Object.values(map).reduce((total, qty) => total + qty, 0);
}

/** Sensible starting point for a product form: valid out of the box. */
export function defaultSelections(product: Product): Selections {
  const selections: Selections = {};
  for (const option of product.options) {
    if (option.kind === 'pills') {
      const preferred = option.role === 'stems' ? option.choices[1] ?? option.choices[0] : option.choices[0];
      selections[option.id] = preferred.value;
    } else if (option.kind === 'swatches') {
      selections[option.id] = option.choices[0].value;
    } else if (option.kind === 'addons' || option.kind === 'flowers') {
      selections[option.id] = {};
    }
  }
  for (const option of product.options) {
    if (option.kind === 'quantities') {
      const target = Number(selections[option.mustEqualOption]) || 0;
      selections[option.id] = { [option.choices[0].value]: target };
    }
  }
  return selections;
}

/** Target number of stems for a quantities option, or 0 when unknown. */
export function quantityTarget(option: Extract<OptionDef, { kind: 'quantities' }>, selections: Selections): number {
  const raw = selections[option.mustEqualOption];
  const target = Number(raw);
  return Number.isInteger(target) && target > 0 ? target : 0;
}

export function quantityTotal(value: SelectionValue | undefined): number {
  return sumQuantities(asQuantityMap(value));
}

/**
 * Validates a configuration and prices it. Used by the product form (live
 * feedback) and by the API (authoritative price — the browser's number is
 * never trusted).
 */
export function priceConfiguration(product: Product, selections: Selections): PricedConfiguration {
  const errors: ConfigError[] = [];
  const details: LineDetail[] = [];
  let unitPrice = 0;

  for (const option of product.options) {
    const value = selections[option.id];

    if (option.kind === 'pills') {
      const choice = option.choices.find((entry) => entry.value === value);
      if (!choice) {
        errors.push({ optionId: option.id, message: `Choose ${option.label.toLowerCase()}.` });
        continue;
      }
      unitPrice += (choice.price ?? 0) + (choice.surcharge ?? 0);
      details.push({ label: option.label, value: choice.label });
    }

    if (option.kind === 'swatches') {
      const choice = option.choices.find((entry) => entry.value === value);
      if (!choice) {
        errors.push({ optionId: option.id, message: `Choose a ${option.label.toLowerCase()}.` });
        continue;
      }
      unitPrice += choice.surcharge ?? 0;
      details.push({ label: option.label, value: choice.label });
    }

    if (option.kind === 'quantities') {
      const map = asQuantityMap(value);
      const unknown = Object.keys(map).filter((key) => !option.choices.some((choice) => choice.value === key));
      if (unknown.length > 0) {
        errors.push({ optionId: option.id, message: 'One of the chosen colours is not available.' });
        continue;
      }
      const target = quantityTarget(option, selections);
      const total = sumQuantities(map);
      if (target > 0 && total !== target) {
        const diff = target - total;
        errors.push({
          optionId: option.id,
          message:
            diff > 0
              ? `Add ${diff} more stem${diff === 1 ? '' : 's'} — your colours must add up to ${target}.`
              : `Remove ${-diff} stem${diff === -1 ? '' : 's'} — your colours must add up to ${target}.`,
        });
        continue;
      }
      const summary = option.choices
        .filter((choice) => map[choice.value])
        .map((choice) => `${map[choice.value]} ${choice.label}`)
        .join(', ');
      details.push({ label: option.label, value: summary });
    }

    if (option.kind === 'flowers') {
      const map = asQuantityMap(value);
      const byFlower = new Map<string, { colors: Set<string>; stems: number }>();
      let problem = '';
      for (const [key, qty] of Object.entries(map)) {
        const { flowerId, color } = parseFlowerAddonKey(key);
        const flower = option.flowerIds.includes(flowerId) ? findFlowerAddon(flowerId) : undefined;
        const colorOk = flower && (flower.colors.length === 0 ? color === '' : flower.colors.some((entry) => entry.value === color));
        if (!flower || !colorOk) {
          problem = 'One of the added flowers is no longer available.';
          break;
        }
        const entry = byFlower.get(flowerId) ?? { colors: new Set<string>(), stems: 0 };
        entry.colors.add(color);
        entry.stems += qty;
        byFlower.set(flowerId, entry);
      }
      if (!problem) {
        for (const [flowerId, entry] of byFlower) {
          const flower = findFlowerAddon(flowerId)!;
          if (entry.colors.size > 1) problem = `${flower.name}: one colour only, please.`;
          else if (entry.stems > flower.maxStems) problem = `${flower.name}: up to ${flower.maxStems} stems.`;
          if (problem) break;
        }
      }
      if (problem) {
        errors.push({ optionId: option.id, message: problem });
        continue;
      }
      const parts: string[] = [];
      for (const flowerId of option.flowerIds) {
        const entry = byFlower.get(flowerId);
        if (!entry) continue;
        const flower = findFlowerAddon(flowerId)!;
        const color = flower.colors.find((choice) => entry.colors.has(choice.value));
        unitPrice += flower.pricePerStem * entry.stems;
        parts.push(`${entry.stems} ${color ? `${color.label} ` : ''}${flower.name}`);
      }
      if (parts.length > 0) details.push({ label: 'Added flowers', value: parts.join(', ') });
    }

    if (option.kind === 'addons') {
      const map = asQuantityMap(value);
      const parts: string[] = [];
      for (const [addonId, qty] of Object.entries(map)) {
        const addon = option.addonIds.includes(addonId) ? findAddon(addonId) : undefined;
        if (!addon) {
          errors.push({ optionId: option.id, message: 'One of the extras is no longer available.' });
          continue;
        }
        if (qty > addon.maxQty) {
          errors.push({ optionId: option.id, message: `${addon.name}: up to ${addon.maxQty} per bouquet.` });
          continue;
        }
        unitPrice += addon.price * qty;
        parts.push(`${addon.name} × ${qty}`);
      }
      if (parts.length > 0) details.push({ label: 'Extras', value: parts.join(', ') });
    }
  }

  return { ok: errors.length === 0, errors, unitPrice, details };
}

/** Lowest possible price for a product — used for "From ₱…" labels. */
export function startingPrice(product: Product): number {
  let total = 0;
  for (const option of product.options) {
    if (option.kind === 'pills') {
      const prices = option.choices.map((choice) => (choice.price ?? 0) + (choice.surcharge ?? 0));
      total += Math.min(...prices);
    }
  }
  return total;
}

/* ── Bag lines (what the browser sends) → priced order lines (what we store) ── */

export interface BagLineInput {
  productSlug: string;
  quantity: number;
  selections: Selections;
}

export interface OrderLine {
  product_slug: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  line_total: number;
  details: LineDetail[];
  selections: Selections;
}

export interface PricedBag {
  ok: boolean;
  error?: string;
  lines: OrderLine[];
  subtotal: number;
}

export function priceBag(input: unknown): PricedBag {
  if (!Array.isArray(input) || input.length === 0) {
    return { ok: false, error: 'Your bag is empty.', lines: [], subtotal: 0 };
  }
  if (input.length > MAX_LINES_PER_ORDER) {
    return { ok: false, error: `Up to ${MAX_LINES_PER_ORDER} bouquets per order, please.`, lines: [], subtotal: 0 };
  }

  const lines: OrderLine[] = [];
  for (const raw of input as BagLineInput[]) {
    const product = findProduct(raw?.productSlug);
    if (!product) {
      return { ok: false, error: 'A bouquet in your bag is no longer available.', lines: [], subtotal: 0 };
    }
    const quantity = Number(raw.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_BOUQUETS_PER_LINE) {
      return { ok: false, error: `Quantity must be between 1 and ${MAX_BOUQUETS_PER_LINE}.`, lines: [], subtotal: 0 };
    }
    const selections = sanitizeSelections(raw.selections);
    const priced = priceConfiguration(product, selections);
    if (!priced.ok) {
      return { ok: false, error: `${product.name}: ${priced.errors[0].message}`, lines: [], subtotal: 0 };
    }
    lines.push({
      product_slug: product.slug,
      product_name: product.name,
      quantity,
      unit_price: priced.unitPrice,
      line_total: priced.unitPrice * quantity,
      details: priced.details,
      selections,
    });
  }

  const subtotal = lines.reduce((total, line) => total + line.line_total, 0);
  return { ok: true, lines, subtotal };
}

function sanitizeSelections(raw: unknown): Selections {
  if (!raw || typeof raw !== 'object') return {};
  const out: Selections = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (key.length > 40) continue;
    if (typeof value === 'string') {
      out[key] = value.slice(0, 60);
    } else if (value && typeof value === 'object') {
      out[key] = asQuantityMap(value as QuantityMap);
    }
  }
  return out;
}

export function computeDownpayment(total: number, percent: number): number {
  if (total <= 0) return 0;
  const pct = Math.min(100, Math.max(1, percent));
  return Math.ceil((total * pct) / 100);
}
