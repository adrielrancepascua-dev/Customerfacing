import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { findProduct } from '../../shared/catalog';
import { MAX_BOUQUETS_PER_LINE, MAX_LINES_PER_ORDER, priceConfiguration, type Selections } from '../../shared/pricing';

export interface BagLine {
  id: string;
  productSlug: string;
  quantity: number;
  selections: Selections;
}

export interface PricedBagLine extends BagLine {
  name: string;
  unitPrice: number;
  details: { label: string; value: string }[];
  valid: boolean;
}

interface BagContextValue {
  lines: PricedBagLine[];
  count: number;
  subtotal: number;
  add: (line: Omit<BagLine, 'id'>) => boolean;
  update: (id: string, patch: Partial<Omit<BagLine, 'id'>>) => void;
  remove: (id: string) => void;
  clear: () => void;
  lastAddedAt: number;
}

const BagContext = createContext<BagContextValue | null>(null);
const KEY = 'pp_bag_v1';

function read(): BagLine[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? '[]') as BagLine[];
    return Array.isArray(parsed) ? parsed.filter((line) => findProduct(line.productSlug)) : [];
  } catch {
    return [];
  }
}

export function BagProvider({ children }: { children: ReactNode }) {
  const [raw, setRaw] = useState<BagLine[]>(read);
  const [lastAddedAt, setLastAddedAt] = useState(0);

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(raw));
  }, [raw]);

  const lines = useMemo<PricedBagLine[]>(
    () =>
      raw.flatMap((line) => {
        const product = findProduct(line.productSlug);
        if (!product) return [];
        const priced = priceConfiguration(product, line.selections);
        return [{ ...line, name: product.name, unitPrice: priced.unitPrice, details: priced.details, valid: priced.ok }];
      }),
    [raw],
  );

  const add = useCallback(
    (line: Omit<BagLine, 'id'>) => {
      if (raw.length >= MAX_LINES_PER_ORDER) return false;
      const id = crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
      setRaw((current) => [...current, { ...line, id }]);
      setLastAddedAt(Date.now());
      return true;
    },
    [raw.length],
  );

  const update = useCallback((id: string, patch: Partial<Omit<BagLine, 'id'>>) => {
    setRaw((current) =>
      current.map((line) =>
        line.id === id
          ? {
              ...line,
              ...patch,
              quantity: Math.min(MAX_BOUQUETS_PER_LINE, Math.max(1, patch.quantity ?? line.quantity)),
            }
          : line,
      ),
    );
  }, []);

  const remove = useCallback((id: string) => setRaw((current) => current.filter((line) => line.id !== id)), []);
  const clear = useCallback(() => setRaw([]), []);

  const value = useMemo(
    () => ({
      lines,
      count: lines.reduce((total, line) => total + line.quantity, 0),
      subtotal: lines.reduce((total, line) => total + line.unitPrice * line.quantity, 0),
      add,
      update,
      remove,
      clear,
      lastAddedAt,
    }),
    [lines, add, update, remove, clear, lastAddedAt],
  );

  return <BagContext.Provider value={value}>{children}</BagContext.Provider>;
}

export function useBag(): BagContextValue {
  const context = useContext(BagContext);
  if (!context) throw new Error('useBag must be used inside BagProvider');
  return context;
}
