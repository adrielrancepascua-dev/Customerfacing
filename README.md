# Papers & Petals — Customer Ordering Site

Mobile-first pre-order site for **Papers & Petals** (Dagupan, San Carlos, Urdaneta).
Customers build a bouquet, check out with **₱0 due today**, and pay the downpayment only after
the shop confirms. It shares the Supabase project of the back office
(`cafe-flowershop`), where staff confirm orders and check payments under **Online orders**.

Scope and rules: see [`SPEC.md`](SPEC.md) and [`CLAUDE.md`](CLAUDE.md).

## How an order moves

```
pending ──staff confirms + sets delivery fee──▶ confirmed ──customer uploads screenshot──▶ payment_submitted
   │                                              │  ▲                                          │
   │                                              │  └──────── staff rejects (reason) ◀─────────┤
   │                                   deadline passes ▼                                         ▼
   └──▶ cancelled ◀──────────────────────────── expired ──staff re-opens──▶ confirmed      paid ──▶ out for delivery
```

- Stock and date slots count only **paid** orders (`flower_online_booked_counts`).
- Unpaid orders expire after the payment window (default 24 h): checked lazily on every read plus a daily Vercel cron.
- A database trigger blocks illegal status jumps and writes the audit trail (`flower_online_order_events`).
- The customer's order page lives at a private link `/order/<token>`. No account is needed.
- Emails (confirmed, screenshot rejected, paid, out for delivery) are sent by the back office through Resend or Brevo. There are no SMS messages.

## Stack

React 19, Vite, TypeScript, Tailwind v4, react-router, Supabase, and Vercel functions in `api/`. This is the same stack as the back office.
`shared/` is plain TypeScript used by both the browser and the API, so prices are always
**re-computed on the server** from the catalog and the browser's prices are ignored.

| Where | What |
|--|--|
| `src/theme/theme.css` | **All brand colours and fonts**, in one file |
| `shared/catalog.ts` | Products, prices, wrapper colours, flower colours, add-ons |
| `shared/settings.ts` | Default event, cutoff, dates, daily cap, downpayment %, payment accounts |
| `shared/branches.ts` | Branch ids (must match `flower_branches`) |
| `supabase/add_online_orders.sql` | Tables, trigger, RPCs, RLS, private payment bucket |
| `api/` | `availability`, `order-create`, `order`, `order-payment`, `cron-expire` |

## Run locally

```bash
npm install
npm run demo     # full flow in the browser, no backend (data in localStorage)
npm test         # pricing, validation and state-machine tests
npm run build
```

Demo mode shows a **"Preview mode"** box on the order page that simulates the shop's side
(confirm, verify, reject, expire, out for delivery), so the whole order-to-payment flow can be clicked through on a phone.

## Go live

1. In the back-office Supabase project, run `supabase/add_online_orders.sql` in the SQL editor. The same file is in the back-office repo, and re-running it is safe.
2. Create a Vercel project for this repo and set these env vars:

   | Var | |
   |--|--|
   | `SUPABASE_URL` | same project as the back office |
   | `SUPABASE_SERVICE_ROLE_KEY` | server only, never exposed to the browser |
   | `CRON_SECRET` | any long random string (Vercel sends it to `/api/cron-expire`) |
   | `RATE_LIMIT_SALT` | any long random string (hashes customer IPs) |
   | `VITE_GOOGLE_MAPS_API_KEY` | optional: Google map picker; otherwise OpenStreetMap |

3. In the **back office** Vercel project, add `ONLINE_SHOP_URL` (this site's URL), `RESEND_API_KEY` or `BREVO_API_KEY`, and `ONLINE_ORDER_EMAIL_FROM` (see the back-office README).
4. Admins set the occasion, cutoff, dates, daily cap and downpayment % in the back office under **Online orders → Settings**.
5. Before launch, place a real order on a phone and take it all the way to *paid* with real staff.

## Placeholders to replace (waiting on the client)

Everything marked `PLACEHOLDER` in `shared/catalog.ts` and `shared/settings.ts`:

- Product list and **all prices**, wrapper colours and add-ons
- Payment accounts and QR images (GCash/bank), contact email, social links
- Real product photos (bouquets are illustrated with SVG until then)
- Domain name

## Spam protection

Hidden honeypot field, minimum fill time, at most 6 orders per IP per hour and 4 open orders per email, payment screenshots up to 3.5 MB (images only).
Order links use unguessable 256-bit tokens, and the contact details on the order page are masked.
