/**
 * Limited bouquets and add-on stock for the event.
 *
 * One production house makes every order, so each limit is a single total shared by
 * all branches for the whole event. Admins set the numbers in the back office
 * (Online orders → Settings); they are stored in settings.stockLimits.
 *
 * Keys:
 *   product:<slug>                    the whole bouquet (every option)
 *   product:<slug>@<optionId>=<value> one choice, e.g. 6 stems or Arrangement 1
 *   flower:<flowerId>                 add-on flower stems, all colours together
 *   addon:<addonId>                   add-on items (chocolates, bears, ...)
 *
 * A slot is used as soon as an order is placed and given back when the order is
 * cancelled or expires unpaid.
 */
import { ADDONS, FLOWER_ADDONS, PRODUCTS, findAddon, findFlowerAddon, findProduct, parseFlowerAddonKey } from './catalog.js';
import type { Selections } from './pricing.js';

export type StockUsage = Record<string, number>;
export type StockLimits = Record<string, number>;

/** Order statuses that hold stock. */
export const STOCK_HOLDING_STATUSES = ['pending', 'confirmed', 'payment_submitted', 'paid'] as const;

export interface StockItem {
  key: string;
  label: string;
  group: 'bouquet' | 'addon';
  unit: 'orders' | 'stems' | 'pcs';
}

export interface StockLine {
  product_slug: string;
  quantity: number;
  selections: Selections;
}

export const productStockKey = (slug: string) => `product:${slug}`;
export const choiceStockKey = (slug: string, optionId: string, value: string) => `product:${slug}@${optionId}=${value}`;
export const flowerStockKey = (flowerId: string) => `flower:${flowerId}`;
export const addonStockKey = (addonId: string) => `addon:${addonId}`;

/** Everything an admin can put a limit on, in display order. */
export function stockItems(): StockItem[] {
  const items: StockItem[] = [];
  for (const product of PRODUCTS) {
    items.push({ key: productStockKey(product.slug), label: `${product.name} (any option)`, group: 'bouquet', unit: 'orders' });
    for (const option of product.options) {
      if (option.kind !== 'pills') continue;
      for (const choice of option.choices) {
        const choiceLabel = option.role === 'stems' ? `${choice.value} stems` : choice.label;
        items.push({
          key: choiceStockKey(product.slug, option.id, choice.value),
          label: `${product.name} · ${choiceLabel}`,
          group: 'bouquet',
          unit: 'orders',
        });
      }
    }
  }
  for (const flower of FLOWER_ADDONS) {
    items.push({ key: flowerStockKey(flower.id), label: `${flower.name} (add-on stems)`, group: 'addon', unit: 'stems' });
  }
  for (const addon of ADDONS) {
    items.push({ key: addonStockKey(addon.id), label: addon.name, group: 'addon', unit: 'pcs' });
  }
  return items;
}

export function stockLabel(key: string): string {
  return stockItems().find((item) => item.key === key)?.label ?? key;
}

function add(usage: StockUsage, key: string, amount: number) {
  if (amount > 0) usage[key] = (usage[key] ?? 0) + amount;
}

/** How much stock these order lines use. */
export function usageOfLines(lines: StockLine[]): StockUsage {
  const usage: StockUsage = {};
  for (const line of lines) {
    const product = findProduct(line.product_slug);
    if (!product) continue;
    const quantity = Math.max(0, Math.floor(Number(line.quantity) || 0));
    if (quantity === 0) continue;
    add(usage, productStockKey(product.slug), quantity);

    for (const option of product.options) {
      const value = line.selections?.[option.id];
      if (option.kind === 'pills' && typeof value === 'string') {
        add(usage, choiceStockKey(product.slug, option.id, value), quantity);
      } else if (option.kind === 'flowers' && value && typeof value === 'object') {
        for (const [key, stems] of Object.entries(value)) {
          const { flowerId } = parseFlowerAddonKey(key);
          if (findFlowerAddon(flowerId)) add(usage, flowerStockKey(flowerId), Number(stems) * quantity);
        }
      } else if (option.kind === 'addons' && value && typeof value === 'object') {
        for (const [addonId, qty] of Object.entries(value)) {
          if (findAddon(addonId)) add(usage, addonStockKey(addonId), Number(qty) * quantity);
        }
      }
    }
  }
  return usage;
}

export function mergeUsage(...parts: StockUsage[]): StockUsage {
  const total: StockUsage = {};
  for (const part of parts) for (const [key, amount] of Object.entries(part)) add(total, key, amount);
  return total;
}

function limitFor(limits: StockLimits | undefined, key: string): number | null {
  const value = limits?.[key];
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.floor(value) : null;
}

/** Left for this key, or null when there is no limit. Never below 0. */
export function remainingStock(limits: StockLimits | undefined, usage: StockUsage, key: string): number | null {
  const limit = limitFor(limits, key);
  if (limit === null) return null;
  return Math.max(0, limit - (usage[key] ?? 0));
}

export function isSoldOut(limits: StockLimits | undefined, usage: StockUsage, key: string): boolean {
  return remainingStock(limits, usage, key) === 0;
}

/**
 * Checks that these lines fit in what is left. Returns a customer-facing message for
 * the first item that does not fit, or null when everything fits.
 */
export function checkStock(lines: StockLine[], limits: StockLimits | undefined, usage: StockUsage): string | null {
  const wanted = usageOfLines(lines);
  for (const [key, amount] of Object.entries(wanted)) {
    const left = remainingStock(limits, usage, key);
    if (left === null || amount <= left) continue;
    const item = stockItems().find((entry) => entry.key === key);
    const label = (item?.label ?? key).replace(' (any option)', '').replace(' (add-on stems)', '');
    if (left === 0) return `Sorry, ${label} is sold out. Please choose another option.`;
    return item?.unit === 'stems'
      ? `Sorry, only ${left} ${left === 1 ? 'stem' : 'stems'} of ${label} left as an add-on.`
      : `Sorry, only ${left} left of ${label}. Please lower the number or choose another option.`;
  }
  return null;
}

/** A product is sold out when its own limit is used up, or every choice of one of its options is. */
export function isProductSoldOut(slug: string, limits: StockLimits | undefined, usage: StockUsage): boolean {
  const product = findProduct(slug);
  if (!product) return false;
  if (isSoldOut(limits, usage, productStockKey(slug))) return true;
  return product.options.some(
    (option) =>
      option.kind === 'pills' &&
      option.choices.length > 0 &&
      option.choices.every((choice) => isSoldOut(limits, usage, choiceStockKey(slug, option.id, choice.value))),
  );
}
