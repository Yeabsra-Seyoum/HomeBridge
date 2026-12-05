import type { Metadata } from 'next';

import { getContract } from '@/features/contracts/api/contracts';
import CheckoutView from '@/features/payments/components/CheckoutView';
import NothingToPay from '@/features/payments/components/NothingToPay';
import type { PaymentMethod } from '@/features/payments/types/payment';
import { paymentMethods } from '@/features/payments/utils/payment-methods';

export const metadata: Metadata = { title: 'Checkout | HomeBridge' };

type CheckoutPageProps = {
  searchParams: Promise<{ contractId?: string; method?: string }>;
};

function toMethod(value?: string): PaymentMethod | undefined {
  return paymentMethods.find((item) => item.value === value)?.value;
}

export default async function CheckoutPage({
  searchParams,
}: CheckoutPageProps) {
  const { contractId, method } = await searchParams;
  const contract = contractId ? await getContract(contractId) : null;

  if (!contract) {
    return (
      <NothingToPay
        title="We couldn't find this contract"
        message="Open the contract you want to pay from your contracts list."
        action={{ label: 'Go to contracts', href: '/contracts' }}
      />
    );
  }

  const backToContract = {
    label: 'Back to contract',
    href: `/contracts/${contract.id}`,
  };
  const payment = contract.latestPayment;

  if (contract.state !== 'SIGNED') {
    return (
      <NothingToPay
        title="Not ready for payment yet"
        message="Both you and the agent need to sign the contract before you pay the deposit."
        action={backToContract}
      />
    );
  }

  if (payment?.status === 'PENDING') {
    return (
      <NothingToPay
        title="A payment is already in progress"
        message="Wait for it to finish before you start another one."
        action={
          payment.id
            ? { label: 'View payment', href: `/payments/${payment.id}` }
            : backToContract
        }
      />
    );
  }

  if (payment?.status === 'PAID' || payment?.status === 'VERIFIED') {
    return (
      <NothingToPay
        title="This deposit is already paid"
        message="You can find the receipt under Payments."
        action={backToContract}
      />
    );
  }

  return <CheckoutView contract={contract} initialMethod={toMethod(method)} />;
}
