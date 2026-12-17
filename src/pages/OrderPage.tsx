import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  Copy,
  Hourglass,
  ImagePlus,
  Loader2,
  MapPin,
  PackageCheck,
  RefreshCw,
  ShieldCheck,
  Store,
  Truck,
  XCircle,
} from 'lucide-react';
import {
  balanceRuleText,
  dayBefore,
  formatDateLong,
  formatDateTime,
  formatPeso,
  isFullPayment,
  isWellFormedToken,
  paymentLabel,
  type OnlineOrderStatus,
  type PublicOrder,
} from '../../shared/orders';
import { FacebookIcon, Flourish, Monogram } from '../components/Brand';
import Countdown from '../components/Countdown';
import { googleMapsLink } from '../components/MapPicker';
import { api, ApiError, IS_DEMO } from '../lib/api';
import { demoStaff } from '../lib/demo-backend';
import { compressImage } from '../lib/image';
import { useShop } from '../lib/shop';
import { LineThumb } from './BagPage';
import NotFound from './NotFound';

const STEPS: { key: string; label: string }[] = [
  { key: 'placed', label: 'Placed' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'paid', label: 'Payment sent' },
  { key: 'secured', label: 'Secured' },
];

function stepIndex(status: OnlineOrderStatus): number {
  switch (status) {
    case 'pending':
      return 0;
    case 'confirmed':
      return 1;
    case 'payment_submitted':
      return 2;
    case 'paid':
      return 3;
    default:
      return -1;
  }
}

function Timeline({ status }: { status: OnlineOrderStatus }) {
  const current = stepIndex(status);
  if (current < 0) return null;
  return (
    <ol className="mx-auto mt-10 flex max-w-xl items-start" aria-label="Order progress">
      {STEPS.map((step, index) => {
        const done = index < current || status === 'paid';
        const active = index === current && status !== 'paid';
        return (
          <li key={step.key} className="relative flex flex-1 flex-col items-center text-center">
            {index > 0 ? (
              <span className={`absolute right-1/2 top-[13px] h-px w-full ${index <= current ? 'bg-cream' : 'bg-cream/25'}`} aria-hidden="true" />
            ) : null}
            <span
              className={`relative z-10 flex h-7 w-7 items-center justify-center rounded-full border text-[11px] transition ${
                done ? 'border-cream bg-cream text-maroon' : active ? 'border-cream bg-maroon text-cream ring-4 ring-cream/15' : 'border-cream/30 bg-maroon text-cream/40'
              }`}
            >
              {done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : index + 1}
            </span>
            <span className={`mt-2.5 text-[9px] font-bold uppercase tracking-[0.18em] sm:text-[10px] ${done || active ? 'text-cream' : 'text-cream/45'}`}>{step.label}</span>
          </li>
        );
      })}
    </ol>
  );
}

function heroCopy(order: PublicOrder): { eyebrow: string; title: ReactNode; body: ReactNode; icon: ReactNode } {
  const firstName = order.customer_name.split(' ')[0];
  switch (order.status) {
    case 'pending':
      return {
        eyebrow: 'Order received',
        title: (
          <>
            Thank you, <em>{firstName}</em>
          </>
        ),
        body: (
          <>
            Our {order.branch_name} team will review your order within {order.confirm_target_hours} hours, add any delivery fee, and email{' '}
            <strong className="font-bold">{order.customer_email_masked}</strong> when it's confirmed. This page will update too — keep the link.
          </>
        ),
        icon: <Hourglass className="h-6 w-6" strokeWidth={1.2} />,
      };
    case 'confirmed':
      return {
        eyebrow: 'Confirmed',
        title: (
          <>
            Your order is <em>confirmed</em>
          </>
        ),
        body: (
          <>
            Secure your bouquet by paying {isFullPayment(order) ? 'the full amount of' : 'a downpayment of'} {formatPeso(order.downpayment_amount)} before the deadline below.
          </>
        ),
        icon: <Check className="h-6 w-6" strokeWidth={1.4} />,
      };
    case 'payment_submitted':
      return {
        eyebrow: 'Payment received',
        title: (
          <>
            We're checking your <em>payment</em>
          </>
        ),
        body: <>Thank you! Our staff will verify your screenshot shortly. You'll get an email once your bouquet is secured.</>,
        icon: <RefreshCw className="h-6 w-6" strokeWidth={1.3} />,
      };
    case 'paid':
      return order.out_for_delivery_at
        ? {
            eyebrow: 'On its way',
            title: (
              <>
                Your bouquet is <em>on its way</em>
              </>
            ),
            body: <>Our rider left with your flowers. Deliveries arrive between {order.delivery_window}.</>,
            icon: <Truck className="h-6 w-6" strokeWidth={1.3} />,
          }
        : {
            eyebrow: 'Paid & secured',
            title: (
              <>
                Your bouquet is <em>secured</em>
              </>
            ),
            body: (
              <>
                Your {isFullPayment(order) ? 'payment' : 'downpayment'} is verified and your bouquet is reserved for {formatDateLong(order.fulfillment_date)}.{' '}
                {order.total - order.downpayment_amount > 0
                  ? order.fulfillment === 'delivery'
                    ? `Please settle the remaining ${formatPeso(order.total - order.downpayment_amount)} by ${formatDateLong(dayBefore(order.fulfillment_date))}.`
                    : `The remaining ${formatPeso(order.total - order.downpayment_amount)} is settled on pickup.`
                  : ''}
              </>
            ),
            icon: <ShieldCheck className="h-6 w-6" strokeWidth={1.3} />,
          };
    case 'expired':
      return {
        eyebrow: 'Expired',
        title: <>This order has expired</>,
        body: <>We didn't receive a downpayment before the deadline, so the slot was released. Message us with your reference if you'd still like it — we'll help if we can.</>,
        icon: <Hourglass className="h-6 w-6" strokeWidth={1.2} />,
      };
    default:
      return {
        eyebrow: 'Cancelled',
        title: <>This order was cancelled</>,
        body: <>{order.cancel_reason || 'Questions? Message us on our Facebook page or Instagram (@papersandpetalsph).'}</>,
        icon: <XCircle className="h-6 w-6" strokeWidth={1.3} />,
      };
  }
}

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          /* clipboard blocked — ignore */
        }
      }}
      className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-maroon"
      aria-label={label}
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" strokeWidth={1.6} />}
      {copied ? 'Copied' : 'Copy'}
    </button>
  );
}

function Row({ label, value, strong }: { label: string; value: ReactNode; strong?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-4 ${strong ? 'text-ink' : 'text-[14px]'}`}>
      <span className={strong ? 'text-[11px] font-bold uppercase tracking-[0.22em]' : 'text-muted'}>{label}</span>
      <span className={strong ? 'font-display text-[26px] leading-none' : 'tabular-nums'}>{value}</span>
    </div>
  );
}

function QrPlaceholder() {
  return (
    <div className="flex aspect-square w-full flex-col items-center justify-center border border-dashed border-maroon/30 bg-paper p-6 text-center">
      <Monogram tone="maroon" className="h-14 w-auto opacity-60" />
      <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.2em] text-maroon/70">QR code</p>
      <p className="mt-1 text-[12px] text-muted">Use the account details below</p>
    </div>
  );
}

function PaymentPanel({ order, onUpdated }: { order: PublicOrder; onUpdated: (order: PublicOrder) => void }) {
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);
  const method = order.payment_methods[0];
  const balance = order.total - order.downpayment_amount;
  const resubmitting = order.status === 'payment_submitted';

  async function choose(file: File | undefined) {
    if (!file) return;
    setError('');
    try {
      setPreview(await compressImage(file));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'We could not read that image.');
    }
  }

  async function send() {
    if (!preview) return;
    setBusy(true);
    setError('');
    try {
      const updated = await api.uploadPayment(order.token, preview);
      setPreview(null);
      onUpdated(updated);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Upload failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="border border-line bg-white">
      <div className="border-b border-line p-6 sm:p-8">
        <h2 className="text-[11px] font-bold uppercase tracking-[0.24em] text-ink">Amount due</h2>
        <div className="mt-5 space-y-2">
          <Row label="Bouquets" value={formatPeso(order.subtotal)} />
          <Row label={order.fulfillment === 'delivery' ? 'Delivery fee' : 'Pickup'} value={order.fulfillment === 'delivery' ? formatPeso(order.delivery_fee) : 'Free'} />
          <Row label="Order total" value={formatPeso(order.total)} />
        </div>
        <div className="mt-6 bg-maroon p-5 text-cream">
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-cream/80">{paymentLabel(order)}</span>
            <span className="font-display text-[38px] leading-none">{formatPeso(order.downpayment_amount)}</span>
          </div>
          {balance > 0 ? (
            <p className="mt-2 text-[12px] text-cream/70">
              {order.fulfillment === 'delivery'
                ? `Balance of ${formatPeso(balance)} to settle by ${formatDateLong(dayBefore(order.fulfillment_date))}.`
                : `Balance of ${formatPeso(balance)} on pickup.`}
            </p>
          ) : null}
        </div>
        {order.status === 'confirmed' && order.payment_deadline ? (
          <div className="mt-6 text-center">
            <p className="eyebrow text-muted">Pay within</p>
            <div className="mt-3">
              <Countdown to={order.payment_deadline} tone="dark" compact />
            </div>
            <p className="mt-3 text-[12px] text-muted">Deadline: {formatDateTime(order.payment_deadline)}</p>
          </div>
        ) : null}
      </div>

      <div className="grid gap-8 border-b border-line p-6 sm:grid-cols-[200px_1fr] sm:p-8">
        <div className="mx-auto w-full max-w-[240px]">
          {method?.qrImageUrl ? (
            <img src={method.qrImageUrl} alt={`${method.label} QR code`} className="aspect-square w-full border border-line object-contain p-2" />
          ) : (
            <QrPlaceholder />
          )}
        </div>
        <div>
          <h3 className="text-[11px] font-bold uppercase tracking-[0.24em] text-ink">How to pay</h3>
          <ol className="mt-4 space-y-2 text-[14px] leading-6 text-ink/85">
            <li>1. Scan the QR or send to the account below.</li>
            <li>2. Pay exactly <strong className="font-bold">{formatPeso(order.downpayment_amount)}</strong>.</li>
            <li>3. Screenshot the receipt and upload it here.</li>
          </ol>
          {order.payment_methods.map((entry) => (
            <div key={`${entry.label}-${entry.accountNumber}`} className="mt-5 bg-paper p-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-gold">{entry.label}</p>
              <p className="mt-1 text-[14px] text-ink">{entry.accountName}</p>
              <div className="mt-1 flex items-center justify-between gap-3">
                <span className="font-display text-[22px] tabular-nums text-ink">{entry.accountNumber}</span>
                <CopyButton value={entry.accountNumber.replace(/\s/g, '')} label="Copy account number" />
              </div>
            </div>
          ))}
          <p className="mt-4 flex items-center gap-2 text-[12px] text-muted">
            Put <strong className="font-bold text-ink">{order.reference}</strong> in the message if you can. <CopyButton value={order.reference} label="Copy reference" />
          </p>
        </div>
      </div>

      <div className="p-6 sm:p-8">
        <h3 className="text-[11px] font-bold uppercase tracking-[0.24em] text-ink">{resubmitting ? 'Replace your screenshot' : 'Upload your payment screenshot'}</h3>
        {order.payment_reject_reason ? (
          <p className="mt-4 flex items-start gap-2 border border-warning/30 bg-warning/5 p-3 text-[13px] text-warning">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {order.payment_reject_reason}
          </p>
        ) : null}

        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(event) => void choose(event.target.files?.[0])} />
        {preview ? (
          <div className="mt-5">
            <div className="relative mx-auto max-w-[260px] border border-line bg-paper p-2">
              <img src={preview} alt="Your payment screenshot" className="max-h-[420px] w-full object-contain" />
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <button type="button" onClick={() => fileRef.current?.click()} className="btn-outline" disabled={busy}>
                Choose another
              </button>
              <button type="button" onClick={() => void send()} className="btn-primary" disabled={busy}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                {busy ? 'Sending…' : 'Send screenshot'}
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="mt-5 flex w-full flex-col items-center justify-center gap-2 border border-dashed border-maroon/40 bg-maroon/[0.02] px-6 py-10 text-center transition hover:bg-maroon/[0.05]"
          >
            <ImagePlus className="h-8 w-8 text-maroon" strokeWidth={1.2} />
            <span className="text-[12px] font-bold uppercase tracking-[0.22em] text-maroon">Choose screenshot</span>
            <span className="text-[12px] text-muted">JPG or PNG from your gallery</span>
          </button>
        )}
        {error ? (
          <p className="field-error" role="alert">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}

function Details({ order }: { order: PublicOrder }) {
  const isDelivery = order.fulfillment === 'delivery';
  return (
    <div className="border border-line bg-white p-6 sm:p-8">
      <div className="flex items-center justify-between">
        <h2 className="text-[11px] font-bold uppercase tracking-[0.24em] text-ink">Your order</h2>
        <span className="text-[12px] text-muted">{formatDateTime(order.created_at)}</span>
      </div>
      <ul className="mt-5 space-y-5">
        {order.lines.map((line, index) => (
          <li key={index} className="flex gap-4">
            <LineThumb line={{ productSlug: line.product_slug, selections: line.selections }} className="h-24 w-20" />
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-3">
                <p className="text-[12px] font-bold uppercase leading-5 tracking-[0.16em] text-maroon">
                  {line.product_name} {line.quantity > 1 ? <span className="text-muted">× {line.quantity}</span> : null}
                </p>
                <span className="shrink-0 text-[14px] tabular-nums">{formatPeso(line.line_total)}</span>
              </div>
              <dl className="mt-1.5 space-y-0.5 text-[13px] leading-5 text-muted">
                {line.details.map((detail) => (
                  <div key={detail.label} className="flex gap-1.5">
                    <dt className="shrink-0">{detail.label}:</dt>
                    <dd className="text-ink/80">{detail.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </li>
        ))}
      </ul>
      {order.status === 'pending' ? (
        <div className="mt-6 space-y-2 border-t border-line pt-5">
          <Row label="Subtotal" value={formatPeso(order.subtotal)} />
          <Row label={isDelivery ? 'Delivery fee' : 'Pickup'} value={isDelivery ? 'To be confirmed' : 'Free'} />
        </div>
      ) : order.status === 'paid' ? (
        <div className="mt-6 space-y-2 border-t border-line pt-5">
          <Row label="Order total" value={formatPeso(order.total)} />
          <Row label={isFullPayment(order) ? 'Paid in full' : 'Downpayment paid'} value={formatPeso(order.downpayment_amount)} />
          {order.total - order.downpayment_amount > 0 ? (
            <Row
              label={isDelivery ? `Balance · by ${formatDateLong(dayBefore(order.fulfillment_date))}` : 'Balance on pickup'}
              value={formatPeso(order.total - order.downpayment_amount)}
            />
          ) : null}
        </div>
      ) : null}

      <div className="mt-6 grid gap-5 border-t border-line pt-6 sm:grid-cols-2">
        <div className="flex gap-3">
          {isDelivery ? <Truck className="mt-0.5 h-5 w-5 shrink-0 text-gold" strokeWidth={1.4} /> : <Store className="mt-0.5 h-5 w-5 shrink-0 text-gold" strokeWidth={1.4} />}
          <div className="text-[14px] leading-6">
            <p className="font-bold">{isDelivery ? 'Delivery' : 'Pick up'} · {order.branch_name}</p>
            <p className="text-muted">{formatDateLong(order.fulfillment_date)}</p>
            <p className="text-muted">{isDelivery ? order.delivery_window : order.preferred_time || 'Any time'}</p>
          </div>
        </div>
        {isDelivery ? (
          <div className="flex gap-3">
            <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-gold" strokeWidth={1.4} />
            <div className="text-[14px] leading-6">
              <p className="font-bold">{order.recipient_name}</p>
              <p className="text-muted">{order.delivery_address}</p>
              {order.delivery_landmark ? <p className="text-muted">Landmark: {order.delivery_landmark}</p> : null}
              {order.delivery_lat !== null && order.delivery_lng !== null ? (
                <a href={googleMapsLink({ lat: order.delivery_lat, lng: order.delivery_lng })} target="_blank" rel="noreferrer" className="text-[11px] font-bold uppercase tracking-[0.16em] text-maroon underline-offset-4 hover:underline">
                  View pin
                </a>
              ) : null}
            </div>
          </div>
        ) : order.recipient_name && order.recipient_name !== order.customer_name ? (
          <div className="text-[14px] leading-6">
            <p className="font-bold">Picked up by</p>
            <p className="text-muted">{order.recipient_name}</p>
          </div>
        ) : null}
      </div>

      {order.card_message ? (
        <div className="mt-6 border-t border-line pt-6">
          <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-gold">Card message</p>
          <p className="mt-2 whitespace-pre-line font-display text-[21px] italic leading-snug text-ink">“{order.card_message}”</p>
        </div>
      ) : null}
    </div>
  );
}

function DemoControls({ order, reload }: { order: PublicOrder; reload: () => void }) {
  const [fee, setFee] = useState(order.fulfillment === 'delivery' ? 150 : 0);
  const [err, setErr] = useState('');
  const run = (fn: () => void) => {
    try {
      setErr('');
      fn();
      reload();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    }
  };
  return (
    <div className="mt-10 border-2 border-dashed border-gold/60 bg-gold/5 p-5">
      <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-gold">Preview mode · simulate the shop's side</p>
      <p className="mt-1 text-[12px] text-muted">In the live site these happen in the back office. Here you can click through the whole flow.</p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {order.status === 'pending' ? (
          <>
            {order.fulfillment === 'delivery' ? (
              <input type="number" min={0} value={fee} onChange={(e) => setFee(Number(e.target.value))} className="field-box w-28 py-2" aria-label="Delivery fee" />
            ) : null}
            <button type="button" className="btn-outline min-h-[40px] px-4" onClick={() => run(() => demoStaff.confirm(order.token, fee))}>
              Confirm order
            </button>
          </>
        ) : null}
        {order.status === 'payment_submitted' ? (
          <>
            <button type="button" className="btn-outline min-h-[40px] px-4" onClick={() => run(() => demoStaff.verify(order.token))}>
              Verify payment
            </button>
            <button type="button" className="btn-outline min-h-[40px] px-4" onClick={() => run(() => demoStaff.reject(order.token))}>
              Ask for new screenshot
            </button>
          </>
        ) : null}
        {order.status === 'confirmed' ? (
          <button type="button" className="btn-outline min-h-[40px] px-4" onClick={() => run(() => demoStaff.expireNow(order.token))}>
            Let it expire
          </button>
        ) : null}
        {order.status === 'paid' && order.fulfillment === 'delivery' && !order.out_for_delivery_at ? (
          <button type="button" className="btn-outline min-h-[40px] px-4" onClick={() => run(() => demoStaff.outForDelivery(order.token))}>
            Mark out for delivery
          </button>
        ) : null}
        {order.status !== 'cancelled' && order.status !== 'expired' ? (
          <button type="button" className="min-h-[40px] px-4 text-[11px] font-bold uppercase tracking-[0.2em] text-danger" onClick={() => run(() => demoStaff.cancel(order.token))}>
            Cancel
          </button>
        ) : null}
      </div>
      {err ? <p className="mt-2 text-[12px] text-danger">{err}</p> : null}
    </div>
  );
}

/** After the customer has paid: where to send questions (the shop's main Facebook page). */
function MessageUsCard({ reference }: { reference: string }) {
  const { availability } = useShop();
  const url = availability.settings.facebookUrl;
  if (!url) return null;
  return (
    <div className="border border-line bg-white p-6 text-center sm:p-8">
      <p className="eyebrow text-gold">Questions about your order?</p>
      <p className="mx-auto mt-3 max-w-md text-[14px] leading-6 text-ink/85">
        Message us on our Facebook page and include your reference <strong className="whitespace-nowrap font-bold">{reference}</strong> so we can find your order quickly.
      </p>
      <a href={url} target="_blank" rel="noreferrer" className="btn-primary mt-5 inline-flex items-center gap-2">
        <FacebookIcon className="h-4 w-4" />
        Message us on Facebook
      </a>
    </div>
  );
}

export default function OrderPage() {
  const { token = '' } = useParams();
  const location = useLocation();
  const justPlaced = Boolean((location.state as { justPlaced?: boolean } | null)?.justPlaced);
  const [order, setOrder] = useState<PublicOrder | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const next = await api.getOrder(token);
      setOrder(next);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError('Could not load your order.', 0));
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    document.title = 'Your order — Papers & Petals';
    if (!isWellFormedToken(token)) {
      setLoading(false);
      setError(new ApiError('We could not find that order.', 404));
      return;
    }
    void load();
  }, [load, token]);

  // Keep the page fresh while we're waiting on the shop.
  useEffect(() => {
    if (!order || !['pending', 'payment_submitted', 'confirmed'].includes(order.status)) return;
    const timer = setInterval(() => void load(), 60_000);
    const onVisible = () => document.visibilityState === 'visible' && void load();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [order, load]);

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16">
        <div className="skeleton mx-auto h-6 w-40" />
        <div className="skeleton mx-auto mt-6 h-12 w-72" />
        <div className="skeleton mt-12 h-80 w-full" />
      </div>
    );
  }

  if (error || !order) {
    if (error?.status === 404) {
      return <NotFound title="Order not found" body="Please check the link in your email. If it still doesn't open, message us with your order reference." />;
    }
    return (
      <div className="px-6 py-24 text-center">
        <p className="text-[15px] text-muted">{error?.message}</p>
        <button type="button" onClick={() => void load()} className="btn-outline mt-6">
          Try again
        </button>
      </div>
    );
  }

  const copy = heroCopy(order);
  const showPayment = order.status === 'confirmed' || order.status === 'payment_submitted';
  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';

  return (
    <>
      <section className="relative overflow-hidden bg-[radial-gradient(120%_90%_at_50%_0%,var(--pp-maroon-soft)_0%,var(--pp-maroon)_45%,var(--pp-maroon-deep)_100%)] px-6 pb-12 pt-12 text-center text-cream sm:pt-16">
        <Monogram className="pointer-events-none absolute -right-20 -top-12 h-[360px] w-auto opacity-[0.07]" />
        <div className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-cream/40 ${justPlaced ? 'animate-pop' : ''}`}>{copy.icon}</div>
        <p className="eyebrow mt-6 text-gold">{copy.eyebrow}</p>
        <h1 className="mx-auto mt-4 max-w-2xl font-display text-[40px] leading-[1.05] sm:text-[56px]">{copy.title}</h1>
        <p className="mx-auto mt-5 max-w-lg text-[15px] leading-7 text-cream/80">{copy.body}</p>
        <div className="mt-6 inline-flex items-center gap-3 border border-cream/25 px-4 py-2">
          <span className="text-[10px] font-bold uppercase tracking-[0.24em] text-cream/60">Reference</span>
          <span className="font-display text-[20px] tracking-[0.08em]">{order.reference}</span>
        </div>
        <Timeline status={order.status} />
      </section>

      <div className="mx-auto max-w-3xl px-4 pb-16 pt-10 sm:px-6">
        {order.status === 'paid' && order.fulfillment === 'delivery' && order.out_for_delivery_at ? (
          <p className="mb-6 flex items-center gap-3 border border-success/30 bg-success/5 p-4 text-[14px] text-success">
            <PackageCheck className="h-5 w-5" strokeWidth={1.5} /> Out for delivery since {formatDateTime(order.out_for_delivery_at)}.
          </p>
        ) : null}

        <div className="space-y-6">
          {showPayment ? <PaymentPanel order={order} onUpdated={setOrder} /> : null}
          {order.status === 'payment_submitted' && order.payment_proof_url ? (
            <div className="flex items-center gap-4 border border-line bg-white p-4">
              <img src={order.payment_proof_url} alt="Your uploaded screenshot" className="h-20 w-16 border border-line object-cover" />
              <div className="text-[13px] leading-5">
                <p className="font-bold text-ink">Screenshot received</p>
                <p className="text-muted">{order.payment_submitted_at ? formatDateTime(order.payment_submitted_at) : ''} · waiting for staff to verify</p>
              </div>
            </div>
          ) : null}
          {order.fulfillment === 'delivery' &&
          order.total - order.downpayment_amount > 0 &&
          (order.status === 'confirmed' || order.status === 'payment_submitted' || order.status === 'paid') ? (
            <p className="flex items-start gap-3 border border-gold/50 bg-gold/10 p-4 text-[13px] leading-6 text-ink" role="note">
              <AlertCircle className="mt-1 h-4 w-4 shrink-0 text-maroon" strokeWidth={1.8} />
              <span>
                <strong className="font-bold">Balance reminder.</strong> {balanceRuleText(order.fulfillment_date)} Message us on Facebook with your reference to settle it.
              </span>
            </p>
          ) : null}
          {order.status === 'payment_submitted' || order.status === 'paid' ? <MessageUsCard reference={order.reference} /> : null}
          <Details order={order} />
        </div>

        <div className="mt-10 text-center">
          <Flourish className="mx-auto w-40 text-gold" />
          <p className="mx-auto mt-6 max-w-md text-[13px] leading-6 text-muted">
            This page is private to you — anyone with the link can see it, so share it only with people you trust.
          </p>
          <div className="mt-4 flex justify-center">
            <CopyButton value={shareUrl} label="Copy this page's link" />
          </div>
          <Link to="/" className="mt-8 inline-block text-[11px] font-bold uppercase tracking-[0.22em] text-maroon underline-offset-4 hover:underline">
            Back to the shop
          </Link>
        </div>

        {IS_DEMO ? <DemoControls order={order} reload={() => void load()} /> : null}
      </div>
    </>
  );
}
