'use client';

import {
  Building2,
  CreditCard,
  Landmark,
  Smartphone,
  type LucideIcon,
} from 'lucide-react';
import { useId } from 'react';

import { AppBadge } from '@/components/Blocks/Badge';

import type { PaymentMethod } from '../types/payment';
import { paymentMethods } from '../utils/payment-methods';

const methodIcons: Record<PaymentMethod, LucideIcon> = {
  TELEBIRR: Smartphone,
  CBE_BIRR: Landmark,
  CARD: CreditCard,
  BANK_TRANSFER: Building2,
};

// Shown under the selected method only.
function MethodDetails({
  method,
  phone,
  phoneError,
  onPhoneChange,
}: {
  method: PaymentMethod;
  phone: string;
  phoneError?: string;
  onPhoneChange: (value: string) => void;
}) {
  const phoneId = useId();
  const label = method === 'TELEBIRR' ? 'Telebirr' : 'CBE Birr';

  if (method === 'TELEBIRR' || method === 'CBE_BIRR') {
    return (
      <div className="mt-4 grid gap-1.5 border-t border-base-content/10 pt-4">
        <label htmlFor={phoneId} className="text-sm font-semibold">
          {label} phone number
        </label>
        <div
          className={`flex items-center overflow-hidden rounded-lg border bg-base-100 focus-within:ring-2 ${
            phoneError
              ? 'border-error focus-within:ring-error/20'
              : 'border-base-content/20 focus-within:border-primary focus-within:ring-primary/20'
          }`}
        >
          <span className="border-r border-base-content/15 px-3 py-2.5 text-sm text-base-content/70">
            +251
          </span>
          <input
            id={phoneId}
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            placeholder="91 234 5678"
            value={phone}
            onChange={(event) => onPhoneChange(event.target.value)}
            aria-invalid={phoneError ? true : undefined}
            aria-describedby={`${phoneId}-help`}
            className="w-full bg-transparent px-3 py-2.5 text-sm outline-none"
          />
        </div>
        <p
          id={`${phoneId}-help`}
          className={`text-xs ${phoneError ? 'text-error' : 'text-base-content/60'}`}
        >
          {phoneError ??
            "You'll get a prompt on your phone to approve the payment."}
        </p>
      </div>
    );
  }

  return (
    <p className="mt-4 border-t border-base-content/10 pt-4 text-xs text-base-content/60">
      {method === 'CARD'
        ? "You'll enter your card details on Chapa's secure page."
        : "You'll get the company's bank details after you continue."}
    </p>
  );
}

export default function MethodPicker({
  value,
  onChange,
  phone,
  phoneError,
  onPhoneChange,
}: {
  value: PaymentMethod;
  onChange: (method: PaymentMethod) => void;
  phone: string;
  phoneError?: string;
  onPhoneChange: (value: string) => void;
}) {
  const name = useId();

  return (
    <fieldset className="grid gap-3">
      <legend className="sr-only">Payment method</legend>
      {paymentMethods.map((method) => {
        const selected = method.value === value;
        const MethodIcon = methodIcons[method.value];

        return (
          <div
            key={method.value}
            className={`rounded-xl border bg-base-100 p-4 transition-shadow ${
              selected
                ? 'border-primary ring-2 ring-primary/25'
                : 'border-base-content/15 hover:border-primary/50'
            }`}
          >
            <label className="flex cursor-pointer items-center gap-3">
              <input
                type="radio"
                name={name}
                value={method.value}
                checked={selected}
                onChange={() => onChange(method.value)}
                className="radio radio-primary radio-sm"
              />
              <span
                aria-hidden="true"
                className="grid size-9 shrink-0 place-items-center rounded-lg bg-base-200 text-base-content/70"
              >
                <MethodIcon size={18} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">
                  {method.label}
                </span>
                <span className="block text-xs text-base-content/60">
                  {method.description}
                </span>
              </span>
              {method.popular && (
                <AppBadge size="sm" tone="blue">
                  Popular
                </AppBadge>
              )}
            </label>
            {selected && (
              <MethodDetails
                method={method.value}
                phone={phone}
                phoneError={phoneError}
                onPhoneChange={onPhoneChange}
              />
            )}
          </div>
        );
      })}
    </fieldset>
  );
}
