import * as isoCurrencies from 'dinero.js/currencies';

/** ISO 4217 currency definition bundled with Dinero.js (code, base, exponent). */
export type Currency = (typeof isoCurrencies)[keyof typeof isoCurrencies];

export const DEFAULT_CURRENCY = 'IDR';

const currencyMap = new Map<string, Currency>();
for (const value of Object.values(isoCurrencies)) {
  const currency = value as Currency;
  if (currency && typeof currency.code === 'string' && !currencyMap.has(currency.code)) {
    currencyMap.set(currency.code, currency);
  }
}

/** All ISO 4217 currencies supported by the formatter, sorted by code. */
export const CURRENCY_CODES: string[] = Array.from(currencyMap.keys()).sort((a, b) =>
  a.localeCompare(b),
);

export function isCurrencyCode(value: unknown): value is string {
  return typeof value === 'string' && currencyMap.has(value.trim().toUpperCase());
}

export function normalizeCurrencyCode(value: unknown): string {
  if (typeof value === 'string') {
    const code = value.trim().toUpperCase();
    if (currencyMap.has(code)) return code;
  }
  return DEFAULT_CURRENCY;
}

export function getCurrency(code?: string | null): Currency {
  const resolved = typeof code === 'string' ? currencyMap.get(code.trim().toUpperCase()) : undefined;
  return resolved ?? currencyMap.get(DEFAULT_CURRENCY) ?? (Object.values(isoCurrencies)[0] as Currency);
}

/** Localized currency name when Intl.DisplayNames is available; otherwise the ISO code. */
export function currencyDisplayName(code: string, localeTag: string): string {
  try {
    const DisplayNames = (
      Intl as unknown as {
        DisplayNames?: new (
          locales: string[],
          options: { type: 'currency' },
        ) => { of: (value: string) => string | undefined };
      }
    ).DisplayNames;
    if (DisplayNames) {
      const name = new DisplayNames([localeTag], { type: 'currency' }).of(code);
      if (name && name !== code) return name;
    }
  } catch {
    // Intl.DisplayNames is optional on some runtimes.
  }
  return code;
}
