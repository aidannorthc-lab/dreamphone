import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

export type CurrencyCode = 'GBP' | 'EUR' | 'USD';

export interface CurrencyMeta {
  code: CurrencyCode;
  symbol: string;
  label: string;
  /** Mid-market conversion multiplier from 1 USD */
  rateFromUsd: number;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyMeta> = {
  GBP: { code: 'GBP', symbol: '£', label: 'GBP (£)', rateFromUsd: 0.782 },
  EUR: { code: 'EUR', symbol: '€', label: 'EUR (€)', rateFromUsd: 0.934 },
  USD: { code: 'USD', symbol: '$', label: 'USD ($)', rateFromUsd: 1.0 },
};

export const CURRENCY_LIST: CurrencyMeta[] = [
  CURRENCIES.GBP,
  CURRENCIES.EUR,
  CURRENCIES.USD,
];

const STORAGE_KEY = 'phonecad-currency';

function loadInitialCurrency(): CurrencyCode {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'GBP' || saved === 'EUR' || saved === 'USD') return saved;
  } catch {
    // Ignore storage errors
  }
  return 'USD';
}

/**
 * Convert a USD amount to the selected currency and round cleanly.
 * - Component/BOM costs (`retail = false`): rounded to nearest whole unit (e.g. £31, €37).
 * - Phone retail totals (`retail = true`): rounded to nearest 5 for GBP/EUR (e.g. £420, €505),
 *   exact whole number for USD.
 */
export function convertUsd(usd: number, currency: CurrencyCode, retail = false): number {
  const { rateFromUsd } = CURRENCIES[currency];
  const raw = usd * rateFromUsd;
  if (retail && currency !== 'USD') {
    return Math.round(raw / 5) * 5;
  }
  return Math.round(raw);
}

export function formatUsd(
  usd: number,
  currency: CurrencyCode,
  options?: { prefixPlus?: boolean; retail?: boolean }
): string {
  const { symbol } = CURRENCIES[currency];
  const amount = convertUsd(usd, currency, options?.retail ?? false);
  if (options?.prefixPlus) {
    if (amount === 0) return `${symbol}0`;
    return `+${symbol}${amount}`;
  }
  return `${symbol}${amount}`;
}

interface CurrencyContextValue {
  currency: CurrencyCode;
  meta: CurrencyMeta;
  setCurrency: (next: CurrencyCode) => void;
  cycleCurrency: () => void;
  /** Format a component BOM cost (rounded to nearest integer) */
  formatPrice: (usd: number) => string;
  /** Format a component upgrade delta (+£14, or £0 when 0) */
  formatDelta: (usd: number) => string;
  /** Format a retail phone price (rounded cleanly to nearest 5 for GBP/EUR) */
  formatRetail: (usd: number) => string;
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

export const CurrencyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currency, setCurrencyState] = useState<CurrencyCode>(loadInitialCurrency);

  const setCurrency = useCallback((next: CurrencyCode) => {
    setCurrencyState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const cycleCurrency = useCallback(() => {
    setCurrencyState((prev) => {
      const order: CurrencyCode[] = ['GBP', 'EUR', 'USD'];
      const next = order[(order.indexOf(prev) + 1) % order.length];
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const value = useMemo<CurrencyContextValue>(
    () => ({
      currency,
      meta: CURRENCIES[currency],
      setCurrency,
      cycleCurrency,
      formatPrice: (usd: number) => formatUsd(usd, currency),
      formatDelta: (usd: number) => formatUsd(usd, currency, { prefixPlus: true }),
      formatRetail: (usd: number) => formatUsd(usd, currency, { retail: true }),
    }),
    [currency, setCurrency, cycleCurrency]
  );

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
};

export function useCurrency(): CurrencyContextValue {
  const ctx = useContext(CurrencyContext);
  if (!ctx) {
    return {
      currency: 'USD',
      meta: CURRENCIES.USD,
      setCurrency: () => {},
      cycleCurrency: () => {},
      formatPrice: (usd: number) => formatUsd(usd, 'USD'),
      formatDelta: (usd: number) => formatUsd(usd, 'USD', { prefixPlus: true }),
      formatRetail: (usd: number) => formatUsd(usd, 'USD', { retail: true }),
    };
  }
  return ctx;
}
