import { createHash, randomBytes } from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { findBranch } from '../../shared/branches.js';
import {
  maskEmail,
  maskMobile,
  type OnlineOrderStatus,
  type PublicOrder,
} from '../../shared/orders.js';
import type { OrderLine } from '../../shared/pricing.js';
import { STOCK_HOLDING_STATUSES, usageOfLines, type StockLine, type StockUsage } from '../../shared/stock.js';
import {
  mergeSettings,
  paymentMethodsFor,
  type Availability,
  type BookedCounts,
  type ShopSettings,
} from '../../shared/settings.js';

export const PAYMENT_BUCKET = 'online-order-payments';

let cached: SupabaseClient | null = null;

export function db(): SupabaseClient {
  if (cached) return cached;
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new HttpError(500, 'The shop is not configured yet. Please try again later.');
  }
  cached = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return cached;
}

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public fields?: Record<string, string>,
  ) {
    super(message);
  }
}

type Handler = (req: VercelRequest, res: VercelResponse) => Promise<void>;

/** Wraps a handler: method check, no-store caching, uniform JSON errors. */
export function route(methods: string[], handler: Handler) {
  return async (req: VercelRequest, res: VercelResponse) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!methods.includes(req.method ?? '')) {
      res.setHeader('Allow', methods.join(', '));
      res.status(405).json({ error: 'Method not allowed.' });
      return;
    }
    try {
      await handler(req, res);
    } catch (error) {
      if (error instanceof HttpError) {
        res.status(error.status).json({ error: error.message, fields: error.fields });
        return;
      }
      console.error('[api]', error);
      res.status(500).json({ error: 'Something went wrong on our side. Please try again.' });
    }
  };
}

export function clientIpHash(req: VercelRequest): string {
  const forwarded = String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim();
  const ip = forwarded || String(req.headers['x-real-ip'] ?? '') || 'unknown';
  const salt = process.env.RATE_LIMIT_SALT || 'papers-and-petals';
  return createHash('sha256').update(`${salt}:${ip}`).digest('hex').slice(0, 32);
}

export function secureBytes(length: number): Uint8Array {
  return new Uint8Array(randomBytes(length));
}

export async function loadSettings(): Promise<ShopSettings> {
  const { data, error } = await db()
    .from('flower_online_settings')
    .select('settings')
    .eq('id', 'current')
    .maybeSingle();
  if (error) throw error;
  return mergeSettings((data?.settings ?? null) as Partial<ShopSettings> | null);
}

export async function loadAvailability(): Promise<Availability> {
  const settings = await loadSettings();
  const { data, error } = await db().rpc('flower_online_booked_counts', { p_event_key: settings.eventKey });
  if (error) throw error;
  const booked: BookedCounts = {};
  for (const row of (data ?? []) as { branch_id: string; fulfillment_date: string; booked: number }[]) {
    booked[`${row.branch_id}|${String(row.fulfillment_date).slice(0, 10)}`] = Number(row.booked);
  }
  const usage = await loadStockUsage(settings.eventKey);
  return { settings, booked, usage };
}

/** Stock held by every active order of this event (all branches together). */
export async function loadStockUsage(eventKey: string): Promise<StockUsage> {
  const lines: StockLine[] = [];
  const pageSize = 1000;
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await db()
      .from('flower_online_orders')
      .select('lines')
      .eq('event_key', eventKey)
      .in('status', [...STOCK_HOLDING_STATUSES])
      .order('created_at', { ascending: true })
      .range(from, from + pageSize - 1);
    if (error) throw error;
    for (const row of (data ?? []) as { lines: StockLine[] | null }[]) {
      if (Array.isArray(row.lines)) lines.push(...row.lines);
    }
    if (!data || data.length < pageSize) break;
  }
  return usageOfLines(lines);
}

export async function expireOverdue(): Promise<number> {
  const { data, error } = await db().rpc('flower_online_expire_overdue');
  if (error) throw error;
  return Number(data ?? 0);
}

export interface OrderRow {
  id: string;
  token: string;
  reference: string;
  status: OnlineOrderStatus;
  branch_id: string;
  fulfillment: 'pickup' | 'delivery';
  fulfillment_date: string;
  preferred_time: string;
  customer_name: string;
  customer_email: string;
  customer_mobile: string;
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
  payment_proof_path: string;
  payment_submitted_at: string | null;
  payment_reject_reason: string;
  confirmed_at: string | null;
  paid_at: string | null;
  out_for_delivery_at: string | null;
  cancel_reason: string;
  created_at: string;
}

export async function findOrderByToken(token: string): Promise<OrderRow | null> {
  const { data, error } = await db().from('flower_online_orders').select('*').eq('token', token).maybeSingle();
  if (error) throw error;
  return (data as OrderRow | null) ?? null;
}

export async function toPublicOrder(row: OrderRow, settings: ShopSettings): Promise<PublicOrder> {
  let proofUrl: string | null = null;
  if (row.payment_proof_path) {
    const { data } = await db().storage.from(PAYMENT_BUCKET).createSignedUrl(row.payment_proof_path, 60 * 10);
    proofUrl = data?.signedUrl ?? null;
  }
  return {
    reference: row.reference,
    token: row.token,
    status: row.status,
    branch_id: row.branch_id,
    branch_name: findBranch(row.branch_id)?.name ?? row.branch_id,
    fulfillment: row.fulfillment,
    fulfillment_date: String(row.fulfillment_date).slice(0, 10),
    preferred_time: row.preferred_time,
    customer_name: row.customer_name,
    customer_email_masked: maskEmail(row.customer_email),
    customer_mobile_masked: maskMobile(row.customer_mobile),
    recipient_name: row.recipient_name,
    recipient_mobile: row.recipient_mobile,
    delivery_address: row.delivery_address,
    delivery_landmark: row.delivery_landmark,
    delivery_lat: row.delivery_lat,
    delivery_lng: row.delivery_lng,
    card_message: row.card_message,
    notes: row.notes,
    lines: row.lines,
    subtotal: Number(row.subtotal),
    delivery_fee: Number(row.delivery_fee),
    total: Number(row.total),
    downpayment_percent: row.downpayment_percent,
    downpayment_amount: Number(row.downpayment_amount),
    payment_deadline: row.payment_deadline,
    payment_submitted_at: row.payment_submitted_at,
    payment_proof_url: proofUrl,
    payment_reject_reason: row.payment_reject_reason,
    confirmed_at: row.confirmed_at,
    paid_at: row.paid_at,
    out_for_delivery_at: row.out_for_delivery_at,
    cancel_reason: row.cancel_reason,
    created_at: row.created_at,
    payment_methods: paymentMethodsFor(settings, row.branch_id),
    delivery_window: settings.deliveryWindow,
    confirm_target_hours: settings.confirmTargetHours,
  };
}

export function readJsonBody(req: VercelRequest): Record<string, unknown> {
  const body = req.body;
  if (body && typeof body === 'object') return body as Record<string, unknown>;
  if (typeof body === 'string') {
    try {
      return JSON.parse(body) as Record<string, unknown>;
    } catch {
      throw new HttpError(400, 'Invalid request.');
    }
  }
  throw new HttpError(400, 'Invalid request.');
}
