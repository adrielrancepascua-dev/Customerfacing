/**
 * DEMO MODE ONLY (VITE_DATA_MODE=demo): a stand-in for the server that keeps
 * orders in this browser's localStorage, using the exact same pricing,
 * validation and status rules as the real API. Lets the client walk through
 * the whole order → confirm → pay → verify flow on a phone without a database.
 */
import { findBranch } from '../../shared/branches';
import {
  canTransition,
  makeReference,
  makeToken,
  downpaymentPercentFor,
  maskEmail,
  maskMobile,
  normalizeCheckout,
  validateCheckout,
  type OnlineOrderStatus,
  type PublicOrder,
} from '../../shared/orders';
import { computeDownpayment, priceBag, type OrderLine } from '../../shared/pricing';
import { DEFAULT_SETTINGS, paymentMethodsFor, type Availability, type BookedCounts } from '../../shared/settings';
import { checkStock, STOCK_HOLDING_STATUSES, usageOfLines, type StockUsage } from '../../shared/stock';
import type { ShopApi } from './api';
import { ApiError } from './api';

const KEY = 'pp_demo_orders_v1';

interface DemoOrder extends Omit<PublicOrder, 'customer_email_masked' | 'customer_mobile_masked' | 'payment_methods' | 'delivery_window' | 'confirm_target_hours' | 'branch_name'> {
  customer_email: string;
  customer_mobile: string;
}

function demoStockLimits(): Record<string, number> {
  // Demo only: limits can be tried out by saving them under this key in localStorage.
  try {
    return JSON.parse(localStorage.getItem('pp_demo_stock_limits') ?? '{}') as Record<string, number>;
  } catch {
    return {};
  }
}

function settings() {
  // Demo: keep the event open relative to "now" so the walkthrough always works.
  const cutoff = Date.parse(DEFAULT_SETTINGS.cutoffAt);
  const base = cutoff > Date.now()
    ? DEFAULT_SETTINGS
    : { ...DEFAULT_SETTINGS, cutoffAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30).toISOString() };
  return { ...base, stockLimits: demoStockLimits() };
}

function load(): Record<string, DemoOrder> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, DemoOrder>;
  } catch {
    return {};
  }
}

function save(all: Record<string, DemoOrder>) {
  localStorage.setItem(KEY, JSON.stringify(all));
}

function rand(length: number) {
  return crypto.getRandomValues(new Uint8Array(length));
}

function expire(all: Record<string, DemoOrder>) {
  let changed = false;
  for (const order of Object.values(all)) {
    if (order.status === 'confirmed' && order.payment_deadline && Date.parse(order.payment_deadline) < Date.now()) {
      order.status = 'expired';
      changed = true;
    }
  }
  if (changed) save(all);
}

function booked(all: Record<string, DemoOrder>): BookedCounts {
  const out: BookedCounts = {};
  for (const order of Object.values(all)) {
    if (order.status === 'paid') {
      const key = `${order.branch_id}|${order.fulfillment_date}`;
      out[key] = (out[key] ?? 0) + 1;
    }
  }
  return out;
}

function usage(all: Record<string, DemoOrder>): StockUsage {
  const holding = new Set<string>(STOCK_HOLDING_STATUSES);
  return usageOfLines(Object.values(all).filter((order) => holding.has(order.status)).flatMap((order) => order.lines));
}

function toPublic(order: DemoOrder): PublicOrder {
  const s = settings();
  return {
    ...order,
    branch_name: findBranch(order.branch_id)?.name ?? order.branch_id,
    customer_email_masked: maskEmail(order.customer_email),
    customer_mobile_masked: maskMobile(order.customer_mobile),
    payment_methods: paymentMethodsFor(s, order.branch_id),
    delivery_window: s.deliveryWindow,
    confirm_target_hours: s.confirmTargetHours,
  };
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function getOrThrow(all: Record<string, DemoOrder>, token: string): DemoOrder {
  const order = all[token];
  if (!order) throw new ApiError('We could not find that order.', 404);
  return order;
}

function move(order: DemoOrder, to: OnlineOrderStatus) {
  if (!canTransition(order.status, to)) {
    throw new ApiError(`Cannot move from ${order.status} to ${to}.`, 409);
  }
  order.status = to;
}

export const demoApi: ShopApi = {
  async availability(): Promise<Availability> {
    await wait(250);
    const all = load();
    return { settings: settings(), booked: booked(all), usage: usage(all) };
  },

  async createOrder(raw) {
    await wait(900);
    const input = normalizeCheckout(raw);
    if (input.website) throw new ApiError('Please review your order and try again.', 400);
    const all = load();
    const errors = validateCheckout(input, settings(), booked(all));
    if (Object.keys(errors).length > 0) {
      throw new ApiError(errors.form ?? errors.lines ?? 'Please check the highlighted fields.', 422, errors as Record<string, string>);
    }
    const priced = priceBag(input.lines);
    const stockError = checkStock(priced.lines, settings().stockLimits, usage(all));
    if (stockError) throw new ApiError(stockError, 409);
    const token = makeToken(rand(32));
    const reference = makeReference(rand(6));
    const isDelivery = input.fulfillment === 'delivery';
    all[token] = {
      reference,
      token,
      status: 'pending',
      branch_id: input.branchId,
      fulfillment: input.fulfillment,
      fulfillment_date: input.date,
      preferred_time: input.preferredTime,
      customer_name: input.customerName,
      customer_email: input.email,
      customer_mobile: input.mobile,
      recipient_name: input.recipientName || input.customerName,
      recipient_mobile: input.recipientMobile,
      delivery_address: isDelivery ? input.address : '',
      delivery_landmark: isDelivery ? input.landmark : '',
      delivery_lat: isDelivery ? input.lat : null,
      delivery_lng: isDelivery ? input.lng : null,
      card_message: input.cardMessage,
      notes: input.notes,
      lines: priced.lines as OrderLine[],
      subtotal: priced.subtotal,
      delivery_fee: 0,
      total: priced.subtotal,
      downpayment_percent: downpaymentPercentFor(input.paymentPlan, settings().downpaymentPercent),
      downpayment_amount: 0,
      payment_deadline: null,
      payment_submitted_at: null,
      payment_proof_url: null,
      payment_reject_reason: '',
      confirmed_at: null,
      paid_at: null,
      out_for_delivery_at: null,
      cancel_reason: '',
      created_at: new Date().toISOString(),
    };
    save(all);
    return { token, reference };
  },

  async getOrder(token) {
    await wait(300);
    const all = load();
    expire(all);
    return toPublic(getOrThrow(all, token));
  },

  async uploadPayment(token, image) {
    await wait(1100);
    const all = load();
    expire(all);
    const order = getOrThrow(all, token);
    if (order.status === 'expired') throw new ApiError('The payment window for this order has closed.', 409);
    if (order.status !== 'confirmed' && order.status !== 'payment_submitted') {
      throw new ApiError('This order is not waiting for a payment right now.', 409);
    }
    order.status = 'payment_submitted';
    order.payment_proof_url = image;
    order.payment_submitted_at = new Date().toISOString();
    order.payment_reject_reason = '';
    save(all);
    return toPublic(order);
  },
};

/* ── Demo-only "staff" controls, shown on the order page in demo mode ──── */

export const demoStaff = {
  confirm(token: string, deliveryFee: number) {
    const all = load();
    const order = getOrThrow(all, token);
    const s = settings();
    move(order, 'confirmed');
    order.delivery_fee = order.fulfillment === 'delivery' ? Math.max(0, deliveryFee) : 0;
    order.total = order.subtotal + order.delivery_fee;
    order.downpayment_amount = computeDownpayment(order.total, order.downpayment_percent);
    order.confirmed_at = new Date().toISOString();
    order.payment_deadline = new Date(Date.now() + s.paymentWindowHours * 3600_000).toISOString();
    save(all);
  },
  verify(token: string) {
    const all = load();
    const order = getOrThrow(all, token);
    move(order, 'paid');
    order.paid_at = new Date().toISOString();
    save(all);
  },
  reject(token: string) {
    const all = load();
    const order = getOrThrow(all, token);
    move(order, 'confirmed');
    order.payment_reject_reason = 'The screenshot was unclear — please upload one that shows the reference number.';
    save(all);
  },
  expireNow(token: string) {
    const all = load();
    const order = getOrThrow(all, token);
    move(order, 'expired');
    save(all);
  },
  outForDelivery(token: string) {
    const all = load();
    const order = getOrThrow(all, token);
    order.out_for_delivery_at = new Date().toISOString();
    save(all);
  },
  cancel(token: string) {
    const all = load();
    const order = getOrThrow(all, token);
    move(order, 'cancelled');
    order.cancel_reason = 'Cancelled at your request.';
    save(all);
  },
};
