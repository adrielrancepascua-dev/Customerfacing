import { findBranch } from './branches.js';
import { priceBag, type BagLineInput, type OrderLine } from './pricing.js';
import { isDateFull, isOrderingClosed, type BookedCounts, type PaymentMethod, type ShopSettings } from './settings.js';

/* ── Status machine (SPEC §4) ───────────────────────────────────────────── */

export type OnlineOrderStatus =
  | 'pending'
  | 'confirmed'
  | 'payment_submitted'
  | 'paid'
  | 'expired'
  | 'cancelled';

export const STATUS_LABELS: Record<OnlineOrderStatus, string> = {
  pending: 'Awaiting confirmation',
  confirmed: 'Awaiting payment',
  payment_submitted: 'Payment under review',
  paid: 'Paid & secured',
  expired: 'Expired',
  cancelled: 'Cancelled',
};

/**
 * Allowed transitions. Anything else is rejected by both the API and the
 * database (see `flower_online_orders_transition_guard`).
 *  - payment_submitted → confirmed  : staff asks for a clearer screenshot
 *  - expired → confirmed            : staff re-opens with a fresh deadline
 */
export const TRANSITIONS: Record<OnlineOrderStatus, OnlineOrderStatus[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['payment_submitted', 'expired', 'cancelled'],
  payment_submitted: ['paid', 'confirmed', 'cancelled'],
  paid: ['cancelled'],
  expired: ['confirmed', 'cancelled'],
  cancelled: [],
};

export function canTransition(from: OnlineOrderStatus, to: OnlineOrderStatus): boolean {
  return TRANSITIONS[from]?.includes(to) ?? false;
}

export type Fulfillment = 'pickup' | 'delivery';

/* ── What the customer page receives ───────────────────────────────────── */

export interface PublicOrder {
  reference: string;
  token: string;
  status: OnlineOrderStatus;
  branch_id: string;
  branch_name: string;
  fulfillment: Fulfillment;
  fulfillment_date: string;
  preferred_time: string;
  customer_name: string;
  customer_email_masked: string;
  customer_mobile_masked: string;
  recipient_name: string;
  recipient_mobile: string;
  delivery_address: string;
  delivery_landmark: string;
  delivery_lat: number | null;
  delivery_lng: number | null;
  card_message: string;
  notes: string;
  lines: OrderLine[];
  subtotal: number;
  delivery_fee: number;
  total: number;
  downpayment_percent: number;
  downpayment_amount: number;
  payment_deadline: string | null;
  payment_submitted_at: string | null;
  payment_proof_url: string | null;
  payment_reject_reason: string;
  confirmed_at: string | null;
  paid_at: string | null;
  out_for_delivery_at: string | null;
  cancel_reason: string;
  created_at: string;
  payment_methods: PaymentMethod[];
  delivery_window: string;
  confirm_target_hours: number;
}

/* ── Checkout ───────────────────────────────────────────────────────────── */

export interface CheckoutInput {
  branchId: string;
  fulfillment: Fulfillment;
  date: string;
  preferredTime: string;
  customerName: string;
  email: string;
  emailConfirm: string;
  mobile: string;
  recipientName: string;
  recipientMobile: string;
  address: string;
  landmark: string;
  lat: number | null;
  lng: number | null;
  cardMessage: string;
  notes: string;
  /** Pay a downpayment first, or the whole amount at once. */
  paymentPlan: PaymentPlan;
  lines: BagLineInput[];
  /** Honeypot — real people never see or fill this. */
  website: string;
  /** ms timestamp when the form was opened; bots submit instantly. */
  startedAt: number;
}

export type PaymentPlan = 'downpayment' | 'full';

/** Each order stores the % to pay after confirmation; "full" is simply 100%. */
export function downpaymentPercentFor(plan: PaymentPlan, settingsPercent: number): number {
  return plan === 'full' ? 100 : settingsPercent;
}

export function isFullPayment(order: { downpayment_percent: number }): boolean {
  return Number(order.downpayment_percent) >= 100;
}

/** "Full payment" or "Downpayment · 50%". */
export function paymentLabel(order: { downpayment_percent: number }): string {
  return isFullPayment(order) ? 'Full payment' : `Downpayment · ${order.downpayment_percent}%`;
}

export type CheckoutErrors = Partial<Record<keyof CheckoutInput | 'form', string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizeMobile(raw: string): string {
  const digits = String(raw ?? '').replace(/[^\d+]/g, '');
  if (/^\+639\d{9}$/.test(digits)) return `0${digits.slice(3)}`;
  if (/^639\d{9}$/.test(digits)) return `0${digits.slice(2)}`;
  return digits;
}

export function isValidMobile(raw: string): boolean {
  return /^09\d{9}$/.test(normalizeMobile(raw));
}

export const LIMITS = {
  name: 80,
  email: 120,
  address: 300,
  landmark: 200,
  cardMessage: 250,
  notes: 400,
  preferredTime: 40,
};

function clean(value: unknown, max: number): string {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
}

function cleanMultiline(value: unknown, max: number): string {
  return String(value ?? '').replace(/\r/g, '').trim().slice(0, max);
}

/** Trims and bounds every free-text field. */
export function normalizeCheckout(raw: Partial<CheckoutInput>): CheckoutInput {
  const lat = Number(raw.lat);
  const lng = Number(raw.lng);
  return {
    branchId: clean(raw.branchId, 60),
    fulfillment: raw.fulfillment === 'delivery' ? 'delivery' : 'pickup',
    date: clean(raw.date, 10),
    preferredTime: clean(raw.preferredTime, LIMITS.preferredTime),
    customerName: clean(raw.customerName, LIMITS.name),
    email: clean(raw.email, LIMITS.email).toLowerCase(),
    emailConfirm: clean(raw.emailConfirm, LIMITS.email).toLowerCase(),
    mobile: normalizeMobile(clean(raw.mobile, 20)),
    recipientName: clean(raw.recipientName, LIMITS.name),
    recipientMobile: normalizeMobile(clean(raw.recipientMobile, 20)),
    address: cleanMultiline(raw.address, LIMITS.address),
    landmark: clean(raw.landmark, LIMITS.landmark),
    lat: Number.isFinite(lat) && raw.lat !== null ? lat : null,
    lng: Number.isFinite(lng) && raw.lng !== null ? lng : null,
    cardMessage: cleanMultiline(raw.cardMessage, LIMITS.cardMessage),
    notes: cleanMultiline(raw.notes, LIMITS.notes),
    paymentPlan: raw.paymentPlan === 'full' ? 'full' : 'downpayment',
    lines: Array.isArray(raw.lines) ? raw.lines : [],
    website: String(raw.website ?? ''),
    startedAt: Number(raw.startedAt) || 0,
  };
}

/**
 * Validation shared by the checkout form and the API. The API runs it again
 * with fresh availability, so a full day or a passed cutoff is always caught.
 */
/** Pickup slots offered in the checkout dropdown (store hours, hourly). */
export const PICKUP_TIMES: string[] = [
  '7:00 AM', '8:00 AM', '9:00 AM', '10:00 AM', '11:00 AM', '12:00 PM',
  '1:00 PM', '2:00 PM', '3:00 PM', '4:00 PM', '5:00 PM',
];

export function validateCheckout(
  input: CheckoutInput,
  settings: ShopSettings,
  booked: BookedCounts,
  now: Date = new Date(),
): CheckoutErrors {
  const errors: CheckoutErrors = {};

  if (isOrderingClosed(settings, now)) {
    errors.form = 'Pre-orders for this season are closed. Thank you for thinking of us!';
  }
  if (!findBranch(input.branchId)) errors.branchId = 'Choose the branch you are ordering from.';
  if (!settings.fulfillmentDates.includes(input.date)) {
    errors.date = 'Choose a date.';
  } else if (input.branchId && isDateFull(settings, booked, input.branchId, input.date)) {
    errors.date = 'This date is fully booked at this branch. Please pick another date.';
  }

  if (input.customerName.length < 2) errors.customerName = 'Please enter your name.';
  if (!EMAIL_RE.test(input.email)) errors.email = 'Please enter a valid email address.';
  if (!errors.email && input.email !== input.emailConfirm) errors.emailConfirm = 'Emails do not match.';
  if (!isValidMobile(input.mobile)) errors.mobile = 'Enter a mobile number like 0917 123 4567.';

  if (input.fulfillment === 'pickup' && !PICKUP_TIMES.includes(input.preferredTime)) {
    errors.preferredTime = 'Choose a pickup time.';
  }

  if (input.fulfillment === 'delivery') {
    if (input.recipientName.length < 2) errors.recipientName = "Who should we deliver to?";
    if (!isValidMobile(input.recipientMobile)) errors.recipientMobile = "Enter the recipient's mobile number.";
    if (input.lat === null || input.lng === null) {
      errors.lat = 'Drop a pin on the map where we should deliver.';
    } else if (Math.abs(input.lat - 15.95) > 1.5 || Math.abs(input.lng - 120.45) > 1.5) {
      errors.lat = 'That pin is outside our delivery area. Please move it closer to Pangasinan.';
    }
    if (input.address.length < 6) errors.address = 'Type the full address.';
    if (input.landmark.length < 3) errors.landmark = 'Add a landmark so our rider can find you.';
  }

  const priced = priceBag(input.lines);
  if (!priced.ok) errors.lines = priced.error;

  return errors;
}

export function maskEmail(email: string): string {
  const [user, domain] = email.split('@');
  if (!domain) return email;
  const visible = user.slice(0, Math.min(2, user.length));
  return `${visible}${'•'.repeat(Math.max(1, user.length - visible.length))}@${domain}`;
}

export function maskMobile(mobile: string): string {
  return mobile.length > 4 ? `${'•'.repeat(mobile.length - 4)}${mobile.slice(-4)}` : mobile;
}

/* ── Tokens & references ───────────────────────────────────────────────── */

const REFERENCE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

/** Short, human-friendly reference for staff & emails. NOT used for access. */
export function makeReference(randomBytes: Uint8Array): string {
  let out = '';
  for (let index = 0; index < 6; index += 1) {
    out += REFERENCE_ALPHABET[randomBytes[index] % REFERENCE_ALPHABET.length];
  }
  return `PP-${out}`;
}

/** 32 random bytes → 43-char base64url token for the private order URL. */
export function makeToken(randomBytes: Uint8Array): string {
  let binary = '';
  randomBytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  const base64 = btoa(binary);
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function isWellFormedToken(token: string): boolean {
  return /^[A-Za-z0-9_-]{40,64}$/.test(token);
}

/* ── Formatting helpers shared by site + emails ────────────────────────── */

export function formatPeso(amount: number): string {
  return `₱${Math.round(amount).toLocaleString('en-PH')}`;
}

export function formatDateLong(dateKey: string): string {
  const [year, month, day] = dateKey.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day, 4));
  return date.toLocaleDateString('en-PH', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    timeZone: 'Asia/Manila',
  });
}

/** The day before a YYYY-MM-DD date, e.g. the balance deadline for a delivery. */
export function dayBefore(dateKey: string): string {
  const [year, month, day] = dateKey.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day - 1));
  return date.toISOString().slice(0, 10);
}

/** Delivery orders on a downpayment: the balance must be settled the day before, or it becomes COD. */
export function balanceRuleText(fulfillmentDate: string): string {
  const deadline = fulfillmentDate ? formatDateLong(dayBefore(fulfillmentDate)) : 'the day before your delivery date';
  return `For deliveries, please settle the remaining balance by ${deadline}. If it is still unpaid by then, your order becomes cash on delivery and the recipient will be asked to pay the balance — so for surprises, pay ahead or choose full payment.`;
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-PH', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Asia/Manila',
  });
}
