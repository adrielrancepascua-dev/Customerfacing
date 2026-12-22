import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle, Check, ChevronDown, Loader2, Lock, MapPin, Store, Truck } from 'lucide-react';
import { BRANCHES, findBranch } from '../../shared/branches';
import {
  formatDateLong,
  formatPeso,
  LIMITS,
  balanceRuleText,
  PICKUP_TIMES,
  normalizeCheckout,
  validateCheckout,
  type CheckoutErrors,
  type CheckoutInput,
  type Fulfillment,
} from '../../shared/orders';
import { capFor, isDateFull, isOrderingClosed } from '../../shared/settings';
import { WaxSeal } from '../components/Brand';
import MapPicker from '../components/MapPicker';
import PageHeader from '../components/PageHeader';
import TermsContent from '../components/TermsContent';
import { api, ApiError } from '../lib/api';
import { useBag } from '../lib/bag';
import { useShop } from '../lib/shop';
import { useStickyBarSpace } from '../lib/sticky-bar';
import { LineThumb } from './BagPage';

const DRAFT_KEY = 'pp_checkout_draft_v1';

type Draft = Omit<CheckoutInput, 'lines' | 'website' | 'startedAt'>;

const EMPTY: Draft = {
  branchId: '',
  fulfillment: 'pickup',
  date: '',
  preferredTime: '',
  customerName: '',
  email: '',
  emailConfirm: '',
  mobile: '',
  recipientName: '',
  recipientMobile: '',
  address: '',
  landmark: '',
  lat: null,
  lng: null,
  cardMessage: '',
  notes: '',
  paymentPlan: 'downpayment',
};

function loadDraft(): Draft {
  try {
    return { ...EMPTY, ...(JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? '{}') as Partial<Draft>) };
  } catch {
    return EMPTY;
  }
}

function Section({ step, title, children, id }: { step: string; title: string; children: ReactNode; id?: string }) {
  return (
    <section id={id} className="scroll-mt-28 border-t border-line pt-8">
      <div className="mb-6 flex items-baseline gap-4">
        <span className="font-display text-[30px] italic leading-none text-gold">{step}</span>
        <h2 className="font-display text-[28px] leading-none text-ink sm:text-[32px]">{title}</h2>
      </div>
      {children}
    </section>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="field-error" role="alert">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.8} />
      {message}
    </p>
  );
}

function Field({
  label,
  error,
  hint,
  children,
  optional,
}: {
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
  optional?: boolean;
}) {
  return (
    <label className="block">
      <span className="field-label">
        {label} {optional ? <span className="font-normal normal-case tracking-normal text-muted/70">(optional)</span> : null}
      </span>
      {children}
      {hint && !error ? <span className="mt-1.5 block text-[12px] text-muted">{hint}</span> : null}
      <FieldError message={error} />
    </label>
  );
}

function ChoiceCard({
  active,
  onClick,
  children,
  disabled,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      disabled={disabled}
      onClick={onClick}
      className={`relative w-full border p-4 text-left transition duration-300 disabled:cursor-not-allowed disabled:opacity-45 ${
        active ? 'border-maroon bg-maroon/[0.04] shadow-[inset_0_0_0_1px_var(--pp-maroon)]' : 'border-line bg-white hover:border-maroon/40'
      }`}
    >
      {active ? (
        <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-maroon text-cream">
          <Check className="h-3 w-3" strokeWidth={3} />
        </span>
      ) : null}
      {children}
    </button>
  );
}

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { lines, subtotal, clear } = useBag();
  const { availability, branchId: preferredBranch, setBranchId, refresh } = useShop();
  const { settings, booked } = availability;
  const [draft, setDraft] = useState<Draft>(() => {
    const loaded = loadDraft();
    return { ...loaded, branchId: loaded.branchId || preferredBranch };
  });
  const [website, setWebsite] = useState('');
  const startedAt = useRef(Date.now());
  const [attempted, setAttempted] = useState(false);
  const [serverErrors, setServerErrors] = useState<CheckoutErrors>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [agreed, setAgreed] = useState(false);
  useStickyBarSpace(lines.length > 0);

  useEffect(() => {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  }, [draft]);

  useEffect(() => {
    document.title = 'Checkout — Papers & Petals';
  }, []);

  const input: CheckoutInput = useMemo(
    () =>
      normalizeCheckout({
        ...draft,
        lines: lines.map((line) => ({ productSlug: line.productSlug, quantity: line.quantity, selections: line.selections })),
        website,
        startedAt: startedAt.current,
      }),
    [draft, lines, website],
  );
  const clientErrors = useMemo(() => validateCheckout(input, settings, booked), [input, settings, booked]);
  const errors: CheckoutErrors = attempted ? { ...clientErrors, ...serverErrors } : serverErrors;
  const branch = findBranch(draft.branchId);
  const isDelivery = draft.fulfillment === 'delivery';
  const closed = isOrderingClosed(settings);

  if (lines.length === 0 && !submitting) return <Navigate to="/bag" replace />;

  function set<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
    setServerErrors((current) => {
      if (!(key in current)) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  async function submit() {
    setAttempted(true);
    setFormError('');
    const problems = Object.keys(clientErrors);
    if (problems.length > 0 || !agreed) {
      const firstKey = problems[0] ?? 'agree';
      const target = document.querySelector(`[data-field="${firstKey}"]`) ?? document.querySelector('[data-field="agree"]');
      target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (problems.length === 0 && !agreed) setFormError('Please read and agree to the Terms & Conditions to place your order.');
      return;
    }
    setSubmitting(true);
    try {
      const { token } = await api.createOrder(input);
      sessionStorage.removeItem(DRAFT_KEY);
      clear();
      void refresh();
      navigate(`/order/${token}`, { replace: true, state: { justPlaced: true } });
    } catch (error) {
      if (error instanceof ApiError) {
        setFormError(error.message);
        if (error.fields) setServerErrors(error.fields as CheckoutErrors);
        if (error.status === 422 || error.status === 409) void refresh();
      } else {
        setFormError('Something went wrong. Please try again.');
      }
      setSubmitting(false);
    }
  }

  return (
    <>
    <PageHeader eyebrow={settings.eventName} title={<>Your <em>order</em></>}>
      No payment today — we'll confirm your order and email you a private link to pay.
    </PageHeader>
    <div className="mx-auto max-w-6xl px-5 pb-16 pt-2 sm:px-8 sm:pt-4">

      <form
        className="mt-12 lg:grid lg:grid-cols-[1fr_380px] lg:gap-14"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
        noValidate
      >
        <div className="space-y-12">
          {/* Honeypot: hidden from people, irresistible to bots. */}
          <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <label>
              Website
              <input tabIndex={-1} autoComplete="off" value={website} onChange={(event) => setWebsite(event.target.value)} name="website" />
            </label>
          </div>

          <Section step="I" title="Your branch">
            <div className="grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Branch" data-field="branchId">
              {BRANCHES.map((item) => (
                <ChoiceCard
                  key={item.id}
                  active={draft.branchId === item.id}
                  onClick={() => {
                    set('branchId', item.id);
                    setBranchId(item.id);
                    set('lat', null);
                    set('lng', null);
                  }}
                >
                  <MapPin className="h-5 w-5 text-gold" strokeWidth={1.4} />
                  <span className="mt-2 block font-display text-[24px] leading-tight text-ink">{item.name}</span>
                  <span className="block text-[12px] text-muted">{item.area}</span>
                </ChoiceCard>
              ))}
            </div>
            <FieldError message={errors.branchId} />
          </Section>

          <Section step="II" title="Pickup or delivery">
            <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Pickup or delivery">
              {(['pickup', 'delivery'] as Fulfillment[]).map((mode) => (
                <ChoiceCard key={mode} active={draft.fulfillment === mode} onClick={() => set('fulfillment', mode)}>
                  {mode === 'pickup' ? <Store className="h-6 w-6 text-maroon" strokeWidth={1.3} /> : <Truck className="h-6 w-6 text-maroon" strokeWidth={1.3} />}
                  <span className="mt-3 block font-display text-[24px] leading-tight text-ink">{mode === 'pickup' ? 'Pick up' : 'Delivery'}</span>
                  <span className="mt-1 block text-[12px] leading-5 text-muted">
                    {mode === 'pickup' ? `7 AM – 5 PM at ${branch?.name ?? 'your branch'}` : `${settings.deliveryWindow}, fee set by branch`}
                  </span>
                </ChoiceCard>
              ))}
            </div>
          </Section>

          <Section step="III" title="When">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Date" data-field="date">
              {settings.fulfillmentDates.map((date) => {
                const full = draft.branchId ? isDateFull(settings, booked, draft.branchId, date) : false;
                const left = draft.branchId ? capFor(settings, draft.branchId, date) - (booked[`${draft.branchId}|${date}`] ?? 0) : null;
                const [weekday, rest] = formatDateLong(date).split(', ');
                return (
                  <ChoiceCard key={date} active={draft.date === date} disabled={full} onClick={() => set('date', date)}>
                    <span className="block text-[10px] font-bold uppercase tracking-[0.24em] text-muted">{weekday}</span>
                    <span className="mt-1 block font-display text-[26px] leading-none text-ink">{rest}</span>
                    <span className={`mt-2 block text-[11px] ${full ? 'text-danger' : left !== null && left <= 10 ? 'text-warning' : 'text-muted'}`}>
                      {full ? 'Fully booked' : left !== null && left <= 10 ? `Only ${left} slots left` : 'Available'}
                    </span>
                  </ChoiceCard>
                );
              })}
            </div>
            <FieldError message={errors.date} />
            <div className="mt-6">
              {isDelivery ? (
                <p className="flex items-start gap-2 bg-paper p-4 text-[13px] leading-6 text-ink/80">
                  <Truck className="mt-0.5 h-4 w-4 shrink-0 text-maroon" strokeWidth={1.5} />
                  We deliver between <strong className="font-bold">{settings.deliveryWindow}</strong> on your chosen day. We can't promise an exact time, but we'll email you when it's on the way.
                </p>
              ) : (
                <div data-field="preferredTime">
                <Field label="Pickup time" error={errors.preferredTime} hint={settings.pickupNote}>
                  <select
                    className="field-box"
                    value={draft.preferredTime}
                    onChange={(event) => set('preferredTime', event.target.value)}
                  >
                    <option value="" disabled>
                      Choose a time
                    </option>
                    {PICKUP_TIMES.map((time) => (
                      <option key={time} value={time}>
                        {time}
                      </option>
                    ))}
                  </select>
                </Field>
                </div>
              )}
            </div>
          </Section>

          {isDelivery ? (
            <Section step="IV" title="Deliver to">
              <div className="grid gap-6 sm:grid-cols-2">
                <div data-field="recipientName">
                  <Field label="Recipient's name" error={errors.recipientName}>
                    <input className="field-box" value={draft.recipientName} maxLength={LIMITS.name} autoComplete="off" onChange={(event) => set('recipientName', event.target.value)} />
                  </Field>
                </div>
                <div data-field="recipientMobile">
                  <Field label="Recipient's mobile" error={errors.recipientMobile} hint="So our rider can reach them.">
                    <input className="field-box" value={draft.recipientMobile} inputMode="tel" autoComplete="off" placeholder="0917 123 4567" onChange={(event) => set('recipientMobile', event.target.value)} />
                  </Field>
                </div>
              </div>
              <div className="mt-7" data-field="lat">
                <span className="field-label">Drop a pin</span>
                <MapPicker
                  key={draft.branchId || 'none'}
                  value={draft.lat !== null && draft.lng !== null ? { lat: draft.lat, lng: draft.lng } : null}
                  center={branch ?? BRANCHES[0]}
                  invalid={Boolean(errors.lat)}
                  onChange={(point) => {
                    set('lat', point.lat);
                    set('lng', point.lng);
                  }}
                />
                <FieldError message={errors.lat} />
              </div>
              <div className="mt-7 grid gap-6" data-field="address">
                <Field label="Full address" error={errors.address}>
                  <textarea
                    className="field-box min-h-[88px] resize-y"
                    value={draft.address}
                    maxLength={LIMITS.address}
                    onChange={(event) => set('address', event.target.value)}
                    placeholder="House no., street, barangay, city"
                  />
                </Field>
              </div>
              <div className="mt-6" data-field="landmark">
                <Field label="Landmark" error={errors.landmark} hint="e.g. beside the blue gate, across 7-Eleven">
                  <input className="field-box" value={draft.landmark} maxLength={LIMITS.landmark} onChange={(event) => set('landmark', event.target.value)} />
                </Field>
              </div>
            </Section>
          ) : (
            <Section step="IV" title="Who's picking up">
              <div className="grid gap-6 sm:grid-cols-2">
                <Field label="Name of person picking up" optional hint="Leave blank if it's you.">
                  <input className="field-box" value={draft.recipientName} maxLength={LIMITS.name} onChange={(event) => set('recipientName', event.target.value)} />
                </Field>
                <Field label="Their mobile" optional>
                  <input className="field-box" value={draft.recipientMobile} inputMode="tel" placeholder="0917 123 4567" onChange={(event) => set('recipientMobile', event.target.value)} />
                </Field>
              </div>
            </Section>
          )}

          <Section step="V" title="A few words">
            <Field label="Card message" optional hint={`${draft.cardMessage.length}/${LIMITS.cardMessage} — we'll handwrite it on a card.`}>
              <textarea
                className="field-box min-h-[110px] resize-y font-display text-[19px] italic"
                value={draft.cardMessage}
                maxLength={LIMITS.cardMessage}
                onChange={(event) => set('cardMessage', event.target.value)}
                placeholder="To my favourite person…"
              />
            </Field>
            <div className="mt-6">
              <Field label="Notes for the florist" optional>
                <textarea className="field-box min-h-[80px] resize-y" value={draft.notes} maxLength={LIMITS.notes} onChange={(event) => set('notes', event.target.value)} placeholder="Allergies, surprises, anything we should know" />
              </Field>
            </div>
          </Section>

          <Section step="VI" title="Your details">
            <div className="grid gap-6 sm:grid-cols-2">
              <div className="sm:col-span-2" data-field="customerName">
                <Field label="Your name" error={errors.customerName}>
                  <input className="field-box" value={draft.customerName} maxLength={LIMITS.name} autoComplete="name" onChange={(event) => set('customerName', event.target.value)} />
                </Field>
              </div>
              <div data-field="email">
                <Field label="Email" error={errors.email} hint="We'll send your order link here.">
                  <input className="field-box" type="email" inputMode="email" autoComplete="email" value={draft.email} maxLength={LIMITS.email} onChange={(event) => set('email', event.target.value)} />
                </Field>
              </div>
              <div data-field="emailConfirm">
                <Field label="Confirm email" error={errors.emailConfirm}>
                  <input
                    className="field-box"
                    type="email"
                    inputMode="email"
                    autoComplete="off"
                    value={draft.emailConfirm}
                    maxLength={LIMITS.email}
                    onChange={(event) => set('emailConfirm', event.target.value)}
                  />
                </Field>
              </div>
              <div className="sm:col-span-2" data-field="mobile">
                <Field label="Mobile number" error={errors.mobile} hint="A backup in case we can't reach you by email.">
                  <input className="field-box" inputMode="tel" autoComplete="tel" placeholder="0917 123 4567" value={draft.mobile} onChange={(event) => set('mobile', event.target.value)} />
                </Field>
              </div>
            </div>
          </Section>
        </div>

        {/* Summary */}
        <aside className="mt-12 lg:mt-0">
          <div className="lg:sticky lg:top-28">
            <div className="laid-paper relative mt-6 border border-line p-6 pt-10 shadow-[0_20px_40px_-28px_rgba(61,10,15,0.45)]">
              <WaxSeal className="absolute -top-7 left-1/2 h-14 w-14 -translate-x-1/2" />
              <h2 className="text-center font-display text-[24px] italic leading-none text-maroon">Order summary</h2>
              <ul className="mt-5 space-y-4">
                {lines.map((line) => (
                  <li key={line.id} className="flex gap-3">
                    <LineThumb line={line} className="h-16 w-14" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-bold uppercase leading-4 tracking-[0.14em] text-maroon">
                        {line.name} {line.quantity > 1 ? <span className="text-muted">× {line.quantity}</span> : null}
                      </p>
                      <p className="mt-1 truncate text-[12px] text-muted">{line.details.map((detail) => detail.value).join(' · ')}</p>
                    </div>
                    <span className="shrink-0 text-[14px] tabular-nums">{formatPeso(line.unitPrice * line.quantity)}</span>
                  </li>
                ))}
              </ul>
              <div className="my-5 h-px bg-line" />
              <div className="space-y-2 text-[14px]">
                <div className="flex justify-between">
                  <span className="text-muted">Subtotal</span>
                  <span className="tabular-nums">{formatPeso(subtotal)}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-muted">{isDelivery ? 'Delivery fee' : 'Pickup'}</span>
                  <span className="text-right text-muted">{isDelivery ? 'Set by branch' : 'Free'}</span>
                </div>
              </div>
              <div className="my-5 h-px bg-line" />
              <div className="flex items-baseline justify-between">
                <span className="text-[11px] font-bold uppercase tracking-[0.22em]">Due today</span>
                <span className="font-display text-[30px] leading-none text-maroon">₱0</span>
              </div>
              <div className="mt-6" role="radiogroup" aria-label="How would you like to pay?">
                <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-ink">How would you like to pay?</p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {[
                    { id: 'downpayment' as const, title: `${settings.downpaymentPercent}% downpayment`, note: isDelivery ? 'Rest by the day before' : 'Rest on pickup' },
                    { id: 'full' as const, title: 'Full payment', note: 'Nothing to pay on the day' },
                  ].map((plan) => {
                    const active = draft.paymentPlan === plan.id;
                    return (
                      <button
                        key={plan.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => set('paymentPlan', plan.id)}
                        className={`border px-3 py-3 text-left transition ${
                          active ? 'border-maroon bg-maroon text-cream' : 'border-line bg-white text-ink hover:border-maroon/50'
                        }`}
                      >
                        <span className="block text-[12px] font-bold uppercase tracking-[0.12em]">{plan.title}</span>
                        <span className={`mt-1 block text-[11px] ${active ? 'text-cream/75' : 'text-muted'}`}>{plan.note}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              {isDelivery && draft.paymentPlan === 'downpayment' ? (
                <p className="mt-3 flex items-start gap-2 border border-gold/50 bg-gold/10 p-3 text-[12px] leading-5 text-ink" role="note">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-maroon" strokeWidth={1.8} />
                  <span>{balanceRuleText(draft.date)}</span>
                </p>
              ) : null}
              <p className="mt-3 text-[12px] leading-5 text-muted">
                After we confirm (within {settings.confirmTargetHours} hrs), you'll have {settings.paymentWindowHours} hrs to pay{' '}
                {draft.paymentPlan === 'full' ? 'the full amount' : `the ${settings.downpaymentPercent}% downpayment`}.
              </p>

              <details className="group mt-6 border border-line bg-white/60">
                <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-[11px] font-bold uppercase tracking-[0.22em] text-ink [&::-webkit-details-marker]:hidden">
                  Read the terms &amp; conditions
                  <ChevronDown className="h-4 w-4 text-maroon transition group-open:rotate-180" strokeWidth={1.5} />
                </summary>
                <TermsContent className="max-h-80 overflow-y-auto border-t border-line px-4 py-4 text-[13px] leading-[1.6]" />
              </details>

              <label className="mt-4 flex cursor-pointer items-start gap-3 text-[13px] leading-5 text-ink/85" data-field="agree">
                <input type="checkbox" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--pp-maroon)]" />
                <span>
                  I have read and agree to the{' '}
                  <Link to="/terms" target="_blank" rel="noreferrer" className="font-bold text-maroon underline">
                    Terms &amp; Conditions
                  </Link>
                  , and I understand my bouquet is only reserved once my payment is verified.
                </span>
              </label>

              {formError ? (
                <p className="mt-4 flex items-start gap-2 border border-danger/30 bg-danger/5 p-3 text-[13px] text-danger" role="alert">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  {formError}
                </p>
              ) : null}
              {attempted && Object.keys(clientErrors).length > 0 ? (
                <p className="mt-4 text-[13px] text-danger">Please complete the highlighted fields.</p>
              ) : null}

              <button type="submit" disabled={submitting || closed} className="btn-primary mt-6 hidden w-full lg:flex">
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" strokeWidth={1.5} />}
                {submitting ? 'Placing order…' : 'Place order'}
              </button>
            </div>
            <Link to="/bag" className="mt-5 block text-center text-[11px] font-bold uppercase tracking-[0.22em] text-maroon underline-offset-4 hover:underline">
              Back to bag
            </Link>
          </div>
        </aside>

        <div className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ivory/95 px-4 pt-3 backdrop-blur-md lg:hidden">
          <button type="submit" disabled={submitting || closed} className="btn-primary w-full">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" strokeWidth={1.5} />}
            {submitting ? 'Placing order…' : 'Place order · ₱0 today'}
          </button>
        </div>
      </form>
    </div>
    </>
  );
}
