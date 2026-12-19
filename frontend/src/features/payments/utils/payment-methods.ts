import type { Payment, PaymentMethod } from '../types/payment';

export const paymentMethods: {
  value: PaymentMethod;
  label: string;
  description: string;
  usesPhone: boolean;
  popular?: boolean;
}[] = [
  {
    value: 'TELEBIRR',
    label: 'Telebirr',
    description: 'Pay with your Telebirr wallet',
    usesPhone: true,
    popular: true,
  },
  {
    value: 'CBE_BIRR',
    label: 'CBE Birr',
    description: 'Commercial Bank of Ethiopia wallet',
    usesPhone: true,
  },
  {
    value: 'CARD',
    label: 'Debit or credit card',
    description: 'Visa and Mastercard, processed by Chapa',
    usesPhone: false,
  },
  {
    value: 'BANK_TRANSFER',
    label: 'Bank transfer',
    description: 'Transfer from your bank account',
    usesPhone: false,
  },
];

export function paymentMethodLabel(method: PaymentMethod | undefined) {
  return (
    paymentMethods.find((item) => item.value === method)?.label ??
    (method ?? 'HomeBridge payments')
  );
}

// "Telebirr · ***5678"
export function paymentMethodSummary(payment: Payment) {
  const label = paymentMethodLabel(payment.method);
  return payment.phoneNumber
    ? `${label} · ***${payment.phoneNumber.slice(-4)}`
    : label;
}

// Accepts "912345678", "0912345678" or "+251 91 234 5678" and returns the
// 9 digits after +251, or null when it is not an Ethiopian mobile number.
export function normalizeEthiopianPhone(input: string) {
  const digits = input.replace(/\D/g, '').replace(/^(251|0)/, '');
  return /^[79]\d{8}$/.test(digits) ? digits : null;
}

// "912345678" becomes "+251 91 234 5678".
export function formatEthiopianPhone(digits: string) {
  return `+251 ${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5)}`;
}
