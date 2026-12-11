import { Currency } from '@prisma/client';

// Currency symbols and formatting
export const CURRENCY_SYMBOLS: Record<Currency, string> = {
  INR: '₹',
  USD: '$',
  EUR: '€',
  GBP: '£',
  AUD: 'A$',
};

// Razorpay currency codes (different from our enum for some currencies)
export const RAZORPAY_CURRENCY_MAP: Record<Currency, string> = {
  INR: 'INR',
  USD: 'USD',
  EUR: 'EUR',
  GBP: 'GBP',
  AUD: 'AUD',
};

// Format amount with currency symbol
export const formatCurrency = (amount: number, currency: Currency): string => {
  const symbol = CURRENCY_SYMBOLS[currency] || currency;
  return `${symbol}${amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

// Convert amount to Razorpay format (paisa/cents)
export const toRazorpayAmount = (amount: number, currency: Currency): number => {
  // Razorpay expects amount in smallest unit (paisa for INR)
  const multiplier = currency === 'INR' ? 100 : 100; // All currencies use cents/paisa
  return Math.round(amount * multiplier);
};

// Get tenant's default currency with fallback to INR
export const getTenantCurrency = (tenant?: { currency?: Currency | null }): Currency => {
  return tenant?.currency || 'INR';
};

// Validate if Razorpay supports the currency
export const isRazorpaySupportedCurrency = (currency: Currency): boolean => {
  return currency in RAZORPAY_CURRENCY_MAP;
};
