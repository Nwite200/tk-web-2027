import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Currency } from "./types";
import { safeParse } from "./utils";

interface CurrencyContextValue {
  currency: Currency;
  setCurrency: (currency: Currency) => void;
}

const CurrencyContext = createContext<CurrencyContextValue>({ currency: "NGN", setCurrency: () => {} });
const KEY = "tk.currency.v1";

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<Currency>(() => {
    const stored = safeParse<Currency | null>(localStorage.getItem(KEY), null);
    return stored === "USD" || stored === "GBP" || stored === "NGN" ? stored : "NGN";
  });

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(currency));
  }, [currency]);

  const value = useMemo(
    () => ({
      currency,
      setCurrency: (next: Currency) => setCurrencyState(next),
    }),
    [currency],
  );

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency() {
  return useContext(CurrencyContext);
}

export const CURRENCIES: { code: Currency; label: string; note: string }[] = [
  { code: "NGN", label: "Naira", note: "Nigeria" },
  { code: "USD", label: "US Dollar", note: "International" },
  { code: "GBP", label: "Pound Sterling", note: "Indicative" },
];
