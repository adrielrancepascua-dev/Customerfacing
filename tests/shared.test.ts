import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findProduct, PRODUCTS } from '../shared/catalog.js';
import {
  canTransition,
  isValidMobile,
  isWellFormedToken,
  makeReference,
  makeToken,
  normalizeCheckout,
  validateCheckout,
} from '../shared/orders.js';
import { computeDownpayment, defaultSelections, priceBag, priceConfiguration, startingPrice, type Selections } from '../shared/pricing.js';
import { capFor, DEFAULT_SETTINGS, isDateFull, mergeSettings } from '../shared/settings.js';

const tulip = findProduct('tulip')!;

test('every product has a valid default configuration', () => {
  for (const product of PRODUCTS) {
    const priced = priceConfiguration(product, defaultSelections(product));
    assert.equal(priced.ok, true, `${product.slug}: ${JSON.stringify(priced.errors)}`);
    assert.ok(priced.unitPrice > 0, product.slug);
    assert.ok(startingPrice(product) <= priced.unitPrice, product.slug);
  }
});

test('flower colours must add up to the stem count', () => {
  const short = priceConfiguration(tulip, { stems: '12', wrapper: 'blush', colors: { pink: 5, white: 5 }, addons: {} });
  assert.equal(short.ok, false);
  assert.match(short.errors[0].message, /Add 2 more stems/);

  const over = priceConfiguration(tulip, { stems: '6', wrapper: 'blush', colors: { pink: 5, white: 5 }, addons: {} });
  assert.match(over.errors[0].message, /Remove 4 stems/);

  const ok = priceConfiguration(tulip, { stems: '12', wrapper: 'blush', colors: { pink: 6, violet: 6 }, addons: {} });
  assert.equal(ok.ok, true);
});

test('prices come from the catalog, including add-ons', () => {
  const priced = priceConfiguration(tulip, { stems: '12', wrapper: 'noir', colors: { pink: 12 }, addons: { 'ferrero-3': 2 } });
  assert.equal(priced.unitPrice, 2500 + 180 * 2);
});

test('unknown colours, wrappers and add-on limits are rejected', () => {
  assert.equal(priceConfiguration(tulip, { stems: '12', wrapper: 'gold', colors: { pink: 12 }, addons: {} }).ok, false);
  assert.equal(priceConfiguration(tulip, { stems: '12', wrapper: 'blush', colors: { blue: 12 }, addons: {} }).ok, false);
  assert.equal(priceConfiguration(tulip, { stems: '12', wrapper: 'blush', colors: { pink: 12 }, addons: { teddy: 9 } }).ok, false);
  assert.equal(priceConfiguration(tulip, { stems: '7', wrapper: 'blush', colors: { pink: 7 }, addons: {} }).ok, false);
});

test('priceBag ignores any price the browser sends', () => {
  const bag = priceBag([{ productSlug: 'tulip', quantity: 2, selections: { stems: '6', wrapper: 'ivory', colors: { yellow: 6 } }, unitPrice: 1 }]);
  assert.equal(bag.ok, true);
  assert.equal(bag.subtotal, 1350 * 2);
  assert.equal(priceBag([]).ok, false);
  assert.equal(priceBag([{ productSlug: 'nope', quantity: 1, selections: {} }]).ok, false);
  assert.equal(priceBag([{ productSlug: 'tulip', quantity: 0, selections: defaultSelections(tulip) }]).ok, false);
});

test('status machine only allows the documented transitions', () => {
  assert.ok(canTransition('pending', 'confirmed'));
  assert.ok(canTransition('confirmed', 'payment_submitted'));
  assert.ok(canTransition('payment_submitted', 'paid'));
  assert.ok(canTransition('confirmed', 'expired'));
  assert.ok(!canTransition('pending', 'paid'));
  assert.ok(!canTransition('cancelled', 'confirmed'));
  assert.ok(!canTransition('paid', 'pending'));
});

test('tokens are long and random; references are short', () => {
  const bytes = new Uint8Array(32).map((_, i) => (i * 37) % 256);
  const token = makeToken(bytes);
  assert.equal(token.length, 43);
  assert.ok(isWellFormedToken(token));
  assert.ok(!isWellFormedToken('12345'));
  assert.match(makeReference(new Uint8Array([1, 2, 3, 4, 5, 6])), /^PP-[2-9A-Z]{6}$/);
});

test('downpayment rounds up', () => {
  assert.equal(computeDownpayment(3931, 50), 1966);
  assert.equal(computeDownpayment(0, 50), 0);
});

test('checkout validation', () => {
  const base = normalizeCheckout({
    branchId: 'branch-dagupan',
    fulfillment: 'delivery',
    date: DEFAULT_SETTINGS.fulfillmentDates[0],
    customerName: 'Juan',
    email: 'juan@example.com',
    emailConfirm: 'JUAN@example.com ',
    mobile: '+63 917 123 4567',
    recipientName: 'Maria',
    recipientMobile: '09171112222',
    address: '12 Arellano St, Dagupan',
    landmark: 'Across the chapel',
    lat: 16.04,
    lng: 120.33,
    lines: [{ productSlug: 'tulip', quantity: 1, selections: defaultSelections(tulip) }],
  });
  const now = new Date('2027-01-10T00:00:00+08:00');
  assert.deepEqual(validateCheckout(base, DEFAULT_SETTINGS, {}, now), {});
  assert.equal(base.mobile, '09171234567');

  const mismatch = validateCheckout({ ...base, emailConfirm: 'x@example.com' }, DEFAULT_SETTINGS, {}, now);
  assert.ok(mismatch.emailConfirm);

  assert.ok(validateCheckout({ ...base, landmark: '' }, DEFAULT_SETTINGS, {}, now).landmark);

  const noPin = validateCheckout({ ...base, lat: null, lng: null }, DEFAULT_SETTINGS, {}, now);
  assert.ok(noPin.lat);

  const full = validateCheckout(base, { ...DEFAULT_SETTINGS, dailyCap: 1 }, { [`branch-dagupan|${base.date}`]: 1 }, now);
  assert.match(full.date ?? '', /fully booked/);

  const late = validateCheckout(base, DEFAULT_SETTINGS, {}, new Date('2027-02-12T08:00:00+08:00'));
  assert.ok(late.form);

  const pickupBase = { ...base, fulfillment: 'pickup' as const, lat: null, lng: null, recipientName: '', recipientMobile: '', address: '', landmark: '' };
  const pickup = validateCheckout({ ...pickupBase, preferredTime: '9:00 AM' }, DEFAULT_SETTINGS, {}, now);
  assert.deepEqual(pickup, {});
  assert.ok(validateCheckout(pickupBase, DEFAULT_SETTINGS, {}, now).preferredTime);
  assert.ok(validateCheckout({ ...pickupBase, preferredTime: '6:00 PM' }, DEFAULT_SETTINGS, {}, now).preferredTime);

  const mixed = findProduct('mixed-flower')!;
  const mixedPriced = priceConfiguration(mixed, { ...defaultSelections(mixed), arrangement: 'arrangement-3' });
  assert.ok(mixedPriced.ok);
  assert.equal(mixedPriced.unitPrice, 1950);

  assert.ok(!isValidMobile('12345'));
});

test('add-on flowers: one colour, stem limits, priced per stem', () => {
  const rose = findProduct('local-rose')!;
  const base = defaultSelections(rose);
  const plain = priceConfiguration(rose, base).unitPrice;

  const ok = priceConfiguration(rose, { ...base, extraFlowers: { 'gerbera:pink': 3, 'stargazer:': 1, 'peony:white': 1 } });
  assert.ok(ok.ok);
  assert.equal(ok.unitPrice, plain + 3 * 100 + 400 + 1200);
  assert.match(ok.details.find((d) => d.label === 'Added flowers')?.value ?? '', /1 Stargazer, 3 Pink Gerbera, 1 White Peony/);

  assert.ok(!priceConfiguration(rose, { ...base, extraFlowers: { 'gerbera:pink': 1, 'gerbera:red': 1 } }).ok);
  assert.ok(!priceConfiguration(rose, { ...base, extraFlowers: { 'tulip:red': 7 } }).ok);
  assert.ok(priceConfiguration(rose, { ...base, extraFlowers: { 'tulip:red': 6 } }).ok);
  assert.ok(!priceConfiguration(rose, { ...base, extraFlowers: { 'peony:red': 1 } }).ok);

  for (const slug of ['mixed-flower', 'thumbelina']) {
    assert.ok(!findProduct(slug)!.options.some((option) => option.kind === 'flowers'));
  }
});

test('payment plan: downpayment by default, full = 100%', async () => {
  const { downpaymentPercentFor, normalizeCheckout, paymentLabel } = await import('../shared/orders.js');
  assert.equal(normalizeCheckout({}).paymentPlan, 'downpayment');
  assert.equal(normalizeCheckout({ paymentPlan: 'full' }).paymentPlan, 'full');
  assert.equal(normalizeCheckout({ paymentPlan: 'anything' as never }).paymentPlan, 'downpayment');
  assert.equal(downpaymentPercentFor('full', 50), 100);
  assert.equal(downpaymentPercentFor('downpayment', 50), 50);
  assert.equal(paymentLabel({ downpayment_percent: 100 }), 'Full payment');
  assert.equal(paymentLabel({ downpayment_percent: 50 }), 'Downpayment · 50%');
});

test('balance deadline is the day before delivery', async () => {
  const { dayBefore, balanceRuleText } = await import('../shared/orders.js');
  assert.equal(dayBefore('2027-02-13'), '2027-02-12');
  assert.equal(dayBefore('2027-03-01'), '2027-02-28');
  assert.match(balanceRuleText('2027-02-14'), /February 13/);
  assert.match(balanceRuleText('2027-02-14'), /cash on delivery/);
});

test('stock limits: shared totals for bouquets, choices, add-on flowers and add-ons', async () => {
  const stock = await import('../shared/stock.js');
  const rose = findProduct('local-rose')!;
  const stems = rose.options.find((option) => option.kind === 'pills')!;
  const flowers = rose.options.find((option) => option.kind === 'flowers')!;
  const addons = rose.options.find((option) => option.kind === 'addons')!;
  const sel: Selections = { ...defaultSelections(rose) };
  sel[stems.id] = '6';
  sel[flowers.id] = { 'tulip:Pink': 2 };
  sel[addons.id] = { teddy: 1 };
  const line = { product_slug: 'local-rose', quantity: 1, selections: sel };

  const usage = stock.usageOfLines([line, line]);
  assert.equal(usage[stock.productStockKey('local-rose')], 2);
  assert.equal(usage[stock.choiceStockKey('local-rose', stems.id, '6')], 2);
  assert.equal(usage[stock.flowerStockKey('tulip')], 4);
  assert.equal(usage[stock.addonStockKey('teddy')], 2);

  // No limits: always fits.
  assert.equal(stock.checkStock([line], {}, usage), null);
  // Choice limit reached.
  const limits = { [stock.choiceStockKey('local-rose', stems.id, '6')]: 2 };
  assert.match(stock.checkStock([line], limits, usage)!, /sold out/);
  assert.equal(stock.isSoldOut(limits, usage, stock.choiceStockKey('local-rose', stems.id, '6')), true);
  // Add-on flower stems: 5 limit, 4 used, 2 wanted.
  assert.match(stock.checkStock([line], { [stock.flowerStockKey('tulip')]: 5 }, usage)!, /only 1 stem of Tulip/);
  // Product sold out when every choice of an option is sold out.
  const allOut = Object.fromEntries(
    (stems.kind === 'pills' ? stems.choices : []).map((choice) => [stock.choiceStockKey('local-rose', stems.id, choice.value), 0]),
  );
  assert.equal(stock.isProductSoldOut('local-rose', allOut, {}), true);
  assert.equal(stock.isProductSoldOut('tulip', allOut, {}), false);
  // Every key the back office lists is one the counter understands.
  const keys = new Set(stock.stockItems().map((item) => item.key));
  for (const key of Object.keys(usage)) assert.ok(keys.has(key), key);
});

test('per-branch caps: date override, then branch cap, then default', () => {
  const settings = mergeSettings({ dailyCap: 80, branchCaps: { 'branch-urdaneta': 40 }, capOverrides: { 'branch-urdaneta|2027-02-14': 10 } });
  assert.equal(capFor(settings, 'branch-dagupan', '2027-02-14'), 80);
  assert.equal(capFor(settings, 'branch-urdaneta', '2027-02-13'), 40);
  assert.equal(capFor(settings, 'branch-urdaneta', '2027-02-14'), 10);
  assert.equal(isDateFull(settings, { 'branch-urdaneta|2027-02-13': 40 }, 'branch-urdaneta', '2027-02-13'), true);
  assert.equal(isDateFull(settings, { 'branch-dagupan|2027-02-13': 40 }, 'branch-dagupan', '2027-02-13'), false);
});
