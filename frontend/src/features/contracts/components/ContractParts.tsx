import { House } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

import { AppButton } from '@/components/Blocks/Button';

import type { ContractWithView } from '../utils/contract-view';
import { contractReference } from '../utils/contract-view';

// Small photo of the home, or a house icon when the listing has no photo.
export function ContractThumb({ imageUrl }: { imageUrl?: string }) {
  return (
    <span className="relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-base-200 text-base-content/60">
      {imageUrl ? (
        <Image
          src={imageUrl}
          alt=""
          fill
          unoptimized
          sizes="48px"
          className="object-cover"
        />
      ) : (
        <House aria-hidden="true" size={20} />
      )}
    </span>
  );
}

// Photo, title (a link to the contract) and "CTR-5521 · Bole".
export function ContractProperty({ contract }: { contract: ContractWithView }) {
  return (
    <span className="flex min-w-0 items-center gap-3">
      <ContractThumb imageUrl={contract.listing.imageUrl} />
      <span className="min-w-0">
        <Link
          href={`/contracts/${contract.id}`}
          onClick={(event) => event.stopPropagation()}
          className="block truncate font-semibold text-base-content hover:text-primary focus-visible:text-primary"
        >
          {contract.listing.title}
        </Link>
        <span className="block truncate text-xs text-base-content/60">
          {contractReference(contract.id)} · {contract.listing.address}
        </span>
      </span>
    </span>
  );
}

export function ContractNextStep({
  contract,
  block = false,
}: {
  contract: ContractWithView;
  block?: boolean;
}) {
  const step = contract.view.nextStep;

  if (!step.href) {
    return (
      <span className="text-sm whitespace-nowrap text-base-content/60">
        {step.label}
      </span>
    );
  }

  return (
    <AppButton
      href={step.href}
      size="sm"
      variant={step.primary ? 'primary' : 'secondary'}
      block={block}
      className="rounded-lg whitespace-nowrap"
      onClick={(event) => event.stopPropagation()}
    >
      {step.label}
    </AppButton>
  );
}
