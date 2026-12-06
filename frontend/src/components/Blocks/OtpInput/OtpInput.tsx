'use client';

import {
  useEffect,
  useRef,
  type ClipboardEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import type { OtpInputProps } from './types';
import { otpBoxBase, otpBoxState } from './variants';

export type { OtpInputProps } from './types';

// Six boxes that behave like one input: typing moves forward, backspace on an
// empty box moves back, and pasting a code fills every box and completes.
export function OtpInput({
  length = 6,
  value,
  onChange,
  onComplete,
  error = false,
  shakeKey = 0,
  disabled = false,
  autoFocus = false,
  describedBy,
  label = 'Verification code',
}: OtpInputProps): ReactNode {
  const inputs = useRef<Array<HTMLInputElement | null>>([]);
  const groupRef = useRef<HTMLDivElement>(null);
  const digits = Array.from({ length }, (_, index) => value[index] ?? '');

  useEffect(() => {
    if (autoFocus) inputs.current[0]?.focus();
  }, [autoFocus]);

  // Replay the shake animation each time shakeKey changes.
  useEffect(() => {
    if (!shakeKey || !groupRef.current) return;
    const group = groupRef.current;
    group.classList.remove('animate-shake');
    void group.offsetWidth;
    group.classList.add('animate-shake');
  }, [shakeKey]);

  function focusBox(index: number) {
    const box = inputs.current[Math.max(0, Math.min(length - 1, index))];
    box?.focus();
    box?.select();
  }

  function commit(next: string, focusIndex: number) {
    const clean = next.replace(/\D/g, '').slice(0, length);
    onChange(clean);
    if (clean.length === length) {
      onComplete?.(clean);
    } else {
      focusBox(focusIndex);
    }
  }

  function handleInput(index: number, raw: string) {
    const typed = raw.replace(/\D/g, '');
    if (!typed) return;
    // Autofill and fast typing can deliver several digits into one box.
    // Digits replace in place, so editing a middle box keeps the rest.
    const before = value.slice(0, index);
    const after = value.slice(before.length + typed.length);
    const next = (before + typed + after).slice(0, length);
    commit(next, before.length + typed.length);
  }

  function handleKeyDown(
    index: number,
    event: KeyboardEvent<HTMLInputElement>,
  ) {
    if (event.key === 'Backspace') {
      event.preventDefault();
      if (digits[index]) {
        commit(value.slice(0, index) + value.slice(index + 1), index);
      } else if (index > 0) {
        commit(value.slice(0, index - 1) + value.slice(index), index - 1);
      }
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      focusBox(index - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      focusBox(index + 1);
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    event.preventDefault();
    const pasted = event.clipboardData
      .getData('text')
      .replace(/\D/g, '')
      .slice(0, length);
    if (pasted) commit(pasted, pasted.length);
  }

  return (
    <div
      ref={groupRef}
      role="group"
      aria-label={label}
      className="flex justify-center gap-2 sm:gap-3"
      onAnimationEnd={() => groupRef.current?.classList.remove('animate-shake')}
    >
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(element) => {
            inputs.current[index] = element;
          }}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          maxLength={index === 0 ? length : 1}
          aria-label={`Digit ${index + 1} of ${length}`}
          aria-invalid={error || undefined}
          aria-describedby={describedBy}
          disabled={disabled}
          value={digit}
          className={`${otpBoxBase} ${
            error
              ? otpBoxState.error
              : digit
                ? otpBoxState.filled
                : otpBoxState.idle
          }`}
          onChange={(event) => handleInput(index, event.target.value)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          onPaste={handlePaste}
          onFocus={(event) => event.target.select()}
        />
      ))}
    </div>
  );
}
