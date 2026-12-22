/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  PRODUCT CATALOG — the single, data-driven source for every bouquet.
 *
 *  Each bouquet is ONE product with its own option form. Pages never hardcode
 *  options: they render whatever `options` a product lists. To add a product
 *  next season, add an entry to PRODUCTS (and optionally a photo in
 *  /public/products). The API re-prices every order from this file, so the
 *  browser can never set its own price.
 *
 *  ⚠ PLACEHOLDER CONTENT — awaiting the client (SPEC §10 open questions 1–3, 7):
 *    • every price below
 *    • the final wrapper colours (some were crossed out in the sketch)
 *    • the full product list, descriptions and photos
 *    • the add-on list and prices
 * ─────────────────────────────────────────────────────────────────────────────
 */

export type FlowerArt = 'rose' | 'tulip' | 'sunflower' | 'carnation' | 'mixed' | 'thumbelina';

export interface ColorChoice {
  value: string;
  label: string;
  hex: string;
  /** Optional close-up photo of the real material (e.g. /wrappers/kraft.jpg), shown in the swatch. */
  photo?: string;
  /** Second tone for two-tone flowers (swatch shows both). */
  hex2?: string;
}

/** Bloom shapes the live preview can draw. */
export type BloomKind = 'rose' | 'tulip' | 'sunflower' | 'carnation' | 'gerbera' | 'lily' | 'peony';

/** Extra stems a customer can add to a bouquet ("Bouquet add-ons" from the client). */
export interface FlowerAddon {
  id: string;
  name: string;
  pricePerStem: number;
  maxStems: number;
  bloom: BloomKind;
  /** One colour per flower type. Empty = no colour choice (e.g. Stargazer). */
  colors: ColorChoice[];
  /** Colour the preview paints when there is no colour choice. */
  naturalHex?: string;
  photo?: string;
}

export interface PriceChoice {
  value: string;
  label: string;
  /** Price of the bouquet when this choice is picked (absolute, not a surcharge). */
  price?: number;
  /** Added on top of the bouquet price. */
  surcharge?: number;
  note?: string;
  /** Arrangement choices: real photo of this arrangement (e.g. /products/mixed-1.jpg). */
  photo?: string;
  /** Arrangement choices: flower colours the live preview paints, one per head. */
  artColors?: string[];
}

export type OptionDef =
  | {
      kind: 'pills';
      id: string;
      label: string;
      help?: string;
      choices: PriceChoice[];
      /**
       * stems: the art reads the stem count from it.
       * arrangement: fixed florist arrangements shown as picture cards; the art
       * paints the chosen choice's artColors.
       */
      role?: 'stems' | 'size' | 'theme' | 'arrangement';
    }
  | {
      kind: 'swatches';
      id: string;
      label: string;
      help?: string;
      choices: (ColorChoice & { surcharge?: number })[];
      role?: 'wrapper' | 'burlap';
    }
  | {
      kind: 'quantities';
      id: string;
      label: string;
      help?: string;
      /** The pills option whose numeric value the quantities must add up to. */
      mustEqualOption: string;
      choices: ColorChoice[];
    }
  | {
      kind: 'flowers';
      id: string;
      label: string;
      help?: string;
      flowerIds: string[];
    }
  | {
      kind: 'addons';
      id: string;
      label: string;
      help?: string;
      addonIds: string[];
    };

export interface Product {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  art: FlowerArt;
  /** Default flower colours for the illustration when no colour option exists. */
  artColors?: string[];
  /** Optional real photo (e.g. /products/tulip.jpg). Falls back to the illustration. */
  photo?: string;
  /** Background tile tone used on cards. */
  tone: 'blush' | 'sand' | 'stone' | 'cream' | 'rose' | 'sage';
  badge?: string;
  options: OptionDef[];
}

export interface Addon {
  id: string;
  name: string;
  description: string;
  price: number;
  art: 'chocolate' | 'bear' | 'card' | 'balloon' | 'lights' | 'ribbon';
  photo?: string;
  maxQty: number;
}

/* ── Shared building blocks ─────────────────────────────────────────────── */

export const FLOWER_COLORS: Record<string, ColorChoice> = {
  red: { value: 'red', label: 'Red', hex: '#B3122E' },
  pink: { value: 'pink', label: 'Pink', hex: '#F2A2B8' },
  white: { value: 'white', label: 'White', hex: '#F6F1EA' },
  yellow: { value: 'yellow', label: 'Yellow', hex: '#F5C842' },
  orange: { value: 'orange', label: 'Orange', hex: '#F08A3C' },
  violet: { value: 'violet', label: 'Violet', hex: '#9C6CC6' },
  peach: { value: 'peach', label: 'Peach', hex: '#F6BE9F' },
  fuchsia: { value: 'fuchsia', label: 'Fuchsia', hex: '#D9417A' },
};

/** Thumbelina colour palettes, from the client's palette card (Dec 22). */
const THUMBELINA_PALETTES: Record<string, string[]> = {
  'pretty-in-pink': ['#FBB6E3', '#F2F2F2', '#F400A0', '#BF2A6B'],
  wildflower: ['#FBB6E3', '#FFE94A', '#FF922B', '#DC0A0A', '#C6E36B'],
  'purple-dreams': ['#940077', '#F2F2F2', '#D7A8E3', '#FBB6E3'],
  'pastel-reverie': ['#FBB6E3', '#D4A1FF', '#FFE94A', '#B4EEFB', '#F2F2F2'],
};

/** Bouquet add-on flowers and prices, from the client (Dec 16). Not for Mixed Flower or Thumbelina. */
const ADD_COLOR = {
  pink: { value: 'pink', label: 'Pink', hex: '#F2A2B8' },
  fuchsia: { value: 'fuchsia', label: 'Fuchsia Pink', hex: '#D9417A' },
  magenta: { value: 'magenta', label: 'Magenta', hex: '#B5245F' },
  red: { value: 'red', label: 'Red', hex: '#B3122E' },
  yellow: { value: 'yellow', label: 'Yellow', hex: '#F5C842' },
  white: { value: 'white', label: 'White', hex: '#F6F1EA' },
  green: { value: 'green', label: 'Green', hex: '#C3D47E' },
  orange: { value: 'orange', label: 'Orange', hex: '#F08A3C' },
  violet: { value: 'violet', label: 'Violet', hex: '#9C6CC6' },
  twoToneRed: { value: 'two-tone-red', label: 'Two-tone Red', hex: '#B3122E', hex2: '#F6F1EA' },
  twoToneViolet: { value: 'two-tone-violet', label: 'Two-tone Violet', hex: '#9C6CC6', hex2: '#F6F1EA' },
} satisfies Record<string, ColorChoice>;

export const FLOWER_ADDONS: FlowerAddon[] = [
  { id: 'stargazer', name: 'Stargazer', pricePerStem: 400, maxStems: 3, bloom: 'lily', colors: [], naturalHex: '#E8789A' },
  {
    id: 'gerbera',
    name: 'Gerbera',
    pricePerStem: 100,
    maxStems: 3,
    bloom: 'gerbera',
    colors: [ADD_COLOR.pink, ADD_COLOR.yellow, ADD_COLOR.orange, ADD_COLOR.red, ADD_COLOR.magenta, ADD_COLOR.white],
  },
  {
    id: 'carnation',
    name: 'Carnation',
    pricePerStem: 100,
    maxStems: 3,
    bloom: 'carnation',
    colors: [
      ADD_COLOR.pink, ADD_COLOR.fuchsia, ADD_COLOR.red, ADD_COLOR.yellow, ADD_COLOR.white,
      ADD_COLOR.green, ADD_COLOR.orange, ADD_COLOR.violet, ADD_COLOR.twoToneRed, ADD_COLOR.twoToneViolet,
    ],
  },
  {
    id: 'tulip',
    name: 'Tulip',
    pricePerStem: 280,
    maxStems: 6,
    bloom: 'tulip',
    colors: [ADD_COLOR.pink, ADD_COLOR.white, ADD_COLOR.yellow, ADD_COLOR.orange, ADD_COLOR.red, ADD_COLOR.violet],
  },
  { id: 'peony', name: 'Peony', pricePerStem: 1200, maxStems: 3, bloom: 'peony', colors: [ADD_COLOR.pink, ADD_COLOR.white] },
];

export function findFlowerAddon(id: string): FlowerAddon | undefined {
  return FLOWER_ADDONS.find((flower) => flower.id === id);
}

/** Add-on flower selections are stored as "flowerId:colour" → stems. */
export function flowerAddonKey(flowerId: string, color: string): string {
  return `${flowerId}:${color}`;
}

export function parseFlowerAddonKey(key: string): { flowerId: string; color: string } {
  const at = key.indexOf(':');
  return at < 0 ? { flowerId: key, color: '' } : { flowerId: key.slice(0, at), color: key.slice(at + 1) };
}

/** PLACEHOLDER wrapper list — open question #1. */
export const WRAPPER_COLORS: ColorChoice[] = [
  { value: 'blush', label: 'Blush', hex: '#F1D3D0' },
  { value: 'ivory', label: 'Ivory', hex: '#F3ECDF' },
  { value: 'kraft', label: 'Kraft', hex: '#C8A27C' },
  { value: 'noir', label: 'Noir', hex: '#2A2325' },
  { value: 'maroon', label: 'Maroon', hex: '#7A1520' },
  { value: 'lilac', label: 'Lilac', hex: '#CFBDE2' },
  { value: 'sky', label: 'Sky', hex: '#C6DAEA' },
];

/** PLACEHOLDER add-ons and prices — open question #3. */
export const ADDONS: Addon[] = [
  {
    id: 'ferrero-3',
    name: 'Ferrero Rocher',
    description: 'Box of 3 golden pralines tucked into the bouquet.',
    price: 180,
    art: 'chocolate',
    maxQty: 5,
  },
  {
    id: 'teddy',
    name: 'Petite Teddy Bear',
    description: 'A soft 8-inch bear in cream plush.',
    price: 350,
    art: 'bear',
    maxQty: 3,
  },
  {
    id: 'balloon',
    name: 'Heart Balloon',
    description: 'Foil heart balloon on a ribbon, filled on the day.',
    price: 150,
    art: 'balloon',
    maxQty: 5,
  },
  {
    id: 'fairy-lights',
    name: 'Fairy Lights',
    description: 'Warm battery-powered lights woven through the blooms.',
    price: 120,
    art: 'lights',
    maxQty: 2,
  },
  {
    id: 'satin-ribbon',
    name: 'Satin Ribbon Upgrade',
    description: 'Wide double-faced satin ribbon with long tails.',
    price: 80,
    art: 'ribbon',
    maxQty: 1,
  },
];

const ALL_ADDONS = ADDONS.map((addon) => addon.id);

/** Stem bouquets share this option shape; only the price ladder and colours change. */
function stemBouquet(prices: [number, number, number, number], colors: ColorChoice[]): OptionDef[] {
  const counts = [6, 12, 18, 24];
  return [
    {
      kind: 'pills',
      id: 'stems',
      label: 'Number of stems',
      role: 'stems',
      choices: counts.map((count, index) => ({
        value: String(count),
        label: `${count} stems`,
        price: prices[index],
      })),
    },
    {
      kind: 'swatches',
      id: 'wrapper',
      label: 'Wrapper colour',
      role: 'wrapper',
      choices: WRAPPER_COLORS,
    },
    {
      kind: 'quantities',
      id: 'colors',
      label: 'Flower colours',
      help: 'Mix and match — your colours must add up to the number of stems.',
      mustEqualOption: 'stems',
      choices: colors,
    },
    {
      kind: 'flowers',
      id: 'extraFlowers',
      label: 'Add more flowers',
      help: 'Optional — one colour per flower.',
      flowerIds: FLOWER_ADDONS.map((flower) => flower.id),
    },
    {
      kind: 'addons',
      id: 'addons',
      label: 'Little extras',
      help: 'Optional — added to this bouquet.',
      addonIds: ALL_ADDONS,
    },
  ];
}

const C = FLOWER_COLORS;

/* ── Products (PLACEHOLDER prices — open question #2/#3) ────────────────── */

export const PRODUCTS: Product[] = [
  {
    slug: 'local-rose',
    name: 'Local Rose Bouquet',
    tagline: 'Garden roses from the highlands',
    description:
      'Fresh, fragrant local roses arranged with seasonal greens. A timeless way to say everything at once.',
    art: 'rose',
    tone: 'blush',
    badge: 'Bestseller',
    options: stemBouquet([850, 1550, 2250, 2950], [C.red, C.pink, C.white, C.yellow, C.peach]),
  },
  {
    slug: 'china-rose',
    name: 'China Rose Bouquet',
    tagline: 'Full blooms, generous heads',
    description:
      'Imported roses with large, velvety heads that open beautifully over the week.',
    art: 'rose',
    tone: 'rose',
    options: stemBouquet([1100, 1950, 2850, 3700], [C.red, C.pink, C.white, C.peach, C.fuchsia]),
  },
  {
    slug: 'ecuadorian-rose',
    name: 'Ecuadorian Rose Bouquet',
    tagline: 'The grandest rose there is',
    description:
      'Long-stemmed Ecuadorian roses, prized for their enormous heads and rich, saturated colour.',
    art: 'rose',
    tone: 'stone',
    badge: 'Premium',
    options: stemBouquet([1950, 3600, 5200, 6800], [C.red, C.pink, C.white, C.peach]),
  },
  {
    slug: 'tulip',
    name: 'Tulip Bouquet',
    tagline: 'Soft, graceful, quietly romantic',
    description:
      'Smooth-petalled tulips that keep growing in the vase. Pick a single shade or a painterly mix.',
    art: 'tulip',
    tone: 'sand',
    options: stemBouquet([1350, 2500, 3600, 4700], [C.pink, C.white, C.yellow, C.orange, C.violet]),
  },
  {
    slug: 'sunflower',
    name: 'Sunflower Bouquet',
    tagline: 'A bouquet full of sunshine',
    description:
      'Bright sunflowers with rustic greens — cheerful, bold and impossible not to smile at.',
    art: 'sunflower',
    tone: 'cream',
    options: stemBouquet([950, 1750, 2550, 3300], [C.yellow]),
  },
  {
    slug: 'carnation',
    name: 'Carnation Bouquet',
    tagline: 'Ruffled, long-lasting, lovely',
    description:
      'Frilly carnations that last up to two weeks — a sweet gesture that keeps on giving.',
    art: 'carnation',
    tone: 'blush',
    options: stemBouquet([650, 1150, 1650, 2150], [C.red, C.pink, C.white, C.yellow, C.peach, C.fuchsia]),
  },
  {
    slug: 'mixed-flower',
    name: 'Mixed Flower Bouquet',
    tagline: "Four florist's-choice arrangements",
    description:
      'Four arrangements, each designed by our florists. Pick the one you love, then choose its wrapper.',
    art: 'mixed',
    tone: 'sage',
    // PLACEHOLDER arrangements: names, prices, flowers and photos come from the client.
    options: [
      {
        kind: 'pills',
        id: 'arrangement',
        label: 'Arrangement',
        role: 'arrangement',
        choices: [
          {
            value: 'arrangement-1',
            label: 'Arrangement 1',
            price: 1150,
            artColors: [C.pink.hex, C.white.hex, C.pink.hex, C.peach.hex, C.white.hex, C.pink.hex, C.peach.hex, C.white.hex, C.pink.hex],
          },
          {
            value: 'arrangement-2',
            label: 'Arrangement 2',
            price: 1550,
            artColors: [C.red.hex, C.white.hex, C.red.hex, C.pink.hex, C.red.hex, C.white.hex, C.red.hex, C.pink.hex, C.red.hex, C.white.hex, C.red.hex],
          },
          {
            value: 'arrangement-3',
            label: 'Arrangement 3',
            price: 1950,
            artColors: [C.yellow.hex, C.white.hex, C.orange.hex, C.yellow.hex, C.peach.hex, C.white.hex, C.yellow.hex, C.orange.hex, C.white.hex, C.yellow.hex, C.peach.hex, C.white.hex],
          },
          {
            value: 'arrangement-4',
            label: 'Arrangement 4',
            price: 2450,
            artColors: [C.violet.hex, C.white.hex, C.pink.hex, C.violet.hex, C.fuchsia.hex, C.white.hex, C.violet.hex, C.pink.hex, C.white.hex, C.violet.hex, C.fuchsia.hex, C.pink.hex, C.white.hex, C.violet.hex],
          },
        ],
      },
      {
        kind: 'swatches',
        id: 'wrapper',
        label: 'Wrapper colour',
        role: 'wrapper',
        choices: WRAPPER_COLORS,
      },
      {
        kind: 'addons',
        id: 'addons',
        label: 'Little extras',
        help: 'Optional — added to this bouquet.',
        addonIds: ALL_ADDONS,
      },
    ],
  },
  {
    slug: 'thumbelina',
    name: 'Thumbelina Bouquet',
    tagline: 'Petite, precious, hand-held',
    description:
      'A small round posy of mini blooms and baby’s breath wrapped in burlap — perfect for little gestures.',
    art: 'thumbelina',
    tone: 'sand',
    badge: 'New',
    options: [
      {
        kind: 'pills',
        id: 'theme',
        label: 'Colour palette',
        role: 'theme',
        choices: [
          { value: 'pretty-in-pink', label: 'Pretty in Pink', artColors: THUMBELINA_PALETTES['pretty-in-pink'] },
          { value: 'wildflower', label: 'Wildflower', artColors: THUMBELINA_PALETTES.wildflower },
          { value: 'purple-dreams', label: 'Purple Dreams', artColors: THUMBELINA_PALETTES['purple-dreams'] },
          { value: 'pastel-reverie', label: 'Pastel Reverie', artColors: THUMBELINA_PALETTES['pastel-reverie'] },
        ],
      },
      {
        kind: 'pills',
        id: 'size',
        label: 'Bouquet size',
        role: 'size',
        choices: [
          { value: 'petite', label: 'Petite', price: 450, note: 'Palm-sized' },
          { value: 'classic', label: 'Classic', price: 650, note: 'Hand-held' },
          { value: 'grand', label: 'Grand', price: 950, note: 'Generous posy' },
        ],
      },
      {
        kind: 'swatches',
        id: 'burlap',
        label: 'Burlap colour',
        role: 'burlap',
        choices: [
          { value: 'natural', label: 'Natural', hex: '#C9AE86' },
          { value: 'cream', label: 'Cream', hex: '#EFE5D3' },
          { value: 'blush', label: 'Blush', hex: '#E7BFC0' },
          { value: 'charcoal', label: 'Charcoal', hex: '#4A4446' },
        ],
      },
      {
        kind: 'addons',
        id: 'addons',
        label: 'Little extras',
        help: 'Optional — added to this bouquet.',
        addonIds: ALL_ADDONS,
      },
    ],
  },
];

/** Colours used to paint each Thumbelina palette (same as THUMBELINA_PALETTES). */
export const THUMBELINA_THEMES: Record<string, string[]> = THUMBELINA_PALETTES;

export function findProduct(slug: string | null | undefined): Product | undefined {
  return PRODUCTS.find((product) => product.slug === slug);
}

export function findAddon(id: string): Addon | undefined {
  return ADDONS.find((addon) => addon.id === id);
}
