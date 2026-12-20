import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { DEFAULT_SETTINGS, type Availability } from '../../shared/settings';
import { api } from './api';

interface ShopContextValue {
  availability: Availability;
  loaded: boolean;
  branchId: string;
  setBranchId: (id: string) => void;
  refresh: () => Promise<void>;
}

const ShopContext = createContext<ShopContextValue | null>(null);
const BRANCH_KEY = 'pp_branch';

export function ShopProvider({ children }: { children: ReactNode }) {
  const [availability, setAvailability] = useState<Availability>({ settings: DEFAULT_SETTINGS, booked: {}, usage: {} });
  const [loaded, setLoaded] = useState(false);
  const [branchId, setBranchState] = useState(() => localStorage.getItem(BRANCH_KEY) ?? '');

  const refresh = useCallback(async () => {
    try {
      setAvailability(await api.availability());
    } catch {
      // Keep defaults; checkout re-validates on the server anyway.
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const setBranchId = useCallback((id: string) => {
    setBranchState(id);
    localStorage.setItem(BRANCH_KEY, id);
  }, []);

  const value = useMemo(
    () => ({ availability, loaded, branchId, setBranchId, refresh }),
    [availability, loaded, branchId, setBranchId, refresh],
  );
  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop(): ShopContextValue {
  const context = useContext(ShopContext);
  if (!context) throw new Error('useShop must be used inside ShopProvider');
  return context;
}
