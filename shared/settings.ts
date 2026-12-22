/**
 * Event settings. These defaults are used until the back office saves its own
 * copy in `flower_online_settings` (admins can change caps, cutoff, downpayment
 * % and the payment window there without a deploy).
 *
 * ⚠ PLACEHOLDER: payment account names/numbers and QR images must come from the
 * client before launch.
 */
import type { StockLimits, StockUsage } from './stock.js';

export interface PaymentMethod {
  label: string;
  accountName: string;
  accountNumber: string;
  /** Path or URL of the QR image (e.g. /payment/gcash-dagupan.png). Empty = placeholder art. */
  qrImageUrl: string;
}

export interface ShopSettings {
  eventKey: string;
  eventName: string;
  eventTagline: string;
  orderingOpen: boolean;
  /** No new orders after this moment (ISO, Asia/Manila). */
  cutoffAt: string;
  /** Pickup / delivery dates customers can choose (YYYY-MM-DD). */
  fulfillmentDates: string[];
  /** Default max verified (paid) orders per branch per day. */
  dailyCap: number;
  /** Per-branch max per day, keyed by branch id. Missing = dailyCap. */
  branchCaps: Record<string, number>;
  /** Per branch+day overrides, keyed "branch-id|YYYY-MM-DD". */
  capOverrides: Record<string, number>;
  downpaymentPercent: number;
  paymentWindowHours: number;
  confirmTargetHours: number;
  deliveryWindow: string;
  pickupNote: string;
  /** Keyed by branch id; "*" is the fallback for every branch. */
  paymentMethods: Record<string, PaymentMethod[]>;
  /** Optional: left empty while the shop has no official email; customers message on Facebook/Instagram. */
  contactEmail: string;
  facebookUrl: string;
  instagramUrl: string;
  /** Limited bouquets and add-on stock, shared by all branches (see shared/stock.ts). Empty = no limits. */
  stockLimits: StockLimits;
}

export const DEFAULT_SETTINGS: ShopSettings = {
  eventKey: 'valentines-2027',
  eventName: "Valentine's Day 2027",
  eventTagline: 'Pre-order your bouquet — love, delivered in full bloom.',
  orderingOpen: true,
  cutoffAt: '2027-02-09T23:59:00+08:00',
  fulfillmentDates: ['2027-02-12', '2027-02-13', '2027-02-14'],
  dailyCap: 80,
  branchCaps: {},
  capOverrides: {},
  downpaymentPercent: 50,
  paymentWindowHours: 24,
  confirmTargetHours: 12,
  deliveryWindow: '7:00 AM – 4:00 PM',
  pickupNote: 'Pick up any time from 7 AM to 5 PM on your chosen date.',
  paymentMethods: {
    '*': [
      {
        label: 'GCash',
        accountName: 'PAPERS & PETALS (placeholder)',
        accountNumber: '0917 000 0000',
        qrImageUrl: '',
      },
    ],
  },
  contactEmail: '',
  facebookUrl: 'https://www.facebook.com/share/1BZWfZeYod/',
  instagramUrl: 'https://www.instagram.com/papersandpetalsph',
  stockLimits: {},
};

export function mergeSettings(stored: Partial<ShopSettings> | null | undefined): ShopSettings {
  return { ...DEFAULT_SETTINGS, ...(stored ?? {}) };
}

export function capFor(settings: ShopSettings, branchId: string, date: string): number {
  const override = settings.capOverrides?.[`${branchId}|${date}`];
  if (Number.isFinite(override)) return override;
  const branchCap = settings.branchCaps?.[branchId];
  return Number.isFinite(branchCap) ? branchCap : settings.dailyCap;
}

export function paymentMethodsFor(settings: ShopSettings, branchId: string): PaymentMethod[] {
  return settings.paymentMethods[branchId] ?? settings.paymentMethods['*'] ?? [];
}

export function isOrderingClosed(settings: ShopSettings, now: Date = new Date()): boolean {
  return !settings.orderingOpen || now.getTime() > new Date(settings.cutoffAt).getTime();
}

/** Booked = verified (paid) orders per "branch|date". Slots are only held after payment. */
export type BookedCounts = Record<string, number>;

export function isDateFull(settings: ShopSettings, booked: BookedCounts, branchId: string, date: string): boolean {
  return (booked[`${branchId}|${date}`] ?? 0) >= capFor(settings, branchId, date);
}

export interface Availability {
  settings: ShopSettings;
  booked: BookedCounts;
  /** Stock used by active orders (placed, not cancelled or expired). */
  usage: StockUsage;
}
