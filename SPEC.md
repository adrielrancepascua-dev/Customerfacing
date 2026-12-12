# Papers & Petals - Customer Ordering Site (SPEC)

Read this fully before writing any code. Ask the developer about anything in "Open questions" instead of guessing.

## 1. What this is
A limited-time, customer-facing ordering site for Papers & Petals (multi-branch flower shop, 3 branches), used for Valentine's Day and Mother's Day each year. Orders flow into the EXISTING back office (live POS/inventory system, same stack and UI language). Do not rebuild the back office; extend it.

Phase 1 (deadline: live before Valentine's Day): customer site + admin confirmation screens + back office optimization.
Phase 2 (after Valentine's): basic attendance feature (separate scope, see section 9).

## 2. Brand and design
- Brand color is maroon. Match the existing back office look (maroon logo, serif headings, soft cream/white cards).
- Aesthetic, polished, mobile-first (most customers order from phones).
- Design reference the client likes: figvinefloralstudio.com (not reviewed yet; developer will share screenshots).
- Keep theme colors in one config/CSS-variable file so the palette can change next season.

## 3. Products (NOT categories)
Each bouquet type is ONE product with its own option form. Examples:
- Local Rose Bouquet, China Rose, Ecuadorian Rose, Sunflower, Carnation, Tulip, Mixed Flower
- Thumbelina Bouquet (different options, see below)

Options per product type:
- **Stem-based bouquets (e.g. Tulip):** stems (6, 12, 18, 24), wrapper color (swatches), flower color quantities (Pink, White, Yellow, Orange, Violet with +/- steppers), flower add-ons (cards with photo, description, +/- stepper)
- **Thumbelina:** color theme, bouquet size, burlap color
- Per-product option sets must be data-driven (not hardcoded per page) so new products can be added next season.

Validation: flower color quantities must add up to the chosen stem count. Show a clear message otherwise.

## 4. Order flow
1. Customer picks branch (origin), product, options, add-ons.
2. Customer chooses **Pickup** (any time) or **Delivery** (no fixed time, between 7AM and 3PM).
3. Delivery: customer drops a Google Maps pin AND types a landmark/address.
4. Customer submits the order with NO payment. Order status: `pending`.
5. Branch staff reviews in the back office (target: within 12 hours), sets the delivery fee, confirms. Status: `confirmed`.
6. Customer is emailed a link to their order page (also visible at the same URL).
7. Order page shows: items, total, delivery fee, required downpayment, bank QR, and an upload button for the payment screenshot.
8. Customer uploads screenshot. Status: `payment_submitted`.
9. Staff views the screenshot in the back office and marks it verified. Status: `paid`. Customer page and email update.
10. If no downpayment within the deadline (default 24h after confirmation), status becomes `expired`.

Statuses: pending -> confirmed -> payment_submitted -> paid, plus expired and cancelled.
Staff verifies payment manually (no automated verification).

## 5. Rules
- Each order page uses a unique, hard-to-guess token in its URL (not a sequential ID).
- Hold stock and delivery slots only after downpayment is verified.
- Cutoff date and per-day order caps (configurable).
- Basic spam protection on the order form (rate limit, honeypot).
- Email is required at checkout with a "confirm email" field; also collect a mobile number as backup.
- Delivery fee is entered by branch staff. NO distance calculator, no live GPS tracking.
- Pickup orders: see open questions.

## 6. Notifications
- Email on: order confirmed (with order link), payment verified, out for delivery (optional, cheap to add).
- Use a transactional email service (Resend or Brevo free tier) sent from a Papers & Petals address, not a personal Gmail.
- Keep emails short: summary, total, downpayment, link, expiry deadline.
- SMS is OUT of scope (paid add-on later).

## 7. Back office changes
- New admin screens: pending orders queue per branch, confirm + set delivery fee, view payment screenshot + mark verified, expire/cancel.
- Optimization (limited to this list only): speed fixes on slow pages/queries, the new admin screens built to match existing UI, fixing known bugs, cleanup of old order photos (October and older).
- Any other change is a separate quote.

## 8. Out of scope (separate quote)
Live GPS tracking, automatic distance-based delivery fees, automated payment verification, SMS/Messenger automation, year-round store features, extra events beyond Valentine's and Mother's Day, new features after scope sign-off.

## 9. Phase 2: Attendance (after Valentine's launch)
Selfie on clock in and clock out, in/out times shown, daily list per branch, days counted for payday (a missed clock-out still counts, marked "no out"). Excludes hours, breaks, lates, and payroll.

## 10. Open questions (ask the developer, do not assume)
1. Final wrapper colors (some swatches in the client sketch were crossed out).
2. Complete product list and each product's exact options and prices.
3. Pricing model: per stem count? Are add-on prices fixed?
4. Is stock tracked per branch, or do staff adjust orders manually?
5. Do pickup orders still need staff confirmation?
6. Domain name and who owns the registration (should be under the business name).
7. Content deadline: when the client sends photos, prices, descriptions.
8. Design reference screenshots from figvinefloralstudio.com.

## 11. Build order (suggested)
1. Data model and order state machine (statuses above)
2. Product/option config (data-driven)
3. Customer order form with validation
4. Per-order page with token URL, payment upload
5. Admin confirmation, delivery fee, payment verification screens
6. Emails
7. Back office optimization pass
8. Mobile testing, then a full order-to-payment test with real staff before launch

Always test the full flow on a phone. Promise "tested and working", not "flawless".
