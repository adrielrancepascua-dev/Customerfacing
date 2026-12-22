import { findFlowerAddon, parseFlowerAddonKey, THUMBELINA_THEMES, type Product } from '../../shared/catalog';
import type { ExtraBloom } from '../components/BouquetArt';
import type { QuantityMap, Selections } from '../../shared/pricing';

const UNCHOSEN = '#E9DFD4';
const THUMBELINA_SIZES: Record<string, number> = { petite: 5, classic: 8, grand: 12 };

/** Spreads colours through the bouquet so a mix reads as a mix, not stripes. */
function interleave(groups: string[][]): string[] {
  const out: string[] = [];
  const queues = groups.map((group) => [...group]).sort((a, b) => b.length - a.length);
  const total = queues.reduce((sum, queue) => sum + queue.length, 0);
  const taken = queues.map(() => 0);
  const sizes = queues.map((queue) => queue.length);
  for (let i = 0; i < total; i += 1) {
    let best = 0;
    let bestScore = -Infinity;
    for (let g = 0; g < queues.length; g += 1) {
      if (taken[g] >= sizes[g]) continue;
      const score = (i + 1) * (sizes[g] / total) - taken[g];
      if (score > bestScore) {
        bestScore = score;
        best = g;
      }
    }
    out.push(queues[best][taken[best]]);
    taken[best] += 1;
  }
  return out;
}

export interface ArtModel {
  colors: string[];
  wrapper?: string;
  extras?: ExtraBloom[];
}

/** Added stems ("Add more flowers") as blooms for the preview. */
function extrasFor(product: Product, selections: Selections): ExtraBloom[] {
  const out: ExtraBloom[] = [];
  for (const option of product.options) {
    if (option.kind !== 'flowers') continue;
    const map = (selections[option.id] ?? {}) as QuantityMap;
    for (const [key, qty] of Object.entries(map)) {
      const { flowerId, color } = parseFlowerAddonKey(key);
      const flower = findFlowerAddon(flowerId);
      if (!flower || !(qty > 0)) continue;
      const choice = flower.colors.find((entry) => entry.value === color);
      const hex = choice?.hex ?? flower.naturalHex ?? '#E9DFD4';
      for (let i = 0; i < Math.min(qty, 6); i += 1) out.push({ kind: flower.bloom, color: hex, color2: choice?.hex2 });
    }
  }
  return out;
}

/** Real photo for the current choices: the chosen arrangement's photo, else the product's. */
export function photoFor(product: Product, selections: Selections): string | undefined {
  for (const option of product.options) {
    if (option.kind === 'pills' && option.role === 'arrangement') {
      const choice = option.choices.find((entry) => entry.value === selections[option.id]);
      if (choice?.photo) return choice.photo;
    }
  }
  return product.photo;
}

export function artFor(product: Product, selections: Selections): ArtModel {
  if (product.art === 'thumbelina') {
    const theme = THUMBELINA_THEMES[String(selections.theme)] ?? THUMBELINA_THEMES['pretty-in-pink'];
    const count = THUMBELINA_SIZES[String(selections.size)] ?? 8;
    const burlap = product.options.find((option) => option.kind === 'swatches' && option.role === 'burlap');
    const burlapHex =
      burlap && burlap.kind === 'swatches'
        ? burlap.choices.find((choice) => choice.value === selections[burlap.id])?.hex
        : undefined;
    return {
      colors: Array.from({ length: count }, (_, i) => theme[i % theme.length]),
      wrapper: burlapHex ?? '#C9AE86',
    };
  }

  let stems = 12;
  let wrapper: string | undefined;
  let colors: string[] = product.artColors ?? [];

  for (const option of product.options) {
    if (option.kind === 'pills' && option.role === 'stems') {
      stems = Number(selections[option.id]) || stems;
    }
    if (option.kind === 'pills' && option.role === 'arrangement') {
      const choice = option.choices.find((entry) => entry.value === selections[option.id]);
      if (choice?.artColors?.length) colors = choice.artColors;
    }
    if (option.kind === 'swatches' && option.role === 'wrapper') {
      wrapper = option.choices.find((choice) => choice.value === selections[option.id])?.hex;
    }
  }

  const quantities = product.options.find((option) => option.kind === 'quantities');
  if (quantities && quantities.kind === 'quantities') {
    const map = (selections[quantities.id] ?? {}) as QuantityMap;
    const groups = quantities.choices
      .filter((choice) => (map[choice.value] ?? 0) > 0)
      .map((choice) => Array.from({ length: map[choice.value] }, () => choice.hex));
    const chosen = interleave(groups).slice(0, stems);
    while (chosen.length < stems) chosen.push(UNCHOSEN);
    colors = chosen;
  }

  return { colors, wrapper, extras: extrasFor(product, selections) };
}
