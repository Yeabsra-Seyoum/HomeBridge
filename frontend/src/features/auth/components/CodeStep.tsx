'use client';

import { CircleAlert, CircleCheck, Clock, MailCheck } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';
import { OtpInput } from '@/components/Blocks/OtpInput';
import { useToast } from '@/components/Blocks/ToastNotification';
import { CODE_LENGTH } from '../schemas/login';
import { mapClerkError, type AuthErrorView } from '../lib/clerk-errors';
import { formatCountdown, useResendTimer } from '../hooks/useResendTimer';
import { FormBanner } from './FormBanner';
import { SubmitButton } from './SubmitButton';

type Banner = Extract<AuthErrorView, { type: 'banner' }>;

// "Check your email" step: six boxes, verify button, resend countdown and the
// wrong / expired / too-many-attempts states. Used by sign-up verification,
// the login new-device check and password reset.
export function CodeStep({
  email,
  title = 'Check your email',
  intro,
  submitLabel = 'Verify email',
  verify,
  resend,
  onVerified,
  footer,
}: {
  email: string;
  title?: string;
  intro?: ReactNode;
  submitLabel?: string;
  // Return the Clerk error, or null when the code was accepted.
  verify: (code: string) => Promise<unknown>;
  resend: () => Promise<unknown>;
  // Runs after the success check has shown for 600 ms.
  onVerified: () => Promise<void> | void;
  footer?: ReactNode;
}) {
  const { showToast } = useToast();
  const { secondsLeft, canResend, restart } = useResendTimer();
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string>();
  const [banner, setBanner] = useState<Banner>();
  const [shakeKey, setShakeKey] = useState(0);
  const [status, setStatus] = useState<
    'idle' | 'verifying' | 'success' | 'resending'
  >('idle');
  const busy = useRef(false);

  const locked =
    banner?.kind === 'too-many-attempts' || banner?.kind === 'code-expired';

  async function submit(value = code) {
    if (busy.current || value.length !== CODE_LENGTH || locked) return;
    busy.current = true;
    setStatus('verifying');
    setCodeError(undefined);
    setBanner(undefined);

    const error = await verify(value);
    if (!error) {
      setStatus('success');
      window.setTimeout(async () => {
        try {
          await onVerified();
        } finally {
          busy.current = false;
        }
      }, 600);
      return;
    }

    busy.current = false;
    setStatus('idle');
    const view = mapClerkError(error, 'code');
    if (view.type === 'field') {
      setCodeError(view.message);
      setShakeKey((key) => key + 1);
      setCode('');
    } else {
      setBanner(view);
    }
  }

  async function sendNewCode() {
    if (status === 'resending') return;
    setStatus('resending');
    const error = await resend();
    setStatus('idle');
    if (error) {
      const view = mapClerkError(error, 'code');
      setBanner(
        view.type === 'banner'
          ? view
          : { type: 'banner', kind: 'generic', message: view.message },
      );
      return;
    }
    setBanner(undefined);
    setCodeError(undefined);
    setCode('');
    restart();
    showToast(`New code sent to ${email}`, 'success');
  }

  if (status === 'success') {
    return (
      <div
        className="grid justify-items-center gap-3 py-8 text-center"
        role="status"
      >
        <CircleCheck
          size={56}
          className="animate-pop-in motion-safe-only text-success"
          aria-hidden
        />
        <p className="text-lg font-semibold">Verified</p>
      </div>
    );
  }

  return (
    <form
      noValidate
      className="grid gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <div className="grid justify-items-center gap-2 text-center">
        <span className="grid size-12 place-items-center rounded-xl bg-primary/10 text-primary">
          <MailCheck size={22} aria-hidden />
        </span>
        <h1 className="text-2xl font-bold tracking-[-0.4px]">{title}</h1>
        <p className="text-sm text-base-content/65">
          {intro ?? (
            <>
              We sent a {CODE_LENGTH}-digit code to{' '}
              <strong className="font-semibold text-base-content">
                {email}
              </strong>
              . It expires in 10 minutes.
            </>
          )}
        </p>
      </div>

      {banner?.kind === 'code-expired' ? (
        <div className="grid gap-3">
          <FormBanner tone="warning" title="This code has expired.">
            We can send a new one.
          </FormBanner>
          <SubmitButton
            type="button"
            arrow={false}
            loading={status === 'resending'}
            loadingLabel="Sending…"
            onClick={() => void sendNewCode()}
          >
            Send a new code
          </SubmitButton>
        </div>
      ) : (
        <>
          {banner && (
            <FormBanner title={banner.message}>
              {banner.kind === 'too-many-attempts' &&
                'Send a new code to try again.'}
            </FormBanner>
          )}
          <div className="grid gap-2">
            <OtpInput
              length={CODE_LENGTH}
              value={code}
              onChange={(value) => {
                setCode(value);
                if (codeError) setCodeError(undefined);
              }}
              onComplete={(value) => void submit(value)}
              error={Boolean(codeError)}
              shakeKey={shakeKey}
              disabled={
                status === 'verifying' || banner?.kind === 'too-many-attempts'
              }
              autoFocus
              describedBy={codeError ? 'code-error' : undefined}
            />
            {codeError && (
              <p
                id="code-error"
                role="alert"
                className="flex items-center justify-center gap-1.5 text-[13px] text-error"
              >
                <CircleAlert size={14} aria-hidden />
                {codeError}
              </p>
            )}
          </div>
          <SubmitButton
            arrow={false}
            loading={status === 'verifying'}
            loadingLabel="Verifying…"
            disabled={
              code.length !== CODE_LENGTH ||
              banner?.kind === 'too-many-attempts'
            }
          >
            {submitLabel}
          </SubmitButton>
        </>
      )}

      <div className="grid gap-1.5 text-center text-sm text-base-content/65">
        <p aria-live="polite">
          Didn&apos;t get it?{' '}
          {canResend || banner?.kind === 'too-many-attempts' ? (
            <button
              type="button"
              className="link font-semibold text-primary no-underline hover:underline"
              onClick={() => void sendNewCode()}
              disabled={status === 'resending'}
            >
              {status === 'resending' ? 'Sending…' : 'Resend code'}
            </button>
          ) : (
            <span className="inline-flex items-center gap-1">
              <Clock size={13} aria-hidden />
              Resend code in{' '}
              <strong className="font-semibold text-base-content">
                {formatCountdown(secondsLeft)}
              </strong>
            </span>
          )}
        </p>
        {footer}
      </div>
    </form>
  );
}
