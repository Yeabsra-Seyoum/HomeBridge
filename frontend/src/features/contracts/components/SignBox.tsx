'use client';

import { PenLine } from 'lucide-react';
import { useId, useState } from 'react';

import { AppButton } from '@/components/Blocks/Button';
import { AppInput } from '@/components/Blocks/Input';
import { AppModal } from '@/components/Blocks/Modals';
import { useToast } from '@/components/Blocks/ToastNotification';
import { formatMoney } from '@/lib/format';

import { signContract } from '../api/actions';
import type { ContractDetail } from '../types/contract';
import { matchesSignerName } from '../utils/signature';

// The buyer ticks the box and types their name exactly as it appears on the
// contract, then confirms in a popup.
export default function SignBox({
  contract,
  onSigned,
}: {
  contract: ContractDetail;
  onSigned: (signedAt: string) => void;
}) {
  const { showToast } = useToast();
  const checkboxId = useId();
  const [agreed, setAgreed] = useState(false);
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [signing, setSigning] = useState(false);

  const typedName = name.trim();
  const ready = agreed && typedName.length >= 2;
  const home = `${contract.listing.title.toLowerCase()} in ${contract.listing.address}`;

  async function handleConfirm() {
    setSigning(true);
    try {
      const { signedAt } = await signContract(contract.id, typedName);
      setConfirming(false);
      onSigned(signedAt);
      showToast('Contract signed.', 'success');
    } catch {
      showToast('The contract could not be signed. Please try again.', 'error');
    } finally {
      setSigning(false);
    }
  }

  return (
    <section
      aria-labelledby="sign-title"
      className="card border-2 border-primary/60 bg-base-100 p-5"
    >
      <h2 id="sign-title" className="font-semibold">
        Sign the contract
      </h2>

      <form
        className="mt-3 grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!ready) return;
          if (!matchesSignerName(typedName, contract.buyerName)) {
            setNameError(true);
            return;
          }
          setConfirming(true);
        }}
      >
        <label
          htmlFor={checkboxId}
          className="flex cursor-pointer items-start gap-3 text-sm"
        >
          <input
            id={checkboxId}
            type="checkbox"
            className="checkbox checkbox-primary checkbox-sm mt-0.5"
            checked={agreed}
            onChange={(event) => setAgreed(event.target.checked)}
          />
          I have read and agree to the terms of this contract.
        </label>

        <AppInput
          label="Type your full name to sign"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setNameError(false);
          }}
          autoComplete="name"
          placeholder={contract.buyerName}
          helperText={`Type it as it appears on the contract: ${contract.buyerName}`}
          error={nameError}
          errorMessage={`This doesn't match the name on the contract. Type ${contract.buyerName}.`}
          block
          className="font-serif text-lg"
        />

        <button
          type="submit"
          disabled={!ready}
          className="btn btn-primary gap-2 rounded-lg border-primary hover:border-brand-700"
        >
          <PenLine aria-hidden="true" size={17} />
          Sign contract
        </button>
      </form>

      <AppModal
        open={confirming}
        onClose={() => !signing && setConfirming(false)}
        title="Sign this contract?"
        size="sm"
        actions={
          <>
            <AppButton
              variant="secondary"
              onClick={() => setConfirming(false)}
              disabled={signing}
            >
              Cancel
            </AppButton>
            <button
              type="button"
              className="btn btn-primary border-primary"
              onClick={handleConfirm}
              disabled={signing}
              aria-busy={signing}
            >
              {signing && (
                <span className="loading loading-spinner loading-sm" />
              )}
              Sign contract
            </button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-base-content/80">
          You are signing the agreement for the {home} at{' '}
          <strong className="text-base-content">
            {formatMoney(contract.agreedPrice, contract.currency)}
          </strong>
          . Your typed name,{' '}
          <strong className="text-base-content">{typedName}</strong>, will be
          added to the contract as your signature. You can&apos;t undo this.
        </p>
      </AppModal>
    </section>
  );
}
