import { findBranch } from '../shared/branches.js';
import {
  downpaymentPercentFor,
  makeReference,
  makeToken,
  normalizeCheckout,
  validateCheckout,
  type CheckoutInput,
} from '../shared/orders.js';
import { priceBag } from '../shared/pricing.js';
import { checkStock, usageOfLines, type StockUsage } from '../shared/stock.js';
import {
  clientIpHash,
  db,
  HttpError,
  loadAvailability,
  readJsonBody,
  route,
  loadStockUsage,
  secureBytes,
} from './_lib/server.js';

const MAX_ORDERS_PER_IP_PER_HOUR = 6;
const MAX_OPEN_ORDERS_PER_EMAIL = 4;
const MIN_FILL_SECONDS = 4;

/**
 * Public: place an order (no payment yet). Status starts at `pending`.
 * Spam protection: honeypot field, minimum fill time, per-IP and per-email limits.
 * Prices are recomputed here from the catalog; the browser's numbers are ignored.
 */
export default route(['POST'], async (req, res) => {
  const input: CheckoutInput = normalizeCheckout(readJsonBody(req) as Partial<CheckoutInput>);

  // Bots: pretend everything is fine, store nothing.
  const tooFast = !input.startedAt || Date.now() - input.startedAt < MIN_FILL_SECONDS * 1000;
  if (input.website.trim() !== '' || tooFast) {
    throw new HttpError(400, 'Please review your order and try again.');
  }

  const availability = await loadAvailability();
  const errors = validateCheckout(input, availability.settings, availability.booked);
  if (Object.keys(errors).length > 0) {
    const message = errors.form ?? errors.lines ?? 'Please check the highlighted fields.';
    throw new HttpError(422, message, errors as Record<string, string>);
  }

  const supabase = db();
  const ipHash = clientIpHash(req);
  const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();

  const { count: ipCount, error: ipError } = await supabase
    .from('flower_online_orders')
    .select('id', { count: 'exact', head: true })
    .eq('client_ip_hash', ipHash)
    .gte('created_at', hourAgo);
  if (ipError) throw ipError;
  if ((ipCount ?? 0) >= MAX_ORDERS_PER_IP_PER_HOUR) {
    throw new HttpError(429, 'You have placed several orders in a short time. Please wait a little and try again.');
  }

  const { count: emailCount, error: emailError } = await supabase
    .from('flower_online_orders')
    .select('id', { count: 'exact', head: true })
    .eq('customer_email', input.email)
    .in('status', ['pending', 'confirmed', 'payment_submitted']);
  if (emailError) throw emailError;
  if ((emailCount ?? 0) >= MAX_OPEN_ORDERS_PER_EMAIL) {
    throw new HttpError(
      429,
      'You already have several orders waiting. Please finish those first, or message us for help.',
    );
  }

  const priced = priceBag(input.lines);
  if (!priced.ok) throw new HttpError(422, priced.error ?? 'Please review your bag.');

  const limits = availability.settings.stockLimits;
  const stockError = checkStock(priced.lines, limits, availability.usage);
  if (stockError) throw new HttpError(409, stockError);

  const isDelivery = input.fulfillment === 'delivery';
  const branch = findBranch(input.branchId)!;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const token = makeToken(secureBytes(32));
    const reference = makeReference(secureBytes(6));
    const { error } = await supabase.from('flower_online_orders').insert({
      token,
      reference,
      event_key: availability.settings.eventKey,
      branch_id: branch.id,
      status: 'pending',
      fulfillment: input.fulfillment,
      fulfillment_date: input.date,
      preferred_time: input.preferredTime,
      customer_name: input.customerName,
      customer_email: input.email,
      customer_mobile: input.mobile,
      recipient_name: isDelivery ? input.recipientName : input.recipientName || input.customerName,
      recipient_mobile: isDelivery ? input.recipientMobile : input.recipientMobile,
      delivery_address: isDelivery ? input.address : '',
      delivery_landmark: isDelivery ? input.landmark : '',
      delivery_lat: isDelivery ? input.lat : null,
      delivery_lng: isDelivery ? input.lng : null,
      card_message: input.cardMessage,
      notes: input.notes,
      lines: priced.lines,
      subtotal: priced.subtotal,
      delivery_fee: 0,
      total: priced.subtotal,
      downpayment_percent: downpaymentPercentFor(input.paymentPlan, availability.settings.downpaymentPercent),
      downpayment_amount: 0,
      client_ip_hash: ipHash,
      last_actor: 'customer',
    });

    if (!error) {
      // Two customers can take the last slot at the same moment: re-check with this order
      // counted, and if the total now goes over a limit, withdraw this order.
      if (limits && Object.keys(limits).length > 0) {
        const after: StockUsage = await loadStockUsage(availability.settings.eventKey);
        const over = Object.keys(usageOfLines(priced.lines)).some((key) => {
          const limit = limits[key];
          return typeof limit === 'number' && (after[key] ?? 0) > limit;
        });
        if (over) {
          await supabase.from('flower_online_orders').delete().eq('token', token);
          const fresh = await loadStockUsage(availability.settings.eventKey);
          throw new HttpError(409, checkStock(priced.lines, limits, fresh) ?? 'Sorry, part of your order just sold out. Please try again.');
        }
      }
      res.status(201).json({ token, reference });
      return;
    }
    // 23505 = unique violation (token/reference collision) → retry with new values.
    if (error.code !== '23505') throw error;
  }

  throw new HttpError(500, 'Could not save your order. Please try again.');
});
