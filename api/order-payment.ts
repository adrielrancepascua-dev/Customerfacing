import { isWellFormedToken } from '../shared/orders.js';
import {
  db,
  expireOverdue,
  findOrderByToken,
  HttpError,
  loadSettings,
  PAYMENT_BUCKET,
  readJsonBody,
  route,
  toPublicOrder,
} from './_lib/server.js';

const MAX_BYTES = 3.5 * 1024 * 1024;
const ALLOWED = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
]);

function sniffMime(bytes: Buffer): string | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return 'image/jpeg';
  if (bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (bytes.subarray(0, 4).toString('ascii') === 'RIFF' && bytes.subarray(8, 12).toString('ascii') === 'WEBP') {
    return 'image/webp';
  }
  return null;
}

/**
 * Public: customer uploads the downpayment screenshot.
 * confirmed → payment_submitted. A screenshot may be replaced until staff verify it.
 */
export default route(['POST'], async (req, res) => {
  const body = readJsonBody(req);
  const token = String(body.token ?? '');
  if (!isWellFormedToken(token)) throw new HttpError(404, 'We could not find that order.');

  const dataUrl = String(body.image ?? '');
  const match = /^data:(image\/[a-z+]+);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) throw new HttpError(400, 'Please choose a screenshot image (JPG or PNG).');

  const bytes = Buffer.from(match[2], 'base64');
  if (bytes.length === 0 || bytes.length > MAX_BYTES) {
    throw new HttpError(413, 'That image is too large. Please upload a screenshot under 3 MB.');
  }
  const mime = sniffMime(bytes);
  const extension = mime ? ALLOWED.get(mime) : undefined;
  if (!mime || !extension) throw new HttpError(400, 'Please upload a JPG, PNG or WEBP screenshot.');

  await expireOverdue();
  const order = await findOrderByToken(token);
  if (!order) throw new HttpError(404, 'We could not find that order.');

  if (order.status === 'expired') {
    throw new HttpError(409, 'The payment window for this order has closed. Please message us and we will help.');
  }
  if (order.status !== 'confirmed' && order.status !== 'payment_submitted') {
    throw new HttpError(409, 'This order is not waiting for a payment right now.');
  }

  const supabase = db();
  const path = `${order.id}/${Date.now()}.${extension}`;
  const { error: uploadError } = await supabase.storage
    .from(PAYMENT_BUCKET)
    .upload(path, bytes, { contentType: mime, upsert: false });
  if (uploadError) throw uploadError;

  const previousPath = order.payment_proof_path;
  const { data: updated, error: updateError } = await supabase
    .from('flower_online_orders')
    .update({
      status: 'payment_submitted',
      payment_proof_path: path,
      payment_submitted_at: new Date().toISOString(),
      payment_reject_reason: '',
      last_actor: 'customer',
      last_note: order.status === 'payment_submitted' ? 'Replaced payment screenshot' : 'Uploaded payment screenshot',
    })
    .eq('id', order.id)
    .in('status', ['confirmed', 'payment_submitted'])
    .select('*')
    .maybeSingle();
  if (updateError) throw updateError;
  if (!updated) {
    await supabase.storage.from(PAYMENT_BUCKET).remove([path]);
    throw new HttpError(409, 'This order changed while you were uploading. Please refresh the page.');
  }

  if (previousPath && previousPath !== path) {
    await supabase.storage.from(PAYMENT_BUCKET).remove([previousPath]);
  }

  const settings = await loadSettings();
  res.status(200).json({ order: await toPublicOrder(updated, settings) });
});
