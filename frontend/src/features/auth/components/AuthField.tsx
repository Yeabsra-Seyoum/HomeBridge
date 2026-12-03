'use client';

import { CircleAlert, Eye, EyeOff, type LucideIcon } from 'lucide-react';
import {
  forwardRef,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
} from 'react';

type AuthFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> & {
  id: string;
  label: ReactNode;
  // Shown at the right end of the label row ("Optional", "Forgot password?").
  labelAside?: ReactNode;
  icon?: LucideIcon;
  // Fixed text before the input, e.g. the +251 country code.
  leading?: ReactNode;
  error?: string;
  // Red outline without a message (the reason is shown in a banner).
  invalid?: boolean;
  hint?: ReactNode;
  trailing?: ReactNode;
};

// Label, 48px input with optional icon, and the inline error under it.
export const AuthField = forwardRef<HTMLInputElement, AuthFieldProps>(
  function AuthField(
    {
      id,
      label,
      labelAside,
      icon: Icon,
      leading,
      error,
      invalid,
      hint,
      trailing,
      className,
      ...inputProps
    },
    ref,
  ) {
    const messageId = `${id}-message`;
    const message = error ?? hint;
    const showInvalid = Boolean(error) || Boolean(invalid);

    return (
      <div className={`grid gap-1.5 ${className ?? ''}`}>
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor={id} className="text-sm font-medium text-base-content">
            {label}
          </label>
          {labelAside}
        </div>
        <div
          className={`input h-12 w-full gap-2.5 rounded-[11px] bg-base-100 px-3.5 text-[15px] transition-shadow focus-within:outline-none ${
            showInvalid
              ? 'border-error focus-within:ring-4 focus-within:ring-error/15'
              : 'border-base-300 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/15'
          } ${inputProps.readOnly ? 'bg-base-200/60' : ''}`}
        >
          {Icon && (
            <Icon
              size={17}
              className="shrink-0 text-base-content/45"
              aria-hidden
            />
          )}
          {leading}
          <input
            ref={ref}
            id={id}
            aria-invalid={showInvalid || undefined}
            aria-describedby={message ? messageId : undefined}
            className="min-w-0 grow bg-transparent outline-none placeholder:text-base-content/40"
            {...inputProps}
          />
          {trailing}
        </div>
        {message && (
          <p
            id={messageId}
            className={`flex items-start gap-1.5 text-[13px] ${error ? 'text-error' : 'text-base-content/60'}`}
          >
            {error && (
              <CircleAlert size={14} className="mt-0.5 shrink-0" aria-hidden />
            )}
            {message}
          </p>
        )}
      </div>
    );
  },
);

type PasswordFieldProps = Omit<AuthFieldProps, 'type' | 'trailing'>;

export const PasswordField = forwardRef<HTMLInputElement, PasswordFieldProps>(
  function PasswordField(props, ref) {
    const [visible, setVisible] = useState(false);
    return (
      <AuthField
        ref={ref}
        {...props}
        type={visible ? 'text' : 'password'}
        trailing={
          <button
            type="button"
            className="-mr-1 grid size-8 shrink-0 place-items-center rounded-md text-base-content/50 hover:text-base-content focus-visible:outline-2 focus-visible:outline-primary"
            onClick={() => setVisible((value) => !value)}
            aria-label={visible ? 'Hide password' : 'Show password'}
            aria-pressed={visible}
          >
            {visible ? (
              <EyeOff size={17} aria-hidden />
            ) : (
              <Eye size={17} aria-hidden />
            )}
          </button>
        }
      />
    );
  },
);
